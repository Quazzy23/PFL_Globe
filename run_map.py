import sys
sys.dont_write_bytecode = True

import argparse
import functools
import http.server
import json
import math
import os
import sqlite3
import threading
import urllib.parse
import webbrowser

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

RESEARCH_MODE = "dinosaurs"
DB_DIR = "database"
DB_NAME = "prehistoric_library.sqlite"
TABLES = {
    suffix: f"{RESEARCH_MODE}_{suffix}"
    for suffix in ("species", "taxonomy", "occurrences")
}
FILTER_DIMENSIONS = ("formation", "clade", "country")
FILTER_MODES = ("formation", "clade", "country", "species")
VALID_STATUSES = ("all", "valid", "controversial")
TIMELINE_PERIODS = ("Triassic", "Jurassic", "Cretaceous")

INDEX_FILE = os.path.join(BASE_DIR, "index.html")
DB_PATH = os.path.join(BASE_DIR, DB_DIR, DB_NAME)
SPECIES_IMAGE_DIR = os.environ.get(
    "PFL_SPECIES_IMAGE_DIR",
    r"E:\Pictures\Dinosaurus\Dinosaurus 4.0\Материал",
)

_species_image_index = None
_filter_dataset_cache = None
_filter_dataset_lock = threading.Lock()


def get_species_image_index():
    global _species_image_index
    if _species_image_index is not None:
        return _species_image_index
    index = {}
    if os.path.isdir(SPECIES_IMAGE_DIR):
        for dirpath, _, filenames in os.walk(SPECIES_IMAGE_DIR):
            for filename in filenames:
                if not filename.lower().endswith(".png"):
                    continue
                stem = os.path.splitext(filename)[0]
                key = " ".join(stem.strip().casefold().split())
                if key and key not in index:
                    index[key] = os.path.join(dirpath, filename)
    _species_image_index = index
    return index


def find_species_image(genus, species):
    key = " ".join(f"{genus} {species}".strip().casefold().split())
    return get_species_image_index().get(key)


def species_image_url(genus, species):
    if not genus or not species or not find_species_image(genus, species):
        return ""
    query = urllib.parse.urlencode({"genus": genus, "species": species})
    return f"/api/species-image?{query}"
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8000
PORT_ATTEMPTS = 25

def validate_database():
    if not os.path.isfile(DB_PATH):
        return False, f"Database not found: {DB_PATH}"
    try:
        conn = sqlite3.connect(DB_PATH, timeout=5.0)
        try:
            existing = {
                row[0]
                for row in conn.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'"
                )
            }
        finally:
            conn.close()
    except sqlite3.Error as e:
        return False, f"Failed to open database: {e}"
    required = (TABLES["species"], TABLES["occurrences"], TABLES["taxonomy"])
    missing = [table for table in required if table not in existing]
    if missing:
        return False, f"Database is missing tables: {', '.join(missing)}"
    return True, ""


def _occurrence_rows_cte(include_clade_ancestors=False):
    prefix = "WITH RECURSIVE" if include_clade_ancestors else "WITH"
    sql = f"""
{prefix}
occurrence_rows AS (
    SELECT DISTINCT
        o.asset_id AS asset_id,
        COALESCE(o.formation, '') AS formation,
        COALESCE(o.cc, '') AS cc,
        COALESCE(o.state, '') AS state,
        COALESCE(o.status, '') AS status,
        o.age_max AS age_max,
        o.age_min AS age_min,
        o.lat AS lat,
        o.lng AS lng,
        o.paleolat AS paleolat,
        o.paleolng AS paleolng,
        COALESCE(s.clade, '') AS species_clade,
        COALESCE(t.path, '') AS taxonomy_path
    FROM "{TABLES["occurrences"]}" AS o
    JOIN "{TABLES["species"]}" AS s ON s.asset_id = o.asset_id
    LEFT JOIN "{TABLES["taxonomy"]}" AS t ON t.clade = s.clade
    WHERE o.lat IS NOT NULL AND o.lng IS NOT NULL
)"""
    if include_clade_ancestors:
        sql += f""",
taxonomy_split(clade, ancestor, rest) AS (
    SELECT clade, '', COALESCE(path, '')
    FROM "{TABLES["taxonomy"]}"
    UNION ALL
    SELECT
        clade,
        CASE
            WHEN instr(rest, '|') > 0 THEN substr(rest, 1, instr(rest, '|') - 1)
            ELSE rest
        END,
        CASE
            WHEN instr(rest, '|') > 0 THEN substr(rest, instr(rest, '|') + 1)
            ELSE ''
        END
    FROM taxonomy_split
    WHERE rest <> ''
),
clade_ancestors AS (
    SELECT clade, clade AS ancestor
    FROM "{TABLES["taxonomy"]}"
    UNION
    SELECT clade, ancestor
    FROM taxonomy_split
    WHERE ancestor <> ''
    UNION
    SELECT species_clade AS clade, species_clade AS ancestor
    FROM occurrence_rows
    WHERE species_clade <> ''
)"""
    return sql


