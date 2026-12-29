# 🌍 PFL Globe

**PFL Globe** is an interactive 3D occurrence map for prehistoric fauna from the **Prehistoric Fauna Library (PFL)** ecosystem. It plots fossil localities on a WebGL globe and combines multi-dimensional filtering, a geological timeline, and detailed occurrence cards.

---

## 🌟 Key Features

*   **Interactive 3D Occurrence Globe:** Explore fossil localities on a WebGL globe with a modern satellite basemap, hover tooltips, clickable occurrence cards, and camera focus on filtered results.
*   **Multi-Dimensional Filtering:** Filter by **status**, **formation**, **clade**, **country**, and **species** using searchable multi-select pickers. Drag filter sections to change the refinement order; option lists and summary statistics update live.
*   **Reactive Status Counts:** The `All`, `valid`, and `controversial` counters reflect the current filter set (ignoring only the active status selection), so the status breakdown stays visible inside any filtered selection.
*   **Geological Time Filter:** Paleozoic–present timeline (538.8–0 Ma), focused on the Mesozoic by default, with `Point` and `Range` modes, zoom and pan navigation, and boundary handles that stay accessible for ranges extending beyond the timeline domain.
*   **Follow Filters:** Automatically fits and smoothly animates the timeline to the age range of active filters while preserving manual control over the timeline.
*   **Rich Occurrence Details:** View species metadata, author, status, clade, stage, type specimen, formation, occurrence age, modern and paleocoordinates.
*   **Serverless Static Frontend:** Vanilla JavaScript and a local sql.js WebAssembly build read the SQLite database directly in the browser. The public SQLite file is loaded from [Hugging Face](https://huggingface.co/datasets/Quazzy/pfl-storage) at startup, with no backend, API server, or duplicated dataset required.

---

## 👥 Authors & Credits

*   **Project Lead:** Quazzy ([@Quazzy23](https://github.com/Quazzy23))
*   **Development:** Created with the support of DeepSeek.
