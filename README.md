# 🌍 PFL Globe

**PFL Globe** is an interactive 3D occurrence map for prehistoric fauna from the **Prehistoric Fauna Library (PFL)** ecosystem. It is designed to plot fossil localities on a WebGL globe and combine multi-dimensional filtering, a geological timeline, and detailed occurrence cards.

> **Project status:** This repository contains the first preliminary commit. The database is not hosted yet, so the application is not functional at this stage. Data access and deployment will be connected in future commits.

---

## 🌟 Planned Features

*   **Interactive 3D Occurrence Globe:** Explore fossil localities on a WebGL globe with a modern satellite basemap, hover tooltips, clickable occurrence cards, and camera focus on filtered results.
*   **Multi-Dimensional Filtering:** Filter by **status**, **formation**, **clade**, **country**, and **species** using searchable multi-select pickers. Drag filter sections to change the refinement order; option lists and summary statistics update live.
*   **Reactive Status Counts:** The `All`, `valid`, and `controversial` counters reflect the current filter set (ignoring only the active status selection), so the status breakdown stays visible inside any filtered selection.
*   **Geological Time Filter:** Triassic–Cretaceous timeline (251.9–66.0 Ma) with `Point` and `Range` modes, zoom and pan navigation, and boundary handles that stay accessible for ranges extending beyond the timeline domain.
*   **Follow Filters:** Automatically fits and smoothly animates the timeline to the age range of active filters while preserving manual control over the timeline.
*   **Rich Occurrence Details:** View species metadata, author, status, clade, stage, type specimen, formation, occurrence age, modern and paleocoordinates.
*   **Lightweight Frontend:** A standard-library Python HTTP server, SQLite data layer, and vanilla JavaScript frontend.

---

## 👥 Authors & Credits

*   **Project Lead:** Quazzy ([@Quazzy23](https://github.com/Quazzy23))
*   **Development:** Created with the support of DeepSeek.
*   **Data:** Prehistoric Fauna Library (not yet connected in this preliminary version).
*   **Globe & Basemap:** Powered by [globe.gl](https://globe.gl/) and Three.js; satellite tiles by Esri World Imagery.