def _occurrences_cte():
    return _occurrence_rows_cte(False) + """,
occurrences AS (
    SELECT
        ROW_NUMBER() OVER (
            ORDER BY asset_id, formation, lat, lng, status, cc, state,
                     paleolat, paleolng, species_clade, taxonomy_path,
                     age_max, age_min
        ) AS id,
        *
    FROM occurrence_rows
)"""


def load_timeline(conn):
    placeholders = ", ".join("?" for _ in TIMELINE_PERIODS)
    rows = conn.execute(
        f"""
        SELECT era, period, epoch, stage, start_ma
        FROM geological_time
        WHERE period IN ({placeholders})
        ORDER BY start_ma DESC
        """,
        TIMELINE_PERIODS,
    ).fetchall()
    if not rows:
        return None
    oldest_ma = float(rows[0]["start_ma"])
    youngest_row = conn.execute(
        """
        SELECT MAX(start_ma) AS youngest_ma
        FROM geological_time
        WHERE start_ma < ?
        """,
        (float(rows[-1]["start_ma"]),),
    ).fetchone()
    youngest_ma = (
        float(youngest_row["youngest_ma"])
        if youngest_row and youngest_row["youngest_ma"] is not None
        else float(rows[-1]["start_ma"])
    )
    stages = []
    for index, row in enumerate(rows):
        younger_ma = (
            float(rows[index + 1]["start_ma"])
            if index + 1 < len(rows)
            else youngest_ma
        )
        stages.append({
            "era": row["era"],
            "period": row["period"],
            "epoch": row["epoch"],
            "stage": row["stage"],
            "older_ma": float(row["start_ma"]),
            "younger_ma": younger_ma,
        })
    return {
        "oldest_ma": oldest_ma,
        "youngest_ma": youngest_ma,
        "stages": stages,
    }


def load_map_data():
    if not os.path.isfile(DB_PATH):
        raise FileNotFoundError(f"Database not found: {DB_PATH}")
    conn = sqlite3.connect(DB_PATH, timeout=5.0)
    conn.row_factory = sqlite3.Row
    try:
        species_rows = conn.execute(
            f'SELECT asset_id, genus, species, is_type, is_extant, status, '
            f'pbdb_status, type_specimen, clade, age_max, age_min, stage, author, year '
            f'FROM "{TABLES["species"]}"'
        ).fetchall()
        occurrence_rows = conn.execute(
            _occurrences_cte()
            + """
            SELECT id, asset_id, formation, cc, state, status,
                   age_max, age_min, lat, lng, paleolat, paleolng
            FROM occurrences
            ORDER BY id
            """
        ).fetchall()
        try:
            timeline = load_timeline(conn)
        except sqlite3.Error:
            timeline = None
    finally:
        conn.close()

    species = {}
    for row in species_rows:
        item = dict(row)
        item["is_type"] = bool(item.get("is_type"))
        item["is_extant"] = bool(item.get("is_extant"))
        for field in ("type_specimen", "clade", "stage", "author"):
            item[field] = item.get(field) or ""
        species[item["asset_id"]] = item

    occurrences = []
    referenced = set()
    for row in occurrence_rows:
        item = dict(row)
        if item["asset_id"] not in species:
            continue
        occurrences.append(item)
        referenced.add(item["asset_id"])

    species = {
        asset_id: item
        for asset_id, item in species.items()
        if asset_id in referenced
    }
    for item in species.values():
        item["image_url"] = species_image_url(item.get("genus"), item.get("species"))
    status_counts = {}
    for item in occurrences:
        status = item.get("status") or ""
        status_counts[status] = status_counts.get(status, 0) + 1

    stats = {
        "occurrences": len(occurrences),
        "species": len(species),
        "statuses": status_counts,
        "valid": status_counts.get("valid", 0),
        "controversial": status_counts.get("controversial", 0),
    }
    return {
        "mode": RESEARCH_MODE,
        "species": species,
        "occurrences": occurrences,
        "stats": stats,
        "timeline": timeline,
    }


