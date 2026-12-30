(function (global) {
  const FILTER_DIMENSIONS = ["formation", "clade", "country"];
  const FILTER_MODES = ["formation", "clade", "country", "species"];
  const VALID_STATUSES = ["all", "valid", "controversial"];
  const TIMELINE_ERAS = ["Paleozoic", "Mesozoic", "Cenozoic"];
  const TIMELINE_YOUNGEST_MA = 0.0;
  const DEFAULT_DATABASE_URL = "https://huggingface.co/datasets/Quazzy/pfl-storage/resolve/main/database/prehistoric_library.sqlite";

  function quoteSqlString(value) {
    return `'${String(value).replace(/'/g, "''")}'`;
  }

  function quoteSqlIdentifier(value) {
    return `"${String(value).replace(/"/g, '""')}"`;
  }

  function queryObjects(db, sql) {
    const result = db.exec(sql);
    if (!result.length) {
      return [];
    }
    const { columns, values } = result[0];
    return values.map((row) => {
      const item = {};
      columns.forEach((column, index) => {
        item[column] = row[index];
      });
      return item;
    });
  }

  function finiteNumber(value) {
    if (value === null || value === undefined || value === "") {
      return null;
    }
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function formatModeLabel(mode) {
    const words = String(mode)
      .split(/[_-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toLocaleUpperCase("en") + part.slice(1));
    return words.length ? words.join(" ") : "Other";
  }

  function speciesKey(mode, assetId) {
    return `${mode}:${assetId}`;
  }

  function discoverResearchModes(db) {
    const tableNames = queryObjects(
      db,
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name"
    ).map((row) => String(row.name));
    const tables = new Set(tableNames);
    const modes = [];
    for (const tableName of tableNames) {
      if (!tableName.endsWith("_occurrences")) {
        continue;
      }
      const mode = tableName.slice(0, -"_occurrences".length);
      if (!mode) {
        continue;
      }
      const speciesTable = `${mode}_species`;
      const taxonomyTable = `${mode}_taxonomy`;
      if (!tables.has(speciesTable) || !tables.has(taxonomyTable)) {
        continue;
      }
      modes.push({
        mode,
        label: formatModeLabel(mode),
        occurrencesTable: tableName,
        speciesTable,
        taxonomyTable
      });
    }
    modes.sort((a, b) => a.mode.localeCompare(b.mode, "en"));
    return modes;
  }

  function loadTimeline(db) {
    const eraList = TIMELINE_ERAS.map(quoteSqlString).join(", ");
    const rows = queryObjects(
      db,
      `SELECT era, period, epoch, stage, start_ma
       FROM geological_time
       WHERE era IN (${eraList})
       ORDER BY start_ma DESC`
    );
    if (!rows.length) {
      return null;
    }
    const oldestMa = Number(rows[0].start_ma);
    const lastStartMa = Number(rows[rows.length - 1].start_ma);
    const youngestRows = queryObjects(
      db,
      `SELECT MAX(start_ma) AS youngest_ma
       FROM geological_time
       WHERE start_ma < ${lastStartMa} AND era IN (${eraList})`
    );
    const youngestValue = youngestRows.length ? youngestRows[0].youngest_ma : null;
    const youngestMa = youngestValue === null || youngestValue === undefined
      ? TIMELINE_YOUNGEST_MA
      : Number(youngestValue);
    const stages = rows.map((row, index) => ({
      era: row.era,
      period: row.period,
      epoch: row.epoch,
      stage: row.stage,
      older_ma: Number(row.start_ma),
      younger_ma: index + 1 < rows.length
        ? Number(rows[index + 1].start_ma)
        : youngestMa
    }));
    return {
      oldest_ma: oldestMa,
      youngest_ma: youngestMa,
      stages
    };
  }

  function loadFormations(db) {
    let formationRows = [];
    try {
      formationRows = queryObjects(db, "SELECT formation, max_ma, min_ma FROM formations");
    } catch (error) {
      formationRows = [];
    }
    const formations = new Map();
    for (const row of formationRows) {
      const name = String(row.formation === null || row.formation === undefined ? "" : row.formation).trim();
      const older = finiteNumber(row.max_ma);
      const younger = finiteNumber(row.min_ma);
      if (!name || older === null || younger === null) {
        continue;
      }
      formations.set(name, [Math.max(older, younger), Math.min(older, younger)]);
    }
    return formations;
  }

  function loadModeSpeciesRows(db, modeInfo) {
    return queryObjects(
      db,
      `SELECT asset_id, genus, species, is_type, is_extant, status,
              pbdb_status, type_specimen, clade, age_max, age_min, stage, author, year
       FROM ${quoteSqlIdentifier(modeInfo.speciesTable)}`
    );
  }

  function loadModeOccurrenceRows(db, modeInfo) {
    return queryObjects(
      db,
      `SELECT DISTINCT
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
       FROM ${quoteSqlIdentifier(modeInfo.occurrencesTable)} AS o
       JOIN ${quoteSqlIdentifier(modeInfo.speciesTable)} AS s ON s.asset_id = o.asset_id
       LEFT JOIN ${quoteSqlIdentifier(modeInfo.taxonomyTable)} AS t ON t.clade = s.clade
       WHERE o.lat IS NOT NULL AND o.lng IS NOT NULL
       ORDER BY asset_id, formation, lat, lng, status, cc, state,
                paleolat, paleolng, species_clade, taxonomy_path,
                age_max, age_min`
    );
  }

  function ancestorsFor(clade, taxonomyPath, cache) {
    const cladeValue = clade || "";
    const pathValue = taxonomyPath || "";
    const key = `${cladeValue}\u0000${pathValue}`;
    let ancestors = cache.get(key);
    if (!ancestors) {
      const values = new Set();
      if (cladeValue) {
        values.add(cladeValue);
      }
      for (const part of pathValue.split("|")) {
        if (part) {
          values.add(part);
        }
      }
      ancestors = Array.from(values);
      cache.set(key, ancestors);
    }
    return ancestors;
  }

  function loadCombinedData(db) {
    const modes = discoverResearchModes(db);
    if (!modes.length) {
      throw new Error("No valid research mode tables found in the database.");
    }
    const speciesByKey = {};
    const occurrenceRows = [];
    const records = [];
    let nextId = 1;

    for (const modeInfo of modes) {
      const speciesRows = loadModeSpeciesRows(db, modeInfo);
      for (const row of speciesRows) {
        const item = { ...row };
        item.is_type = Boolean(item.is_type);
        item.is_extant = Boolean(item.is_extant);
        for (const field of ["type_specimen", "clade", "stage", "author"]) {
          item[field] = item[field] || "";
        }
        item.image_url = "";
        item.mode = modeInfo.mode;
        item.mode_label = modeInfo.label;
        item.species_key = speciesKey(modeInfo.mode, item.asset_id);
        speciesByKey[item.species_key] = item;
      }

      const ancestorCache = new Map();
      const rows = loadModeOccurrenceRows(db, modeInfo);
      for (const row of rows) {
        const key = speciesKey(modeInfo.mode, row.asset_id);
        if (!(key in speciesByKey)) {
          continue;
        }
        const record = {
          id: nextId,
          asset_id: row.asset_id,
          species_key: key,
          mode: modeInfo.mode,
          mode_label: modeInfo.label,
          formation: row.formation || "",
          cc: row.cc || "",
          state: row.state || "",
          status: row.status || "",
          age_max: row.age_max,
          age_min: row.age_min,
          lat: row.lat,
          lng: row.lng,
          paleolat: row.paleolat,
          paleolng: row.paleolng
        };
        nextId += 1;
        occurrenceRows.push(record);
        records.push({
          id: record.id,
          asset_id: record.asset_id,
          species_key: key,
          mode: record.mode,
          formation: record.formation,
          cc: record.cc,
          status: record.status,
          age_max: record.age_max,
          age_min: record.age_min,
          ancestors: ancestorsFor(row.species_clade, row.taxonomy_path, ancestorCache)
        });
      }
    }

    const referenced = new Set();
    for (const occurrence of occurrenceRows) {
      referenced.add(occurrence.species_key);
    }
    const referencedSpecies = {};
    for (const [key, item] of Object.entries(speciesByKey)) {
      if (referenced.has(key)) {
        referencedSpecies[key] = item;
      }
    }

    const statusCounts = {};
    for (const item of occurrenceRows) {
      const status = item.status || "";
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    }

    let timeline = null;
    try {
      timeline = loadTimeline(db);
    } catch (error) {
      timeline = null;
    }

    const payload = {
      mode: "all",
      modes: modes.map((modeInfo) => ({ mode: modeInfo.mode, label: modeInfo.label })),
      species: referencedSpecies,
      occurrences: occurrenceRows,
      stats: {
        occurrences: occurrenceRows.length,
        species: Object.keys(referencedSpecies).length,
        statuses: statusCounts,
        valid: statusCounts.valid || 0,
        controversial: statusCounts.controversial || 0
      },
      timeline
    };
    const dataset = {
      records,
      formations: loadFormations(db)
    };
    return { payload, dataset };
  }

  function loadMapData(db) {
    return loadCombinedData(db).payload;
  }

  function loadFilterDataset(db) {
    return loadCombinedData(db).dataset;
  }

  function countFilterOptions(records, mode) {
    const counts = new Map();
    if (mode === "clade") {
      for (const record of records) {
        for (const ancestor of record.ancestors) {
          counts.set(ancestor, (counts.get(ancestor) || 0) + 1);
        }
      }
    } else {
      const field = {
        formation: "formation",
        country: "cc",
        species: "species_key"
      }[mode];
      for (const record of records) {
        const value = record[field];
        counts.set(value, (counts.get(value) || 0) + 1);
      }
    }
    return Array.from(counts, ([value, count]) => ({ value, count }));
  }

  function filterRecordsByValues(records, mode, values) {
    if (!values.size) {
      return records;
    }
    if (mode === "formation") {
      return records.filter((record) => values.has(record.formation));
    }
    if (mode === "country") {
      return records.filter((record) => values.has(record.cc));
    }
    if (mode === "species") {
      return records.filter((record) => values.has(record.species_key));
    }
    return records.filter((record) => record.ancestors.some((ancestor) => values.has(ancestor)));
  }

  function statusCountsFor(records) {
    const counts = { all: records.length, valid: 0, controversial: 0 };
    for (const record of records) {
      if (record.status === "valid" || record.status === "controversial") {
        counts[record.status] += 1;
      }
    }
    return counts;
  }

  function applyFilterChain(records, requested, order, status) {
    const options = {};
    const effective = {};
    for (const mode of order) {
      const optionRows = countFilterOptions(records, mode);
      options[mode] = optionRows;
      const allowed = new Set(optionRows.map((item) => item.value));
      const values = new Set();
      for (const value of requested[mode]) {
        if (allowed.has(value)) {
          values.add(value);
        }
      }
      effective[mode] = values;
      records = filterRecordsByValues(records, mode, values);
    }

    const speciesOptions = countFilterOptions(records, "species");
    options.species = speciesOptions;
    const allowedSpecies = new Set(speciesOptions.map((item) => item.value));
    const selectedSpecies = new Set();
    for (const value of requested.species) {
      if (allowedSpecies.has(value)) {
        selectedSpecies.add(value);
      }
    }
    effective.species = selectedSpecies;
    records = filterRecordsByValues(records, "species", selectedSpecies);
    const statusCounts = statusCountsFor(records);
    if (status !== "all") {
      records = records.filter((record) => record.status === status);
    }
    return { records, options, effective, statusCounts };
  }

  function deriveFilterTimeRange(records, formations, useFormations) {
    if (!records.length) {
      return null;
    }
    if (useFormations) {
      const names = new Set();
      for (const record of records) {
        if (record.formation) {
          names.add(record.formation);
        }
      }
      const bounds = [];
      for (const name of names) {
        if (formations.has(name)) {
          bounds.push(formations.get(name));
        }
      }
      if (bounds.length) {
        return {
          older_ma: Math.max(...bounds.map((bound) => bound[0])),
          younger_ma: Math.min(...bounds.map((bound) => bound[1]))
        };
      }
    }
    const olderValues = [];
    const youngerValues = [];
    for (const record of records) {
      const older = finiteNumber(record.age_max);
      const younger = finiteNumber(record.age_min);
      if (older === null || younger === null) {
        continue;
      }
      olderValues.push(older);
      youngerValues.push(younger);
    }
    if (!olderValues.length || !youngerValues.length) {
      return null;
    }
    return {
      older_ma: Math.max(...olderValues),
      younger_ma: Math.min(...youngerValues)
    };
  }

  function parseAge(raw, message) {
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value > 5000) {
      throw new Error(message);
    }
    return value;
  }

  function queryFilteredOccurrences(dataset, query) {
    const parsed = new URLSearchParams(query || "");
    const status = parsed.get("status") || "all";
    if (!VALID_STATUSES.includes(status)) {
      throw new Error("Invalid status filter");
    }
    const ageRaw = (parsed.get("age") || "").trim();
    const ageMinRaw = (parsed.get("age_min") || "").trim();
    const ageMaxRaw = (parsed.get("age_max") || "").trim();
    const ageValue = ageRaw ? parseAge(ageRaw, "Invalid age filter") : null;
    let ageMinValue = null;
    let ageMaxValue = null;
    if (ageMinRaw || ageMaxRaw) {
      if (ageRaw) {
        throw new Error("Use either age or age_min and age_max");
      }
      if (!ageMinRaw || !ageMaxRaw) {
        throw new Error("Both age_min and age_max are required");
      }
      ageMinValue = parseAge(ageMinRaw, "Invalid age range filter");
      ageMaxValue = parseAge(ageMaxRaw, "Invalid age range filter");
      if (ageMinValue > ageMaxValue) {
        throw new Error("age_min must not be greater than age_max");
      }
    }

    const orderRaw = parsed.get("order") || FILTER_DIMENSIONS.join(",");
    const order = orderRaw.split(",").map((part) => part.trim()).filter(Boolean);
    const orderSet = new Set(order);
    if (order.length !== FILTER_DIMENSIONS.length || orderSet.size !== FILTER_DIMENSIONS.length
      || FILTER_DIMENSIONS.some((mode) => !orderSet.has(mode))) {
      throw new Error("Invalid filter order");
    }

    const requested = {};
    for (const mode of FILTER_MODES) {
      requested[mode] = new Set(parsed.getAll(mode));
    }

    const followRaw = (parsed.get("follow") || "").trim().toLowerCase();
    if (followRaw && !["0", "1", "true", "false", "yes", "no"].includes(followRaw)) {
      throw new Error("Invalid follow filter");
    }
    const followFilters = ["1", "true", "yes"].includes(followRaw);

    let records = dataset.records;
    let timeRange = null;
    let options;
    let effective;
    let statusCounts;

    if (followFilters) {
      const chain = applyFilterChain(records, requested, order, status);
      records = chain.records;
      options = chain.options;
      effective = chain.effective;
      statusCounts = chain.statusCounts;
      timeRange = deriveFilterTimeRange(
        records,
        dataset.formations || new Map(),
        Boolean(effective.formation && effective.formation.size)
      );
    } else {
      if (ageMinValue !== null) {
        records = records.filter((record) => {
          const older = finiteNumber(record.age_max);
          const younger = finiteNumber(record.age_min);
          return older !== null && younger !== null
            && younger <= ageMaxValue && older >= ageMinValue;
        });
      } else if (ageValue !== null) {
        records = records.filter((record) => {
          const older = finiteNumber(record.age_max);
          const younger = finiteNumber(record.age_min);
          return older !== null && younger !== null
            && younger <= ageValue && ageValue <= older;
        });
      }
      const chain = applyFilterChain(records, requested, order, status);
      records = chain.records;
      options = chain.options;
      effective = chain.effective;
      statusCounts = chain.statusCounts;
    }

    return {
      visible_ids: records.map((record) => record.id),
      visible_count: records.length,
      species_count: new Set(records.map((record) => record.species_key)).size,
      status_counts: statusCounts,
      options: Object.fromEntries(FILTER_MODES.map((mode) => [mode, options[mode] || []])),
      time_range: timeRange
    };
  }

  function openLibrary(SQL, bytes) {
    const db = new SQL.Database(bytes);
    try {
      const { payload, dataset } = loadCombinedData(db);
      return {
        payload,
        queryFilteredOccurrences(query) {
          return queryFilteredOccurrences(dataset, query);
        }
      };
    } finally {
      db.close();
    }
  }

  const api = {
    DEFAULT_DATABASE_URL,
    openLibrary,
    queryFilteredOccurrences,
    loadFilterDataset,
    discoverResearchModes,
    loadTimeline,
    loadMapData
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.PFLLibrary = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