def _dimension_predicate(mode, values):
    if not values:
        return "", []
    if mode == "clade":
        clauses = []
        params = []
        for value in values:
            clauses.append(
                "("
                "instr('|' || trim(taxonomy_path, '|') || '|', '|' || ? || '|') > 0 "
                "OR species_clade = ?"
                ")"
            )
            params.extend((value, value))
        return "(" + " OR ".join(clauses) + ")", params
    field = {
        "formation": "formation",
        "country": "cc",
        "species": "asset_id",
    }[mode]
    placeholders = ", ".join("?" for _ in values)
    return f"{field} IN ({placeholders})", list(values)


def _where_clause(clauses):
    return " AND ".join(clauses) if clauses else "1"


def _fetch_filter_options(conn, mode, clauses, params):
    where_sql = _where_clause(clauses)
    if mode == "clade":
        sql = _occurrence_rows_cte(True) + f"""
            SELECT ca.ancestor AS value, COUNT(*) AS count
            FROM occurrence_rows AS occ
            JOIN clade_ancestors AS ca ON ca.clade = occ.species_clade
            WHERE {where_sql}
            GROUP BY ca.ancestor
        """
    else:
        field = {
            "formation": "formation",
            "country": "cc",
            "species": "asset_id",
        }[mode]
        sql = _occurrence_rows_cte(False) + f"""
            SELECT {field} AS value, COUNT(*) AS count
            FROM occurrence_rows
            WHERE {where_sql}
            GROUP BY {field}
        """
    return [
        {"value": row["value"], "count": row["count"]}
        for row in conn.execute(sql, params).fetchall()
    ]


def _get_filter_dataset():
    global _filter_dataset_cache
    try:
        stat = os.stat(DB_PATH)
    except OSError as e:
        raise FileNotFoundError(f"Database not found: {DB_PATH}") from e
    version = (stat.st_mtime_ns, stat.st_size)
    cached = _filter_dataset_cache
    if cached is not None and cached["version"] == version:
        return cached
    with _filter_dataset_lock:
        cached = _filter_dataset_cache
        if cached is not None and cached["version"] == version:
            return cached
        conn = sqlite3.connect(DB_PATH, timeout=5.0)
        conn.row_factory = sqlite3.Row
        try:
            rows = conn.execute(
                _occurrences_cte()
                + """
                SELECT id, asset_id, formation, cc, status,
                       age_max, age_min, species_clade, taxonomy_path
                FROM occurrences
                ORDER BY id
                """
            ).fetchall()
            try:
                formation_rows = conn.execute(
                    "SELECT formation, max_ma, min_ma FROM formations"
                ).fetchall()
            except sqlite3.Error:
                formation_rows = []
        finally:
            conn.close()
        formations = {}
        for row in formation_rows:
            name = (row["formation"] or "").strip()
            try:
                older = float(row["max_ma"])
                younger = float(row["min_ma"])
            except (TypeError, ValueError):
                continue
            if not name or not math.isfinite(older) or not math.isfinite(younger):
                continue
            formations[name] = (max(older, younger), min(older, younger))
        ancestor_cache = {}
        records = []
        for row in rows:
            clade = row["species_clade"] or ""
            taxonomy_path = row["taxonomy_path"] or ""
            ancestor_key = (clade, taxonomy_path)
            ancestors = ancestor_cache.get(ancestor_key)
            if ancestors is None:
                values = set()
                if clade:
                    values.add(clade)
                for part in taxonomy_path.split("|"):
                    if part:
                        values.add(part)
                ancestors = tuple(values)
                ancestor_cache[ancestor_key] = ancestors
            records.append((
                row["id"],
                row["asset_id"],
                row["formation"] or "",
                row["cc"] or "",
                row["status"] or "",
                row["age_max"],
                row["age_min"],
                ancestors,
            ))
        cached = {
            "version": version,
            "records": tuple(records),
            "formations": formations,
        }
        _filter_dataset_cache = cached
        return cached


def _count_filter_options(records, mode):
    counts = {}
    if mode == "clade":
        for record in records:
            for ancestor in record[7]:
                counts[ancestor] = counts.get(ancestor, 0) + 1
    elif mode == "formation":
        for record in records:
            value = record[2]
            counts[value] = counts.get(value, 0) + 1
    elif mode == "country":
        for record in records:
            value = record[3]
            counts[value] = counts.get(value, 0) + 1
    else:
        for record in records:
            value = record[1]
            counts[value] = counts.get(value, 0) + 1
    return [{"value": value, "count": count} for value, count in counts.items()]


def _filter_records_by_values(records, mode, values):
    if not values:
        return records
    if mode == "formation":
        return [record for record in records if record[2] in values]
    if mode == "country":
        return [record for record in records if record[3] in values]
    if mode == "species":
        return [record for record in records if record[1] in values]
    return [
        record
        for record in records
        if any(ancestor in values for ancestor in record[7])
    ]


def _status_counts(records):
    counts = {"all": len(records), "valid": 0, "controversial": 0}
    for record in records:
        status = record[4]
        if status in ("valid", "controversial"):
            counts[status] += 1
    return counts


def _apply_filter_chain(records, requested, order, status):
    options = {}
    effective = {}
    for mode in order:
        option_rows = _count_filter_options(records, mode)
        options[mode] = option_rows
        allowed = {item["value"] for item in option_rows}
        effective[mode] = requested[mode] & allowed
        records = _filter_records_by_values(records, mode, effective[mode])

    option_rows = _count_filter_options(records, "species")
    options["species"] = option_rows
    allowed_species = {item["value"] for item in option_rows}
    effective["species"] = requested["species"] & allowed_species
    records = _filter_records_by_values(records, "species", effective["species"])
    status_counts = _status_counts(records)
    if status != "all":
        records = [record for record in records if record[4] == status]
    return records, options, effective, status_counts


def _derive_filter_time_range(records, formations, use_formations):
    if not records:
        return None
    if use_formations:
        names = {record[2] for record in records if record[2]}
        bounds = [formations[name] for name in names if name in formations]
        if bounds:
            return {
                "older_ma": max(bound[0] for bound in bounds),
                "younger_ma": min(bound[1] for bound in bounds),
            }
    older_values = []
    younger_values = []
    for record in records:
        try:
            older = float(record[5])
            younger = float(record[6])
        except (TypeError, ValueError):
            continue
        if not math.isfinite(older) or not math.isfinite(younger):
            continue
        older_values.append(older)
        younger_values.append(younger)
    if not older_values or not younger_values:
        return None
    return {
        "older_ma": max(older_values),
        "younger_ma": min(younger_values),
    }


def query_filtered_occurrences(query):
    parsed = urllib.parse.parse_qs(query, keep_blank_values=True)
    status = (parsed.get("status") or ["all"])[0] or "all"
    if status not in VALID_STATUSES:
        raise ValueError("Invalid status filter")
    age_raw = (parsed.get("age") or [""])[0].strip()
    age_min_raw = (parsed.get("age_min") or [""])[0].strip()
    age_max_raw = (parsed.get("age_max") or [""])[0].strip()

    def parse_age(raw, message):
        try:
            value = float(raw)
        except ValueError as e:
            raise ValueError(message) from e
        if not math.isfinite(value) or value < 0 or value > 5000:
            raise ValueError(message)
        return value

    age_value = parse_age(age_raw, "Invalid age filter") if age_raw else None
    age_min_value = None
    age_max_value = None
    if age_min_raw or age_max_raw:
        if age_raw:
            raise ValueError("Use either age or age_min and age_max")
        if not age_min_raw or not age_max_raw:
            raise ValueError("Both age_min and age_max are required")
        age_min_value = parse_age(age_min_raw, "Invalid age range filter")
        age_max_value = parse_age(age_max_raw, "Invalid age range filter")
        if age_min_value > age_max_value:
            raise ValueError("age_min must not be greater than age_max")
    order_raw = (parsed.get("order") or [",".join(FILTER_DIMENSIONS)])[0]
    order = [part.strip() for part in order_raw.split(",") if part.strip()]
    if len(order) != len(FILTER_DIMENSIONS) or set(order) != set(FILTER_DIMENSIONS):
        raise ValueError("Invalid filter order")
    requested = {
        mode: set(parsed.get(mode) or [])
        for mode in FILTER_MODES
    }
    follow_raw = (parsed.get("follow") or [""])[0].strip().lower()
    if follow_raw and follow_raw not in ("0", "1", "true", "false", "yes", "no"):
        raise ValueError("Invalid follow filter")
    follow_filters = follow_raw in ("1", "true", "yes")

    dataset = _get_filter_dataset()
    records = dataset["records"]
    time_range = None
    if follow_filters:
        records, options, effective, status_counts = _apply_filter_chain(
            records, requested, order, status
        )
        time_range = _derive_filter_time_range(
            records,
            dataset.get("formations", {}),
            bool(effective.get("formation")),
        )
    else:
        if age_min_value is not None:
            records = [
                record
                for record in records
                if record[6] is not None
                and record[5] is not None
                and record[6] <= age_max_value
                and record[5] >= age_min_value
            ]
        elif age_value is not None:
            records = [
                record
                for record in records
                if record[6] is not None
                and record[5] is not None
                and record[6] <= age_value <= record[5]
            ]
        records, options, effective, status_counts = _apply_filter_chain(
            records, requested, order, status
        )

    return {
        "visible_ids": [record[0] for record in records],
        "visible_count": len(records),
        "species_count": len({record[1] for record in records}),
        "status_counts": status_counts,
        "options": {mode: options.get(mode, []) for mode in FILTER_MODES},
        "time_range": time_range,
    }


class MapRequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        parts = urllib.parse.urlsplit(self.path)
        if parts.path == "/api/occurrences":
            self.send_occurrences()
            return
        if parts.path == "/api/filter":
            self.send_filtered_occurrences(parts.query)
            return
        if parts.path == "/api/species-image":
            self.send_species_image(parts.query)
            return
        super().do_GET()

    def send_species_image(self, query):
        params = urllib.parse.parse_qs(query)
        genus = (params.get("genus") or [""])[0].strip()
        species = (params.get("species") or [""])[0].strip()
        image_path = find_species_image(genus, species)
        if not image_path or not os.path.isfile(image_path):
            self.send_json(404, {"error": "Species image not found"})
            return
        try:
            with open(image_path, "rb") as image_file:
                body = image_file.read()
        except OSError as e:
            self.send_json(500, {"error": str(e)})
            return
        self._skip_no_store = True
        self.send_response(200)
        self.send_header("Content-Type", "image/png")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "private, max-age=600")
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_occurrences(self):
        try:
            payload = load_map_data()
        except Exception as e:
            self.send_json(500, {"error": str(e)})
            return
        self.send_json(200, payload)

    def send_filtered_occurrences(self, query):
        try:
            payload = query_filtered_occurrences(query)
        except ValueError as e:
            self.send_json(400, {"error": str(e)})
            return
        except Exception as e:
            self.send_json(500, {"error": str(e)})
            return
        self.send_json(200, payload)

    def end_headers(self):
        if not getattr(self, "_skip_no_store", False):
            self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, format, *args):
        pass


def build_server(host, preferred_port):
    handler = functools.partial(MapRequestHandler, directory=BASE_DIR)
    last_error = None
    for port in range(preferred_port, preferred_port + PORT_ATTEMPTS):
        try:
            server = http.server.ThreadingHTTPServer((host, port), handler)
            return server, port
        except OSError as e:
            last_error = e
    raise OSError(
        f"No free port in range {preferred_port}-{preferred_port + PORT_ATTEMPTS - 1}"
    ) from last_error


def open_browser(url):
    try:
        opened = webbrowser.open(url, new=2)
        if not opened:
            print(f"Could not open browser automatically. Open manually: {url}")
    except Exception:
        print(f"Could not open browser automatically. Open manually: {url}")


def parse_args():
    parser = argparse.ArgumentParser(
        description="Run the local interactive occurrence globe."
    )
    parser.add_argument("--host", default=DEFAULT_HOST, help="Host to bind the local server.")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="Preferred local port.")
    parser.add_argument(
        "--no-browser",
        action="store_true",
        help="Do not open the browser automatically.",
    )
    return parser.parse_args()


def main():
    args = parse_args()
    print("Starting script: RUN_MAP")

    if not os.path.isfile(INDEX_FILE):
        message = f"Map page not found: {INDEX_FILE}"
        print(f"[ERROR] {message}")
        return 1

    db_ok, db_message = validate_database()
    if not db_ok:
        print(f"[ERROR] {db_message}")
        return 1

    try:
        server, port = build_server(args.host, args.port)
    except OSError as e:
        print(f"[ERROR] Failed to start local server: {e}")
        return 1

    browser_host = "127.0.0.1" if args.host in ("0.0.0.0", "::") else args.host
    url = f"http://{browser_host}:{port}/"
    print(f"Local server: {url}")
    print(f"Map folder: {BASE_DIR}")
    print(f"Database: {DB_PATH} ({RESEARCH_MODE})")
    print("Press Ctrl+C to stop.")

    timer = None
    if not args.no_browser:
        timer = threading.Timer(0.35, open_browser, args=(url,))
        timer.daemon = True
        timer.start()

    try:
        server.serve_forever(poll_interval=0.25)
    except KeyboardInterrupt:
        print("\nStopping local server...")
    finally:
        if timer is not None:
            timer.cancel()
        server.server_close()
        print("Script ended: RUN_MAP")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
