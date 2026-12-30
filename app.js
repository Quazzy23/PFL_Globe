(() => {
  const loader = document.getElementById("loader");
  const errorBox = document.getElementById("error");
  const errorMessage = document.getElementById("error-message");
  const container = document.getElementById("globe");
  const pointsLayer = document.getElementById("points-layer");
  const pointsContext = pointsLayer ? pointsLayer.getContext("2d") : null;
  const radarLayer = document.getElementById("radar-layer");
  const radarContext = radarLayer ? radarLayer.getContext("2d") : null;
  const sidebar = document.getElementById("sidebar");
  const sidebarOpenButton = document.getElementById("sidebar-open");
  const sidebarCloseButton = document.getElementById("sidebar-close");
  const toggleCount = document.getElementById("toggle-count");
  const pickerUi = {
    species: {
      input: document.getElementById("species-search-input"),
      clear: document.getElementById("species-search-clear"),
      dropdown: document.getElementById("species-search-dropdown"),
      options: document.getElementById("species-search-options"),
      selected: document.getElementById("species-selected"),
      query: "",
      dirty: true
    }
  };
  const chainContainer = document.getElementById("chain-filters");
  const chainUi = {
    formation: {
      section: document.getElementById("filter-formation"),
      handle: document.querySelector("#filter-formation .drag-handle"),
      toggle: document.getElementById("filter-formation-toggle"),
      panel: document.getElementById("filter-formation-panel"),
      badge: document.getElementById("formation-filter-count"),
      input: document.getElementById("formation-filter-search"),
      clear: document.getElementById("formation-filter-clear"),
      dropdown: document.getElementById("formation-filter-dropdown"),
      list: document.getElementById("formation-filter-list"),
      selected: document.getElementById("formation-filter-selected"),
      query: "",
      rows: [],
      empty: null
    },
    clade: {
      section: document.getElementById("filter-clade"),
      handle: document.querySelector("#filter-clade .drag-handle"),
      toggle: document.getElementById("filter-clade-toggle"),
      panel: document.getElementById("filter-clade-panel"),
      badge: document.getElementById("clade-filter-count"),
      input: document.getElementById("clade-filter-search"),
      clear: document.getElementById("clade-filter-clear"),
      dropdown: document.getElementById("clade-filter-dropdown"),
      list: document.getElementById("clade-filter-list"),
      selected: document.getElementById("clade-filter-selected"),
      query: "",
      rows: [],
      empty: null
    },
    country: {
      section: document.getElementById("filter-country"),
      handle: document.querySelector("#filter-country .drag-handle"),
      toggle: document.getElementById("filter-country-toggle"),
      panel: document.getElementById("filter-country-panel"),
      badge: document.getElementById("country-filter-count"),
      input: document.getElementById("country-filter-search"),
      clear: document.getElementById("country-filter-clear"),
      dropdown: document.getElementById("country-filter-dropdown"),
      list: document.getElementById("country-filter-list"),
      selected: document.getElementById("country-filter-selected"),
      query: "",
      rows: [],
      empty: null
    }
  };
  const chainModes = ["formation", "clade", "country"];
  const statusButtons = Array.from(document.querySelectorAll(".segmented__button"));
  const statusCountElements = {
    all: document.getElementById("status-count-all"),
    valid: document.getElementById("status-count-valid"),
    controversial: document.getElementById("status-count-controversial")
  };
  const resetButton = document.getElementById("reset-filters");
  const showResultsButton = document.getElementById("show-results");
  const emptyState = document.getElementById("empty-state");
  const resultCount = document.getElementById("result-count");
  const speciesCount = document.getElementById("species-count");
  const detail = document.getElementById("detail");
  const tooltip = document.getElementById("tooltip");
  const timelinePanel = document.getElementById("timeline");
  const timelineScale = timelinePanel ? timelinePanel.querySelector(".timeline__scale") : null;
  const timelineEnabledInput = document.getElementById("timeline-enabled");
  const timelineFollowInput = document.getElementById("timeline-follow-filters");
  const timelineFollowLabel = document.getElementById("timeline-follow-label");
  const timelineModeButtons = Array.from(document.querySelectorAll(".timeline__mode"));
  const timelineRange = document.getElementById("timeline-range");
  const timelineRangeOlder = document.getElementById("timeline-range-older");
  const timelineRangeYounger = document.getElementById("timeline-range-younger");
  const timelineSelection = document.getElementById("timeline-selection");
  const timelineShadeLeft = document.getElementById("timeline-shade-left");
  const timelineShadeRight = document.getElementById("timeline-shade-right");
  const timelinePeriods = document.getElementById("timeline-periods");
  const timelineTicks = document.getElementById("timeline-ticks");
  const timelineStageLabels = document.getElementById("timeline-stages");
  const timelineAge = document.getElementById("timeline-age");
  const timelinePeriod = document.getElementById("timeline-period");
  const timelineOldest = document.getElementById("timeline-oldest");
  const timelineSpan = document.getElementById("timeline-span");
  const timelineYoungest = document.getElementById("timeline-youngest");

  const MIN_DISTANCE = 100.1;
  const MAX_DISTANCE = 520;
  const MODERN_TILE_URL = (x, y, level) =>
    `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${level}/${y}/${x}`;

  const POINT_COLOR_RGB = "126, 232, 255";
  const VALID_POINT_COLOR = `rgba(${POINT_COLOR_RGB}, 0.96)`;
  const CONTROVERSIAL_POINT_COLOR = `rgba(${POINT_COLOR_RGB}, 0.3)`;
  const POINT_SIZE_MIN = 14;
  const POINT_SIZE_MAX = 28;
  const POINT_HOVER_SCALE = 1.45;
  const POINT_PICK_PADDING = 4;
  const POINT_PICK_MIN_RADIUS = 6;
  const POINT_SPREAD_MIN_DISTANCE = 0.64;
  const RADAR_SIZE_FACTOR = 18;
  const RADAR_PULSE_DURATION = 2400;
  const RADAR_SEGMENTS = 128;
  const GLOBE_RADIUS = 100;
  const POINT_RADIUS_SQ = GLOBE_RADIUS * GLOBE_RADIUS;
  const CAMERA_FOCUS_DURATION = 900;
  const CAMERA_FOCUS_MIN_ALTITUDE = 0.42;
  const CAMERA_FOCUS_MAX_ALTITUDE = 2.45;
  const CAMERA_FOCUS_FOV_PADDING = 0.78;
  const MAX_LAYER_DPR = 2;
  const TIMELINE_RANGE_MAX = 1000;
  const TIMELINE_DEFAULT_MA = 150;
  const TIMELINE_DEFAULT_ERA = "Mesozoic";
  const TIMELINE_ZOOM_MAX = 32;
  const TIMELINE_ZOOM_SPEED = 0.0016;
  const TIMELINE_PAN_SPEED = 0.0007;
  const TIMELINE_RANGE_HALF_SPAN = 25;
  const TIMELINE_RANGE_THUMB_WIDTH = 18;
  const TIMELINE_FIT_PADDING = 1.25;
  const TIMELINE_ANIMATION_DURATION = 540;
  const TIMELINE_LAYOUT_MIN_WIDTH = 980;
  const TIMELINE_LAYOUT_MAX_WIDTH = 1360;
  const TIMELINE_LAYOUT_EDGE = 24;
  const TIMELINE_LAYOUT_GAP = 24;
  const SHEET_MIN_HEIGHT = 76;
  const SHEET_KEYBOARD_STEP = 32;
  const SETTINGS_STORAGE_KEY = "pfl-globe-settings";
  const SETTINGS_STORAGE_VERSION = 1;
  const state = {
    points: [],
    species: new Set(),
    validity: "all",
    formations: new Set(),
    countries: new Set(),
    clades: new Set(),
    filterOrder: ["formation", "clade", "country"],
    timeline: null,
    timelineMode: "range",
    timelineMa: TIMELINE_DEFAULT_MA,
    timelineRangeOlder: null,
    timelineRangeYounger: null,
    timelineViewOldest: null,
    timelineViewYoungest: null,
    timelineEnabled: true,
    timelineFollowFilters: true,
    visibleIds: new Set(),
    visiblePoints: [],
    hoveredPoint: null,
    selectedPoint: null,
    pointer: { x: window.innerWidth / 2, y: window.innerHeight / 2 }
  };
  let restoredTimelineSettings = null;
  let persistTimer = null;
  const filterDimensions = {
    formation: { field: "formation", set: state.formations, label: "Formation" },
    clade: { field: "clade", set: state.clades, label: "Clade" },
    country: { field: "cc", set: state.countries, label: "Country" }
  };
  const pickerOptions = {
    species: [],
    formation: [],
    clade: [],
    country: []
  };
  const speciesCatalog = new Map();

  const numberFormatter = new Intl.NumberFormat("en-US");
  const regionNames = typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

  const pointHighlight = document.createElement("div");
  pointHighlight.className = "point-highlight";
  pointHighlight.hidden = true;
  document.body.append(pointHighlight);

  let globe;
  let controls;
  let library = null;
  let globeReady = false;
  let dataLoaded = false;
  let loaderTimer = null;
  let filterTimer = null;
  let filterQueued = false;
  let filterInFlight = null;
  let projectedVector = null;
  let pointerDown = null;
  let hoverFrame = null;
  let pendingHover = null;
  let pointsFrame = null;
  let radarFrame = null;
  let radarStartTime = null;
  let pendingCameraFocus = false;
  let draggedFilterMode = null;
  let timelinePanDrag = null;
  let timelineAnimation = null;
  const validScreenPoints = [];
  const controversialScreenPoints = [];

  function hideLoader() {
    if (loaderTimer !== null) {
      window.clearTimeout(loaderTimer);
      loaderTimer = null;
    }
    loader.classList.add("is-hidden");
  }

  function showError(message) {
    hideLoader();
    errorMessage.textContent = message;
    errorBox.hidden = false;
  }

  function maybeHideLoader() {
    if (!globeReady || !dataLoaded) {
      return;
    }
    window.setTimeout(hideLoader, 90);
  }

  function escapeHtml(value) {
    const replacements = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return String(value ?? "").replace(/[&<>"']/g, (char) => replacements[char]);
  }

  function formatInt(value) {
    return numberFormatter.format(Number.isFinite(value) ? value : 0);
  }

  function renderStatusCounts(counts) {
    const source = counts && typeof counts === "object" ? counts : {};
    Object.entries(statusCountElements).forEach(([status, element]) => {
      if (!element) {
        return;
      }
      const value = Number(source[status]);
      element.textContent = formatInt(Number.isFinite(value) ? value : 0);
    });
  }

  function formatLatLng(lat, lng) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return "No data";
    }
    const latPart = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"}`;
    const lngPart = `${Math.abs(lng).toFixed(2)}°${lng >= 0 ? "E" : "W"}`;
    return `${latPart}, ${lngPart}`;
  }

  function countryLabel(code) {
    if (!code) {
      return "Not specified";
    }
    const iso = code === "UK" ? "GB" : code;
    let name = null;
    if (regionNames) {
      try {
        name = regionNames.of(iso);
      } catch (error) {
        name = null;
      }
    }
    return name && name !== iso ? name : code;
  }

  function regionLine(point) {
    const country = countryLabel(point.cc);
    return point.state ? `${country} · ${point.state}` : country;
  }

  function authorLine(species) {
    return [species.author, species.year].filter(Boolean).join(", ");
  }

  function formatMa(value) {
    if (value === null || value === undefined || value === "") {
      return null;
    }
    const number = Number(value);
    if (!Number.isFinite(number)) {
      return null;
    }
    return number.toLocaleString("en-US", { maximumFractionDigits: 1 });
  }

  function ageLine(occurrence) {
    const older = formatMa(occurrence.age_max);
    const younger = formatMa(occurrence.age_min);
    if (older && younger) {
      return older === younger ? `${older} Ma` : `${older}–${younger} Ma`;
    }
    if (older || younger) {
      return `${older || younger} Ma`;
    }
    return "—";
  }

  function speciesStatusBadge(species) {
    const wikipedia = species.status || "—";
    const pbdb = species.pbdb_status || "—";
    const label = `Wikipedia: ${wikipedia} · PBDB: ${pbdb}`;
    return `
      <span class="badge badge--muted badge--species-status" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">
        <span>${escapeHtml(wikipedia)}</span>
        <span class="badge__separator" aria-hidden="true">|</span>
        <span>${escapeHtml(pbdb)}</span>
      </span>
    `;
  }

  function clampNumber(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function storedNumber(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  }

  function normalizedStoredList(value) {
    return Array.isArray(value)
      ? value.filter((item) => typeof item === "string" && item.length > 0)
      : [];
  }

  function readStoredSettings() {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const saved = JSON.parse(raw);
      return saved && typeof saved === "object" && saved.version === SETTINGS_STORAGE_VERSION
        ? saved
        : null;
    } catch {
      return null;
    }
  }

  function serializeSettings() {
    const collapsed = {};
    chainModes.forEach((mode) => {
      collapsed[mode] = chainUi[mode].toggle.getAttribute("aria-expanded") === "false";
    });
    return {
      version: SETTINGS_STORAGE_VERSION,
      filters: {
        validity: state.validity,
        species: Array.from(state.species),
        formations: Array.from(state.formations),
        clades: Array.from(state.clades),
        countries: Array.from(state.countries),
        order: state.filterOrder.slice(),
        collapsed
      },
      timeline: {
        enabled: state.timelineEnabled,
        followFilters: state.timelineFollowFilters,
        mode: state.timelineMode,
        ma: state.timelineMa,
        rangeOlder: state.timelineRangeOlder,
        rangeYounger: state.timelineRangeYounger,
        viewOldest: state.timelineViewOldest,
        viewYoungest: state.timelineViewYoungest
      }
    };
  }

  function persistSettings() {
    if (persistTimer !== null) {
      window.clearTimeout(persistTimer);
      persistTimer = null;
    }
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(serializeSettings()));
    } catch {}
  }

  function schedulePersistSettings() {
    if (persistTimer !== null) {
      window.clearTimeout(persistTimer);
    }
    persistTimer = window.setTimeout(() => {
      persistTimer = null;
      persistSettings();
    }, 150);
  }

  function sheetScrollContainer(element) {
    return element === sidebar
      ? element.querySelector(".sidebar__scroll")
      : element.querySelector(".detail__scroll");
  }

  function measureSheetNaturalHeight(element) {
    const scroll = sheetScrollContainer(element);
    const previousHeight = element.style.height;
    const scrollTop = scroll ? scroll.scrollTop : 0;
    element.style.height = "auto";
    const naturalHeight = element.getBoundingClientRect().height;
    element.style.height = previousHeight;
    if (scroll) {
      scroll.scrollTop = scrollTop;
    }
    return naturalHeight;
  }

  function sheetHeightBounds(element) {
    const styles = window.getComputedStyle(element);
    const viewportHeight = window.innerHeight;
    let maxHeight;
    if (element === sidebar) {
      const top = Number.parseFloat(styles.top) || 0;
      maxHeight = viewportHeight - top * 2;
    } else {
      const bottom = Number.parseFloat(styles.bottom) || 0;
      maxHeight = viewportHeight - bottom * 2;
    }
    const naturalHeight = measureSheetNaturalHeight(element);
    maxHeight = Math.max(1, Math.min(Math.floor(maxHeight), Math.ceil(naturalHeight)));
    return {
      min: Math.min(SHEET_MIN_HEIGHT, maxHeight),
      max: maxHeight
    };
  }

  function clampSheetHeight(element) {
    if (!element || element.hidden || !element.style.height) {
      return;
    }
    const bounds = sheetHeightBounds(element);
    if (element.getBoundingClientRect().height <= bounds.max) {
      return;
    }
    element.style.height = `${Math.floor(bounds.max)}px`;
    layoutTimeline();
  }

  function sheetIsFullyExpanded(element) {
    if (!element || element.hidden) {
      return false;
    }
    const bounds = sheetHeightBounds(element);
    return element.getBoundingClientRect().height >= bounds.max - 1;
  }

  function rememberSheetExpanded(element) {
    if (!element || element.hidden) {
      return;
    }
    element.dataset.sheetExpanded = sheetIsFullyExpanded(element) ? "true" : "false";
  }

  function fitSheetToContent(element) {
    if (!element || element.hidden) {
      return;
    }
    const bounds = sheetHeightBounds(element);
    const currentHeight = element.getBoundingClientRect().height;
    if (Math.abs(currentHeight - bounds.max) <= 0.5) {
      return;
    }
    element.style.height = `${bounds.max}px`;
    layoutTimeline();
  }

  function revealSheetChild(element, child, wasFullyExpanded) {
    if (!element || !child || element.hidden) {
      return;
    }
    const scroll = sheetScrollContainer(element);
    if (!scroll) {
      return;
    }
    const bounds = sheetHeightBounds(element);
    const currentHeight = element.getBoundingClientRect().height;
    let nextHeight = currentHeight;
    if (wasFullyExpanded) {
      nextHeight = Math.max(currentHeight, bounds.max);
    } else {
      const childRect = child.getBoundingClientRect();
      const scrollRect = scroll.getBoundingClientRect();
      const hiddenBelow = childRect.bottom - scrollRect.bottom;
      if (hiddenBelow > 0) {
        nextHeight = Math.min(bounds.max, Math.ceil(currentHeight + hiddenBelow));
      }
    }
    if (nextHeight > currentHeight + 0.5) {
      element.style.height = `${nextHeight}px`;
      layoutTimeline();
    }
    const childRect = child.getBoundingClientRect();
    const scrollRect = scroll.getBoundingClientRect();
    if (childRect.bottom > scrollRect.bottom - 1) {
      scroll.scrollTop += childRect.bottom - scrollRect.bottom + 8;
    } else if (childRect.top < scrollRect.top + 1) {
      scroll.scrollTop -= scrollRect.top - childRect.top + 8;
    }
  }

  function startSheetResize(event, element) {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    if (!element) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();

    const startHeight = element.getBoundingClientRect().height;
    const bounds = sheetHeightBounds(element);
    const startY = event.clientY;
    const growsWithDownwardDrag = element === sidebar;

    element.classList.add("is-resizing");
    document.body.classList.add("is-resizing-sheet");

    const onMove = (moveEvent) => {
      if (moveEvent.pointerId !== event.pointerId) {
        return;
      }
      const delta = moveEvent.clientY - startY;
      const nextHeight = growsWithDownwardDrag
        ? startHeight + delta
        : startHeight - delta;
      const clamped = clampNumber(nextHeight, bounds.min, bounds.max);
      element.style.height = `${Math.round(clamped)}px`;
      layoutTimeline();
    };

    const onEnd = (endEvent) => {
      if (endEvent.pointerId !== event.pointerId) {
        return;
      }
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
      element.classList.remove("is-resizing");
      document.body.classList.remove("is-resizing-sheet");
      clampSheetHeight(element);
      rememberSheetExpanded(element);
      layoutTimeline();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
  }

  function resizeSheetByKey(element, grow) {
    if (!element) {
      return;
    }
    const bounds = sheetHeightBounds(element);
    const current = element.getBoundingClientRect().height;
    const nextHeight = clampNumber(
      current + (grow ? SHEET_KEYBOARD_STEP : -SHEET_KEYBOARD_STEP),
      bounds.min,
      bounds.max
    );
    element.style.height = `${Math.round(nextHeight)}px`;
    rememberSheetExpanded(element);
    layoutTimeline();
  }

  function timelineView() {
    const timeline = state.timeline;
    if (!timeline) {
      return null;
    }
    const fullOldest = Number(timeline.oldest_ma);
    const fullYoungest = Number(timeline.youngest_ma);
    const fullSpan = fullOldest - fullYoungest;
    if (!Number.isFinite(fullOldest) || !Number.isFinite(fullYoungest) || !(fullSpan > 0)) {
      return null;
    }
    const storedOldest = Number.isFinite(state.timelineViewOldest)
      ? state.timelineViewOldest
      : fullOldest;
    const storedYoungest = Number.isFinite(state.timelineViewYoungest)
      ? state.timelineViewYoungest
      : fullYoungest;
    const minSpan = fullSpan / TIMELINE_ZOOM_MAX;
    const span = clampNumber(storedOldest - storedYoungest, minSpan, fullSpan);
    const oldest = clampNumber(storedOldest, fullYoungest + span, fullOldest);
    const youngest = oldest - span;
    return {
      oldest,
      youngest,
      span,
      fullOldest,
      fullYoungest,
      fullSpan,
      zoom: fullSpan / span
    };
  }

  function setTimelineView(oldest, youngest) {
    const timeline = state.timeline;
    if (!timeline || !Number.isFinite(oldest) || !Number.isFinite(youngest)) {
      return false;
    }
    const fullOldest = Number(timeline.oldest_ma);
    const fullYoungest = Number(timeline.youngest_ma);
    const fullSpan = fullOldest - fullYoungest;
    if (!(fullSpan > 0)) {
      return false;
    }
    const previous = timelineView();
    const span = clampNumber(oldest - youngest, fullSpan / TIMELINE_ZOOM_MAX, fullSpan);
    const nextOldest = clampNumber(oldest, fullYoungest + span, fullOldest);
    const nextYoungest = nextOldest - span;
    if (span >= fullSpan - 1e-6) {
      state.timelineViewOldest = null;
      state.timelineViewYoungest = null;
    } else {
      state.timelineViewOldest = nextOldest;
      state.timelineViewYoungest = nextYoungest;
    }
    if (!previous) {
      return true;
    }
    return Math.abs(previous.oldest - nextOldest) > 1e-6
      || Math.abs(previous.youngest - nextYoungest) > 1e-6;
  }

  function resetTimelineView() {
    state.timelineViewOldest = null;
    state.timelineViewYoungest = null;
  }

  function resetTimelineViewToDefaultEra() {
    const stages = state.timeline && Array.isArray(state.timeline.stages)
      ? state.timeline.stages
      : [];
    const eraStages = stages.filter((stage) => stage.era === TIMELINE_DEFAULT_ERA);
    if (!eraStages.length) {
      resetTimelineView();
      return;
    }
    const oldest = Math.max(...eraStages.map((stage) => Number(stage.older_ma)));
    const youngest = Math.min(...eraStages.map((stage) => Number(stage.younger_ma)));
    if (!Number.isFinite(oldest) || !Number.isFinite(youngest) || oldest <= youngest) {
      resetTimelineView();
      return;
    }
    setTimelineView(oldest, youngest);
  }

  function fitTimelineViewToRange(older, younger) {
    const timeline = state.timeline;
    if (!timeline) {
      return null;
    }
    const fullOldest = Number(timeline.oldest_ma);
    const fullYoungest = Number(timeline.youngest_ma);
    const fullSpan = fullOldest - fullYoungest;
    if (!Number.isFinite(fullOldest) || !Number.isFinite(fullYoungest) || !(fullSpan > 0)) {
      return null;
    }
    const clampedOlder = clampNumber(Math.max(older, younger), fullYoungest, fullOldest);
    const clampedYounger = clampNumber(Math.min(older, younger), fullYoungest, fullOldest);
    const minSpan = fullSpan / TIMELINE_ZOOM_MAX;
    const rangeSpan = clampedOlder - clampedYounger;
    const span = clampNumber(rangeSpan * TIMELINE_FIT_PADDING, minSpan, fullSpan);
    const center = (clampedOlder + clampedYounger) / 2;
    let nextOldest = center + span / 2;
    let nextYoungest = center - span / 2;
    if (nextYoungest < fullYoungest) {
      nextYoungest = fullYoungest;
      nextOldest = nextYoungest + span;
    }
    if (nextOldest > fullOldest) {
      nextOldest = fullOldest;
      nextYoungest = nextOldest - span;
    }
    return { oldest: nextOldest, youngest: nextYoungest };
  }

  function cancelTimelineAnimation(complete = false) {
    const animation = timelineAnimation;
    if (!animation) {
      return;
    }
    window.cancelAnimationFrame(animation.frame);
    timelineAnimation = null;
    if (timelineScale) {
      timelineScale.classList.remove("is-animating");
    }
    if (complete && typeof animation.complete === "function") {
      animation.complete();
    }
  }

  function applyTimelineFrame(viewOldest, viewYoungest, older, younger) {
    setTimelineView(viewOldest, viewYoungest);
    state.timelineRangeOlder = Math.max(older, younger);
    state.timelineRangeYounger = Math.min(older, younger);
    renderTimelineScale();
    updateTimelineUi(true);
  }

  function animateTimelineTo(view, older, younger) {
    if (!state.timeline || !view) {
      return false;
    }
    const startView = timelineView();
    if (!startView) {
      return false;
    }
    cancelTimelineAnimation();
    const targetOlder = Math.max(older, younger);
    const targetYounger = Math.min(older, younger);
    const targetSpan = clampNumber(
      Math.abs(view.oldest - view.youngest),
      startView.fullSpan / TIMELINE_ZOOM_MAX,
      startView.fullSpan
    );
    const targetOldest = clampNumber(
      Math.max(view.oldest, view.youngest),
      startView.fullYoungest + targetSpan,
      startView.fullOldest
    );
    const targetYoungest = targetOldest - targetSpan;
    const startOlderRaw = Number.isFinite(state.timelineRangeOlder)
      ? state.timelineRangeOlder
      : state.timelineMa;
    const startYoungerRaw = Number.isFinite(state.timelineRangeYounger)
      ? state.timelineRangeYounger
      : state.timelineMa;
    const startOlder = Math.max(startOlderRaw, startYoungerRaw);
    const startYounger = Math.min(startOlderRaw, startYoungerRaw);
    const complete = () => applyTimelineFrame(targetOldest, targetYoungest, targetOlder, targetYounger);
    const viewChanged = Math.abs(startView.oldest - targetOldest) > 1e-4
      || Math.abs(startView.youngest - targetYoungest) > 1e-4;
    const rangeChanged = Math.abs(startOlder - targetOlder) > 1e-4
      || Math.abs(startYounger - targetYounger) > 1e-4;
    if (!viewChanged && !rangeChanged) {
      complete();
      return false;
    }
    const reducedMotion = typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      complete();
      return false;
    }
    const startCenter = (startView.oldest + startView.youngest) / 2;
    const targetCenter = (targetOldest + targetYoungest) / 2;
    const spanRatio = targetSpan / startView.span;
    const startedAt = performance.now();
    if (timelineScale) {
      timelineScale.classList.add("is-animating");
    }
    const animation = { frame: 0, complete };
    timelineAnimation = animation;
    const step = (now) => {
      if (timelineAnimation !== animation) {
        return;
      }
      const progress = clampNumber((now - startedAt) / TIMELINE_ANIMATION_DURATION, 0, 1);
      const eased = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - ((-2 * progress + 2) ** 3) / 2;
      const span = startView.span * (spanRatio ** eased);
      const center = startCenter + (targetCenter - startCenter) * eased;
      applyTimelineFrame(
        center + span / 2,
        center - span / 2,
        startOlder + (targetOlder - startOlder) * eased,
        startYounger + (targetYounger - startYounger) * eased
      );
      if (progress >= 1) {
        timelineAnimation = null;
        if (timelineScale) {
          timelineScale.classList.remove("is-animating");
        }
        complete();
        return;
      }
      animation.frame = window.requestAnimationFrame(step);
    };
    animation.frame = window.requestAnimationFrame(step);
    return true;
  }

  function syncTimelineFollowUi() {
    if (!timelineFollowInput) {
      return;
    }
    const available = state.timelineEnabled;
    const active = available && state.timelineFollowFilters;
    timelineFollowInput.checked = state.timelineFollowFilters;
    timelineFollowInput.disabled = !available;
    if (timelineFollowLabel) {
      timelineFollowLabel.classList.toggle("is-active", active);
      timelineFollowLabel.classList.toggle("is-disabled", !available);
    }
    if (timelinePanel) {
      timelinePanel.classList.toggle("is-following", active);
    }
  }

  function disableTimelineFollowForManualChange() {
    if (!state.timelineFollowFilters) {
      return false;
    }
    state.timelineFollowFilters = false;
    syncTimelineFollowUi();
    return true;
  }

  function timelinePrecision(view) {
    if (!view) {
      return 1;
    }
    if (view.span < 25) {
      return 3;
    }
    return view.zoom > 1.001 ? 2 : 1;
  }

  function formatTimelineMa(ma, view) {
    const number = Number(ma);
    if (!Number.isFinite(number)) {
      return null;
    }
    return number.toLocaleString("en-US", {
      maximumFractionDigits: view && view.span < 40 ? 2 : 1
    });
  }

  function roundTimelineMa(ma, view) {
    const factor = 10 ** timelinePrecision(view);
    return Math.round(ma * factor) / factor;
  }

  function timelineRangeToMa(value) {
    const view = timelineView();
    if (!view) {
      return TIMELINE_DEFAULT_MA;
    }
    const raw = Number(value);
    const progress = clampNumber(Number.isFinite(raw) ? raw : 0, 0, TIMELINE_RANGE_MAX) / TIMELINE_RANGE_MAX;
    const ma = roundTimelineMa(view.oldest - view.span * progress, view);
    return clampNumber(ma, view.youngest, view.oldest);
  }

  function timelineMaToRange(ma) {
    const view = timelineView();
    if (!view || !Number.isFinite(ma)) {
      return TIMELINE_RANGE_MAX / 2;
    }
    const progress = clampNumber((view.oldest - ma) / view.span, 0, 1);
    return Math.round(progress * TIMELINE_RANGE_MAX);
  }

  function timelineRangeValueFromClientX(clientX, rect) {
    const usableWidth = Math.max(1, rect.width - TIMELINE_RANGE_THUMB_WIDTH);
    const position = clientX - rect.left - TIMELINE_RANGE_THUMB_WIDTH / 2;
    return Math.round(clampNumber(position / usableWidth, 0, 1) * TIMELINE_RANGE_MAX);
  }

  function timelineStageAt(ma) {
    const stages = state.timeline && Array.isArray(state.timeline.stages)
      ? state.timeline.stages
      : [];
    return stages.find((stage) => ma <= stage.older_ma && ma >= stage.younger_ma)
      || stages[stages.length - 1]
      || null;
  }

  function timelineRangeDefaults(timeline, ma) {
    const oldest = Number(timeline.oldest_ma);
    const youngest = Number(timeline.youngest_ma);
    const older = Math.min(oldest, ma + TIMELINE_RANGE_HALF_SPAN);
    const younger = Math.max(youngest, ma - TIMELINE_RANGE_HALF_SPAN);
    return {
      older: Math.max(older, younger),
      younger: Math.min(older, younger)
    };
  }

  function timelineSelectedRangeLabel(older, younger) {
    const olderStage = timelineStageAt(older);
    const youngerStage = timelineStageAt(younger);
    if (!olderStage || !youngerStage) {
      return "—";
    }
    if (olderStage.stage === youngerStage.stage) {
      return `${olderStage.period} · ${olderStage.epoch} · ${olderStage.stage}`;
    }
    if (olderStage.period === youngerStage.period) {
      return `${olderStage.period} · ${olderStage.stage} — ${youngerStage.stage}`;
    }
    return `${olderStage.period} — ${youngerStage.period}`;
  }

  function timelineSpanLabel(view) {
    const stages = state.timeline && Array.isArray(state.timeline.stages)
      ? state.timeline.stages
      : [];
    const visible = [];
    for (const stage of stages) {
      const overlap = Math.min(view.oldest, stage.older_ma)
        - Math.max(view.youngest, stage.younger_ma);
      if (overlap > 0) {
        visible.push({ stage, share: overlap / view.span });
      }
    }
    const periods = [];
    for (const item of visible) {
      const period = item.stage.period;
      if (periods[periods.length - 1] !== period) {
        periods.push(period);
      }
    }
    const periodLabel = periods.length > 1
      ? `${periods[0]} — ${periods[periods.length - 1]}`
      : periods[0] || "—";
    if (view.zoom <= 1.01 || !visible.length) {
      return periodLabel;
    }
    const significant = visible.filter((item) => item.share >= 0.08);
    const labelStages = (significant.length ? significant : visible).map((item) => item.stage);
    const stageLabel = labelStages.length === 1
      ? labelStages[0].stage
      : `${labelStages[0].stage} — ${labelStages[labelStages.length - 1].stage}`;
    if (periods.length === 1 || visible.length <= 4) {
      return `${periodLabel} · ${stageLabel}`;
    }
    return periodLabel;
  }

  function renderTimelineScale() {
    const view = timelineView();
    if (!view) {
      return;
    }
    const oldest = view.oldest;
    const span = view.span;
    const stages = state.timeline.stages || [];
    const periods = [];
    for (const stage of stages) {
      const last = periods[periods.length - 1];
      if (last && last.period === stage.period) {
        last.younger_ma = stage.younger_ma;
      } else {
        periods.push({
          period: stage.period,
          older_ma: stage.older_ma,
          younger_ma: stage.younger_ma
        });
      }
    }
    const periodFragment = document.createDocumentFragment();
    for (const period of periods) {
      const startPct = ((oldest - period.older_ma) / span) * 100;
      const endPct = ((oldest - period.younger_ma) / span) * 100;
      const left = Math.max(0, startPct);
      const right = Math.min(100, endPct);
      if (right <= left) {
        continue;
      }
      const segment = document.createElement("div");
      segment.className = `timeline__period timeline__period--${period.period.toLowerCase()}`;
      segment.style.left = `${left}%`;
      segment.style.width = `${right - left}%`;
      const label = document.createElement("span");
      label.className = "timeline__period-name";
      label.textContent = period.period;
      segment.append(label);
      periodFragment.append(segment);
    }
    timelinePeriods.replaceChildren(periodFragment);

    const tickFragment = document.createDocumentFragment();
    stages.forEach((stage, index) => {
      const pct = ((oldest - stage.older_ma) / span) * 100;
      if (index === 0 || pct <= 0 || pct >= 100) {
        return;
      }
      const tick = document.createElement("span");
      const previous = stages[index - 1];
      tick.className = stage.epoch !== previous.epoch
        ? "timeline__tick timeline__tick--epoch"
        : "timeline__tick";
      tick.style.left = `${pct}%`;
      tickFragment.append(tick);
    });
    timelineTicks.replaceChildren(tickFragment);

    const stageFragment = document.createDocumentFragment();
    const trackWidth = timelineScale ? timelineScale.clientWidth : 0;
    if (view.zoom >= 1.2 && trackWidth > 0) {
      for (const stage of stages) {
        const startPct = ((oldest - stage.older_ma) / span) * 100;
        const endPct = ((oldest - stage.younger_ma) / span) * 100;
        const left = Math.max(0, startPct);
        const right = Math.min(100, endPct);
        const widthPct = right - left;
        if (widthPct <= 0 || (widthPct / 100) * trackWidth < 42) {
          continue;
        }
        const label = document.createElement("span");
        label.className = "timeline__stage";
        label.style.left = `${left}%`;
        label.style.width = `${widthPct}%`;
        const name = document.createElement("span");
        name.className = "timeline__stage-name";
        name.textContent = stage.stage;
        label.append(name);
        stageFragment.append(label);
      }
    }
    timelineStageLabels.replaceChildren(stageFragment);
    timelineScale.classList.toggle("is-zoomed", view.zoom > 1.01);
  }

  function setTimelineModeUi(mode) {
    timelineModeButtons.forEach((button) => {
      const active = button.dataset.timelineMode === mode;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function setTimelineActiveHandle(handle) {
    timelineRangeOlder.classList.toggle("is-active", handle === "older");
    timelineRangeYounger.classList.toggle("is-active", handle === "younger");
  }

  function updateTimelineRangeFromInputs(changedHandle) {
    cancelTimelineAnimation();
    disableTimelineFollowForManualChange();
    let olderValue = Number(timelineRangeOlder.value);
    let youngerValue = Number(timelineRangeYounger.value);
    if (!Number.isFinite(olderValue) || !Number.isFinite(youngerValue)) {
      return;
    }
    if (changedHandle === "older" && olderValue > youngerValue) {
      olderValue = youngerValue;
    }
    if (changedHandle === "younger" && youngerValue < olderValue) {
      youngerValue = olderValue;
    }
    timelineRangeOlder.value = String(olderValue);
    timelineRangeYounger.value = String(youngerValue);
    const older = timelineRangeToMa(olderValue);
    const younger = timelineRangeToMa(youngerValue);
    state.timelineRangeOlder = Math.max(older, younger);
    state.timelineRangeYounger = Math.min(older, younger);
    setTimelineActiveHandle(changedHandle);
    updateTimelineUi();
    if (state.timelineEnabled) {
      applyFilters();
    }
  }

  function setTimelineMode(mode) {
    if (mode !== "point" && mode !== "range") {
      return;
    }
    if (!state.timeline || state.timelineMode === mode) {
      return;
    }
    cancelTimelineAnimation();
    const wasFollowing = state.timelineFollowFilters;
    disableTimelineFollowForManualChange();
    state.timelineMode = mode;
    const view = timelineView();
    if (view) {
      const older = Math.max(state.timelineRangeOlder, state.timelineRangeYounger);
      const younger = Math.min(state.timelineRangeOlder, state.timelineRangeYounger);
      if (mode === "point" && wasFollowing && (state.timelineMa > older || state.timelineMa < younger)) {
        const midpoint = roundTimelineMa((older + younger) / 2, view);
        state.timelineMa = clampNumber(midpoint, view.fullYoungest, view.fullOldest);
      }
      const visible = mode === "point"
        ? state.timelineMa <= view.oldest + 1e-6 && state.timelineMa >= view.youngest - 1e-6
        : older <= view.oldest + 1e-6 && younger >= view.youngest - 1e-6;
      if (!visible) {
        resetTimelineView();
        renderTimelineScale();
      }
    }
    setTimelineModeUi(mode);
    pendingCameraFocus = false;
    updateTimelineUi(true);
    if (state.timelineEnabled) {
      applyFilters();
    }
  }

  function updateTimelineUi(syncRange = false) {
    syncTimelineFollowUi();
    schedulePersistSettings();
    if (!state.timeline) {
      return;
    }
    const view = timelineView();
    if (!view) {
      return;
    }
    const isRange = state.timelineMode === "range";
    timelinePanel.classList.toggle("is-disabled", !state.timelineEnabled);
    timelineEnabledInput.checked = state.timelineEnabled;
    timelineRange.hidden = isRange;
    timelineRangeOlder.hidden = !isRange;
    timelineRangeYounger.hidden = !isRange;
    timelineSelection.hidden = !isRange;
    timelineShadeLeft.hidden = !isRange;
    timelineShadeRight.hidden = !isRange;
    timelineScale.classList.toggle("is-range-mode", isRange);
    timelineOldest.textContent = `${formatTimelineMa(view.oldest, view) || "—"} Ma`;
    timelineSpan.textContent = timelineSpanLabel(view);
    timelineYoungest.textContent = `${formatTimelineMa(view.youngest, view) || "—"} Ma`;

    if (isRange) {
      const older = Number.isFinite(state.timelineRangeOlder) ? state.timelineRangeOlder : state.timelineMa;
      const younger = Number.isFinite(state.timelineRangeYounger) ? state.timelineRangeYounger : state.timelineMa;
      const olderStage = timelineStageAt(older);
      const youngerStage = timelineStageAt(younger);
      const olderLabel = `${formatTimelineMa(older, view) || "—"} Ma`;
      const youngerLabel = `${formatTimelineMa(younger, view) || "—"} Ma`;
      const olderInView = older <= view.oldest + 1e-6 && older >= view.youngest - 1e-6;
      const youngerInView = younger <= view.oldest + 1e-6 && younger >= view.youngest - 1e-6;
      const olderBeyondDomain = older > view.fullOldest + 1e-6 || older < view.fullYoungest - 1e-6;
      const youngerBeyondDomain = younger > view.fullOldest + 1e-6 || younger < view.fullYoungest - 1e-6;
      timelineAge.textContent = `${olderLabel} – ${youngerLabel}`;
      timelineAge.title = "Selected range: older boundary to younger boundary";
      timelinePeriod.textContent = timelineSelectedRangeLabel(older, younger);
      timelineScale.classList.remove("is-selection-outside");
      timelineScale.classList.toggle("is-older-outside", !olderInView);
      timelineScale.classList.toggle("is-younger-outside", !youngerInView);
      timelineScale.classList.toggle("is-older-beyond-domain", olderBeyondDomain);
      timelineScale.classList.toggle("is-younger-beyond-domain", youngerBeyondDomain);
      const olderPct = clampNumber(((view.oldest - older) / view.span) * 100, 0, 100);
      const youngerPct = clampNumber(((view.oldest - younger) / view.span) * 100, 0, 100);
      const olderOffset = olderInView
        ? TIMELINE_RANGE_THUMB_WIDTH * (0.5 - olderPct / 100)
        : 0;
      const youngerOffset = youngerInView
        ? TIMELINE_RANGE_THUMB_WIDTH * (0.5 - youngerPct / 100)
        : 0;
      const span = Math.max(0, youngerPct - olderPct);
      const edgeExpression = (pct, offset) => (
        offset < 0
          ? `calc(${pct}% - ${Math.abs(offset)}px)`
          : `calc(${pct}% + ${offset}px)`
      );
      const widthOffset = youngerOffset - olderOffset;
      const leftExpression = edgeExpression(olderPct, olderOffset);
      const rightExpression = edgeExpression(youngerPct, youngerOffset);
      const widthExpression = widthOffset < 0
        ? `calc(${span}% - ${Math.abs(widthOffset)}px)`
        : `calc(${span}% + ${widthOffset}px)`;
      timelineSelection.style.left = leftExpression;
      timelineSelection.style.width = widthExpression;
      timelineShadeLeft.style.width = leftExpression;
      timelineShadeRight.style.left = rightExpression;
      timelineRangeOlder.setAttribute(
        "aria-valuetext",
        olderStage
          ? `${olderLabel} ago, ${olderStage.period}, ${olderStage.epoch}, ${olderStage.stage}`
          : `${olderLabel} ago`
      );
      timelineRangeYounger.setAttribute(
        "aria-valuetext",
        youngerStage
          ? `${youngerLabel} ago, ${youngerStage.period}, ${youngerStage.epoch}, ${youngerStage.stage}`
          : `${youngerLabel} ago`
      );
      timelineRangeOlder.title = olderBeyondDomain
        ? `From ${olderLabel} (older boundary, beyond timeline limit)`
        : `From ${olderLabel} (older boundary)`;
      timelineRangeYounger.title = youngerBeyondDomain
        ? `To ${youngerLabel} (younger boundary, beyond timeline limit)`
        : `To ${youngerLabel} (younger boundary)`;
      if (syncRange) {
        timelineRangeOlder.value = String(timelineMaToRange(older));
        timelineRangeYounger.value = String(timelineMaToRange(younger));
      }
      return;
    }

    const ma = state.timelineMa;
    const stage = timelineStageAt(ma);
    const ageLabel = `${formatTimelineMa(ma, view) || "—"} Ma`;
    const inView = ma <= view.oldest + 1e-6 && ma >= view.youngest - 1e-6;
    timelineAge.textContent = ageLabel;
    timelineAge.title = "";
    timelinePeriod.textContent = stage
      ? `${stage.period} · ${stage.epoch} · ${stage.stage}`
      : "—";
    timelineScale.classList.remove("is-older-outside", "is-younger-outside", "is-older-beyond-domain", "is-younger-beyond-domain");
    timelineScale.classList.toggle("is-selection-outside", !inView);
    timelineSelection.style.removeProperty("left");
    timelineSelection.style.removeProperty("width");
    timelineShadeLeft.style.removeProperty("width");
    timelineShadeRight.style.removeProperty("left");
    timelineRange.setAttribute(
      "aria-valuetext",
      stage
        ? `${ageLabel} ago, ${stage.period}, ${stage.epoch}, ${stage.stage}`
        : `${ageLabel} ago`
    );
    if (syncRange) {
      timelineRange.value = String(timelineMaToRange(ma));
    }
  }

  function applyFollowedTimeRange(timeRange) {
    if (!state.timeline || !timeRange) {
      return false;
    }
    const older = Number(timeRange.older_ma);
    const younger = Number(timeRange.younger_ma);
    if (!Number.isFinite(older) || !Number.isFinite(younger)) {
      return false;
    }
    const normalizedOlder = Math.max(older, younger);
    const normalizedYounger = Math.min(older, younger);
    state.timelineMode = "range";
    setTimelineModeUi("range");
    const view = fitTimelineViewToRange(normalizedOlder, normalizedYounger);
    if (view) {
      animateTimelineTo(view, normalizedOlder, normalizedYounger);
    } else {
      state.timelineRangeOlder = normalizedOlder;
      state.timelineRangeYounger = normalizedYounger;
      updateTimelineUi(true);
    }
    return true;
  }

  function setupTimeline(timeline) {
    cancelTimelineAnimation();
    const stages = timeline && Array.isArray(timeline.stages) ? timeline.stages : [];
    const oldest = Number(timeline && timeline.oldest_ma);
    const youngest = Number(timeline && timeline.youngest_ma);
    if (!stages.length || !Number.isFinite(oldest) || !Number.isFinite(youngest) || oldest <= youngest) {
      state.timeline = null;
      state.timelineMode = "point";
      state.timelineEnabled = false;
      state.timelineRangeOlder = null;
      state.timelineRangeYounger = null;
      resetTimelineView();
      timelinePanel.hidden = true;
      return;
    }
    state.timeline = timeline;
    const saved = restoredTimelineSettings;
    const savedMa = saved && saved.ma !== null ? saved.ma : TIMELINE_DEFAULT_MA;
    state.timelineMa = Math.min(oldest, Math.max(youngest, savedMa));
    const rangeDefaults = timelineRangeDefaults(timeline, state.timelineMa);
    if (saved && saved.rangeOlder !== null && saved.rangeYounger !== null) {
      state.timelineRangeOlder = clampNumber(Math.max(saved.rangeOlder, saved.rangeYounger), youngest, oldest);
      state.timelineRangeYounger = clampNumber(Math.min(saved.rangeOlder, saved.rangeYounger), youngest, oldest);
    } else {
      state.timelineRangeOlder = rangeDefaults.older;
      state.timelineRangeYounger = rangeDefaults.younger;
    }
    if (saved) {
      if (saved.enabled !== null) {
        state.timelineEnabled = saved.enabled;
      }
      if (saved.followFilters !== null) {
        state.timelineFollowFilters = saved.followFilters;
      }
      if (saved.mode !== null) {
        state.timelineMode = saved.mode;
      }
    }
    setTimelineModeUi(state.timelineMode);
    setTimelineActiveHandle("older");
    if (saved && saved.viewOldest !== null && saved.viewYoungest !== null) {
      setTimelineView(
        Math.max(saved.viewOldest, saved.viewYoungest),
        Math.min(saved.viewOldest, saved.viewYoungest)
      );
    } else {
      resetTimelineViewToDefaultEra();
    }
    timelinePanel.hidden = false;
    document.body.classList.add("has-timeline");
    renderTimelineScale();
    updateTimelineUi(true);
    layoutTimeline();
  }

  function timelinePanelRect(panel) {
    if (!panel) {
      return null;
    }
    const styles = window.getComputedStyle(panel);
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const left = panel === sidebar
      ? window.innerWidth - (Number.parseFloat(styles.right) || 0) - width
      : Number.parseFloat(styles.left) || 0;
    const top = panel === sidebar
      ? Number.parseFloat(styles.top) || 0
      : window.innerHeight - (Number.parseFloat(styles.bottom) || 0) - height;
    return {
      left,
      right: left + width,
      top,
      bottom: top + height
    };
  }

  function subtractTimelineInterval(intervals, blockedLeft, blockedRight) {
    const next = [];
    for (const [left, right] of intervals) {
      if (blockedRight <= left || blockedLeft >= right) {
        next.push([left, right]);
        continue;
      }
      if (blockedLeft > left) {
        next.push([left, Math.min(right, blockedLeft)]);
      }
      if (blockedRight < right) {
        next.push([Math.max(left, blockedRight), right]);
      }
    }
    return next.filter(([left, right]) => right - left > 0.5);
  }

  function layoutTimeline() {
    if (!timelinePanel || timelinePanel.hidden) {
      return;
    }
    if (!window.matchMedia(`(min-width: ${TIMELINE_LAYOUT_MIN_WIDTH}px)`).matches) {
      timelinePanel.style.removeProperty("left");
      timelinePanel.style.removeProperty("width");
      const view = timelineView();
      if (view && view.zoom >= 1.2) {
        renderTimelineScale();
      }
      return;
    }
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const desiredWidth = Math.min(
      TIMELINE_LAYOUT_MAX_WIDTH,
      viewportWidth - TIMELINE_LAYOUT_EDGE * 2
    );
    if (desiredWidth <= 0) {
      return;
    }
    const timelineStyles = window.getComputedStyle(timelinePanel);
    const bottomOffset = Number.parseFloat(timelineStyles.bottom) || 0;
    const timelineHeight = timelinePanel.offsetHeight;
    const timelineBottom = viewportHeight - bottomOffset;
    const timelineTop = timelineBottom - timelineHeight;
    const panels = [];
    if (detail && !detail.hidden) {
      const rect = timelinePanelRect(detail);
      if (rect) {
        panels.push(rect);
      }
    }
    if (sidebar && document.body.classList.contains("filters-open")) {
      const rect = timelinePanelRect(sidebar);
      if (rect) {
        panels.push(rect);
      }
    }
    const blockers = panels
      .filter((rect) => rect.bottom > timelineTop && rect.top < timelineBottom)
      .map((rect) => ({
        left: rect.left - TIMELINE_LAYOUT_GAP,
        right: rect.right + TIMELINE_LAYOUT_GAP
      }));
    const boundsLeft = TIMELINE_LAYOUT_EDGE;
    const boundsRight = viewportWidth - TIMELINE_LAYOUT_EDGE;
    const defaultLeft = (viewportWidth - desiredWidth) / 2;
    const defaultRight = defaultLeft + desiredWidth;
    const defaultConflicts = blockers.some((blocker) => (
      blocker.left < defaultRight && blocker.right > defaultLeft
    ));
    let layoutWidth = desiredWidth;
    let layoutLeft = defaultLeft;
    if (defaultConflicts) {
      let intervals = [[boundsLeft, boundsRight]];
      for (const blocker of blockers) {
        intervals = subtractTimelineInterval(intervals, blocker.left, blocker.right);
      }
      const candidates = intervals
        .map(([left, right]) => {
          const intervalWidth = right - left;
          return {
            left,
            right,
            intervalWidth,
            width: Math.min(desiredWidth, intervalWidth),
            fits: intervalWidth >= desiredWidth - 0.5,
            center: (left + right) / 2
          };
        })
        .filter((candidate) => candidate.width > 0.5);
      if (candidates.length) {
        candidates.sort((a, b) => {
          if (a.fits !== b.fits) {
            return a.fits ? -1 : 1;
          }
          if (Math.abs(a.width - b.width) > 0.5) {
            return b.width - a.width;
          }
          return Math.abs(a.center - viewportWidth / 2) - Math.abs(b.center - viewportWidth / 2);
        });
        const chosen = candidates[0];
        layoutWidth = chosen.width;
        layoutLeft = chosen.fits
          ? chosen.left + (chosen.intervalWidth - layoutWidth) / 2
          : chosen.left;
      }
    }
    const nextLeft = `${Math.round(layoutLeft + layoutWidth / 2)}px`;
    const nextWidth = `${Math.round(layoutWidth)}px`;
    const changed = timelinePanel.style.left !== nextLeft || timelinePanel.style.width !== nextWidth;
    timelinePanel.style.left = nextLeft;
    timelinePanel.style.width = nextWidth;
    const view = timelineView();
    if (changed && view && view.zoom >= 1.2) {
      renderTimelineScale();
    }
  }

  function timelineZoomAt(clientX, factor) {
    const view = timelineView();
    if (!view || !timelineScale || !Number.isFinite(factor) || factor <= 0) {
      return false;
    }
    const rect = timelineScale.getBoundingClientRect();
    if (!(rect.width > 0)) {
      return false;
    }
    const ratio = clampNumber((clientX - rect.left) / rect.width, 0, 1);
    const anchorMa = view.oldest - view.span * ratio;
    const nextSpan = clampNumber(view.span / factor, view.fullSpan / TIMELINE_ZOOM_MAX, view.fullSpan);
    if (Math.abs(nextSpan - view.span) < 1e-7) {
      return false;
    }
    cancelTimelineAnimation();
    const nextOldest = anchorMa + nextSpan * ratio;
    const changed = setTimelineView(nextOldest, nextOldest - nextSpan);
    if (changed) {
      renderTimelineScale();
      updateTimelineUi(true);
    }
    return changed;
  }

  function panTimeline(delta) {
    const view = timelineView();
    if (!view || view.zoom <= 1.001 || !Number.isFinite(delta) || delta === 0) {
      return false;
    }
    cancelTimelineAnimation();
    const shift = delta * TIMELINE_PAN_SPEED * view.span;
    const changed = setTimelineView(view.oldest - shift, view.youngest - shift);
    if (changed) {
      renderTimelineScale();
      updateTimelineUi(true);
    }
    return changed;
  }

  function panTimelineByPixels(deltaX, width) {
    const view = timelineView();
    if (!view || view.zoom <= 1.001 || !Number.isFinite(deltaX) || deltaX === 0 || !(width > 0)) {
      return false;
    }
    cancelTimelineAnimation();
    const shift = (deltaX / width) * view.span;
    const changed = setTimelineView(view.oldest + shift, view.youngest + shift);
    if (changed) {
      renderTimelineScale();
      updateTimelineUi(true);
    }
    return changed;
  }

  function finishTimelinePanDrag(pointerId = null) {
    if (!timelinePanDrag) {
      return;
    }
    if (pointerId !== null && timelinePanDrag.pointerId !== pointerId) {
      return;
    }
    const activePointerId = timelinePanDrag.pointerId;
    timelinePanDrag = null;
    timelineScale.classList.remove("is-panning");
    document.body.classList.remove("is-timeline-panning");
    if (typeof timelineScale.hasPointerCapture === "function"
      && timelineScale.hasPointerCapture(activePointerId)) {
      timelineScale.releasePointerCapture(activePointerId);
    }
  }

  function normalizeWheelDelta(event) {
    const multiplier = event.deltaMode === 1
      ? 16
      : event.deltaMode === 2
        ? Math.max(1, timelineScale ? timelineScale.clientHeight : 38)
        : 1;
    return { x: event.deltaX * multiplier, y: event.deltaY * multiplier };
  }

  function statusClass(status) {
    return status === "valid" ? "valid" : "controversial";
  }

  function normalizeSearch(value) {
    return String(value || "").trim().toLocaleLowerCase("en");
  }

  function selectedPickerSet(mode) {
    return mode === "species" ? state.species : filterDimensions[mode].set;
  }

  function pickerModeUi(mode) {
    return mode === "species" ? pickerUi.species : chainUi[mode];
  }

  function pickerModes() {
    return ["species", ...chainModes];
  }

  function pickerLabel(mode, value) {
    const option = (pickerOptions[mode] || []).find((item) => item.value === value);
    return option ? option.label : value;
  }

  function dimensionOptionLabel(mode, value) {
    if (mode === "formation") {
      return value || "No formation";
    }
    if (mode === "country") {
      return countryLabel(value);
    }
    return value || "Not specified";
  }

  function decorateDimensionOptions(mode, rawOptions) {
    const options = (rawOptions || []).map((item) => {
      const value = String(item && item.value !== undefined ? item.value : "");
      const label = dimensionOptionLabel(mode, value);
      return {
        value,
        label,
        search: normalizeSearch(`${label} ${value}`),
        count: Number(item && item.count) || 0
      };
    });
    options.sort((a, b) => {
      if (mode === "formation" && !a.value !== !b.value) {
        return a.value ? -1 : 1;
      }
      return a.label.localeCompare(b.label, "en");
    });
    return options;
  }

  function buildSpeciesOptions(rawOptions) {
    const options = (rawOptions || []).map((item) => {
      const value = String(item && item.value !== undefined ? item.value : "");
      const species = speciesCatalog.get(value);
      const label = species ? `${species.genus} ${species.species}` : value;
      return {
        value,
        label,
        search: normalizeSearch(`${label} ${value}`),
        count: Number(item && item.count) || 0
      };
    });
    options.sort((a, b) => a.label.localeCompare(b.label, "en"));
    return options;
  }

  function applyChainSearch(mode) {
    const ui = chainUi[mode];
    const query = normalizeSearch(ui.query);
    let visible = 0;
    for (const row of ui.rows) {
      const show = !query || row.search.includes(query);
      row.element.hidden = !show;
      if (show) {
        visible += 1;
      }
    }
    if (!ui.empty) {
      return;
    }
    ui.empty.hidden = visible > 0;
    if (!visible) {
      ui.empty.textContent = query ? "No matches" : "No options in current selection";
    }
  }

  function renderChainFilter(mode) {
    const ui = chainUi[mode];
    const selected = filterDimensions[mode].set;
    const options = pickerOptions[mode] || [];
    const scrollTop = ui.list.scrollTop;
    const rows = [];
    const fragment = document.createDocumentFragment();
    for (const item of options) {
      const label = document.createElement("label");
      label.className = "search-option";
      label.title = item.label;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = item.value;
      checkbox.checked = selected.has(item.value);

      const text = document.createElement("span");
      text.className = "search-option__label";
      text.textContent = item.label;

      const count = document.createElement("span");
      count.className = "search-option__count";
      count.textContent = formatInt(item.count);

      label.append(checkbox, text, count);
      fragment.append(label);
      rows.push({ element: label, search: item.search });
    }
    const empty = document.createElement("div");
    empty.className = "search-empty";
    empty.hidden = true;
    fragment.append(empty);
    ui.list.replaceChildren(fragment);
    ui.list.scrollTop = scrollTop;
    ui.rows = rows;
    ui.empty = empty;
    applyChainSearch(mode);
    const count = selected.size;
    ui.badge.hidden = count === 0;
    ui.badge.textContent = count > 0 ? String(count) : "";
    renderSelectedChips(mode);
    if (!ui.dropdown.hidden) {
      positionPickerDropdown(ui);
    }
  }

  function renderPickerOptions(mode) {
    const ui = pickerUi[mode];
    if (ui.dropdown.hidden) {
      ui.dirty = true;
      return;
    }
    ui.dirty = false;
    const options = pickerOptions[mode] || [];
    const query = normalizeSearch(ui.query);
    const selected = selectedPickerSet(mode);
    const filtered = query
      ? options.filter((item) => item.search.includes(query))
      : options;
    const scrollTop = ui.options.scrollTop;
    ui.options.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "search-empty";
      if (query) {
        empty.textContent = "No matches";
      } else if (state.points.length) {
        empty.textContent = "No species match the selected filters";
      } else {
        empty.textContent = "No options available";
      }
      ui.options.append(empty);
      ui.options.scrollTop = 0;
      return;
    }
    const fragment = document.createDocumentFragment();
    for (const item of filtered) {
      const label = document.createElement("label");
      label.className = "search-option";
      label.title = item.label;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = item.value;
      checkbox.checked = selected.has(item.value);

      const text = document.createElement("span");
      text.className = "search-option__label";
      text.textContent = item.label;

      const count = document.createElement("span");
      count.className = "search-option__count";
      count.textContent = formatInt(item.count);

      label.append(checkbox, text, count);
      fragment.append(label);
    }
    ui.options.append(fragment);
    ui.options.scrollTop = scrollTop;
  }

  function renderSelectedChips(mode, revealSelection = false) {
    const ui = pickerModeUi(mode);
    const selected = selectedPickerSet(mode);
    const canReveal = revealSelection
      && sidebar
      && document.body.classList.contains("filters-open");
    const wasFullyExpanded = canReveal ? sheetIsFullyExpanded(sidebar) : false;
    ui.selected.replaceChildren();
    ui.selected.hidden = selected.size === 0;
    if (!selected.size) {
      return;
    }
    const fragment = document.createDocumentFragment();
    for (const value of selected) {
      const labelText = pickerLabel(mode, value);
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "selected-chip";
      chip.dataset.mode = mode;
      chip.dataset.value = value;
      chip.title = `Remove ${labelText}`;

      const label = document.createElement("span");
      label.textContent = labelText;
      const remove = document.createElement("span");
      remove.className = "selected-chip__remove";
      remove.textContent = "×";

      chip.append(label, remove);
      fragment.append(chip);
    }
    ui.selected.append(fragment);
    if (canReveal) {
      revealSheetChild(sidebar, ui.selected.lastElementChild, wasFullyExpanded);
    }
  }

  function syncPickerUi(mode, revealSelection = false) {
    renderPickerOptions(mode);
    renderSelectedChips(mode, revealSelection);
  }

  function syncAllFilters() {
    Object.keys(pickerUi).forEach((mode) => syncPickerUi(mode));
    chainModes.forEach(renderChainFilter);
  }

  function syncStatusButtons() {
    statusButtons.forEach((button) => {
      const active = button.dataset.status === state.validity;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function setChainFilterExpanded(mode, expanded) {
    const ui = chainUi[mode];
    ui.toggle.setAttribute("aria-expanded", String(expanded));
    ui.panel.hidden = !expanded;
    ui.section.classList.toggle("is-collapsed", !expanded);
    if (!expanded) {
      closePickerDropdown(mode);
    }
  }

  function positionPickerDropdown(ui) {
    if (!ui || !ui.dropdown || ui.dropdown.hidden) {
      return;
    }
    const field = ui.input.closest(".search-field");
    const boundary = ui.input.closest(".sidebar__scroll");
    if (!field) {
      return;
    }
    const options = ui.options || ui.list;
    const rect = field.getBoundingClientRect();
    const bounds = boundary
      ? boundary.getBoundingClientRect()
      : { top: 0, bottom: window.innerHeight };
    const naturalHeight = Math.min(220, options.scrollHeight) + 12;
    const spaceBelow = Math.max(0, bounds.bottom - rect.bottom - 6);
    const spaceAbove = Math.max(0, rect.top - bounds.top - 6);
    const openAbove = spaceBelow < naturalHeight && spaceAbove > spaceBelow;
    const available = openAbove ? spaceAbove : spaceBelow;
    const maxOptionsHeight = Math.min(220, Math.max(96, available - 10));
    ui.dropdown.classList.toggle("is-above", openAbove);
    ui.dropdown.style.setProperty("--options-max-height", `${maxOptionsHeight}px`);
  }

  function openPickerDropdown(mode) {
    pickerModes().forEach((otherMode) => {
      if (otherMode !== mode) {
        closePickerDropdown(otherMode);
      }
    });
    const ui = pickerModeUi(mode);
    ui.dropdown.hidden = false;
    if (mode === "species" && ui.dirty) {
      renderPickerOptions(mode);
    }
    ui.input.setAttribute("aria-expanded", "true");
    positionPickerDropdown(ui);
  }

  function closePickerDropdown(mode) {
    const ui = pickerModeUi(mode);
    if (!ui || !ui.dropdown) {
      return;
    }
    ui.dropdown.hidden = true;
    ui.dropdown.classList.remove("is-above");
    ui.dropdown.style.removeProperty("--options-max-height");
    ui.input.setAttribute("aria-expanded", "false");
  }

  function closeAllPickerDropdowns() {
    pickerModes().forEach(closePickerDropdown);
  }

  function syncFilterOrderFromDom() {
    const order = Array.from(chainContainer.children)
      .map((element) => element.dataset.filter)
      .filter((mode) => mode && mode in chainUi);
    if (order.length !== chainModes.length) {
      return false;
    }
    const changed = order.some((mode, index) => mode !== state.filterOrder[index]);
    if (!changed) {
      return false;
    }
    state.filterOrder = order;
    return true;
  }

  function finishFilterDrag() {
    if (!draggedFilterMode) {
      return;
    }
    const ui = chainUi[draggedFilterMode];
    ui.section.classList.remove("is-dragging");
    draggedFilterMode = null;
    if (!syncFilterOrderFromDom()) {
      return;
    }
    pendingCameraFocus = false;
    schedulePersistSettings();
    scheduleFilterApply();
  }

  function setHoveredPoint(point) {
    const next = point || null;
    if (state.hoveredPoint === next) {
      if (next) {
        positionTooltip();
        positionPointHighlight();
      }
      return;
    }
    state.hoveredPoint = next;
    container.style.cursor = next ? "pointer" : "";
    if (!next) {
      tooltip.classList.remove("is-visible");
      tooltip.setAttribute("aria-hidden", "true");
      pointHighlight.hidden = true;
      return;
    }
    tooltip.innerHTML = tooltipHtml(next);
    tooltip.classList.add("is-visible");
    tooltip.setAttribute("aria-hidden", "false");
    positionTooltip();
    positionPointHighlight();
  }

  function isFrontFacing(point, cameraPosition) {
    return point.worldX * cameraPosition.x
      + point.worldY * cameraPosition.y
      + point.worldZ * cameraPosition.z > POINT_RADIUS_SQ;
  }

  function projectPoint(point) {
    if (!globe || !projectedVector) {
      return null;
    }
    const camera = globe.camera();
    const cam = camera.position;
    if (!isFrontFacing(point, cam)) {
      return null;
    }
    camera.updateMatrixWorld();
    projectedVector.set(point.worldX, point.worldY, point.worldZ).applyMatrix4(camera.matrixWorldInverse);
    if (projectedVector.z >= -0.01) {
      return null;
    }
    projectedVector.applyMatrix4(camera.projectionMatrix);
    if (projectedVector.z < -1 || projectedVector.z > 1) {
      return null;
    }
    const rect = container.getBoundingClientRect();
    let x = (projectedVector.x + 1) * 0.5 * rect.width;
    let y = (1 - projectedVector.y) * 0.5 * rect.height;
    if (point.spreadX || point.spreadY) {
      const spacing = pointSpreadSpacing();
      x += point.spreadX * spacing;
      y += point.spreadY * spacing;
    }
    return {
      x: rect.left + x,
      y: rect.top + y
    };
  }

  function cameraCloseness() {
    if (!globe) {
      return 0;
    }
    const cam = globe.camera().position;
    const distance = Math.hypot(cam.x, cam.y, cam.z);
    const span = Math.max(1, MAX_DISTANCE - GLOBE_RADIUS);
    return Math.min(1, Math.max(0, (MAX_DISTANCE - distance) / span));
  }

  function pointMarkerDiameter() {
    return POINT_SIZE_MIN
      + (POINT_SIZE_MAX - POINT_SIZE_MIN) * Math.pow(cameraCloseness(), 1.2);
  }

  function pointSpreadSpacing() {
    return pointMarkerDiameter() * Math.pow(cameraCloseness(), 2);
  }

  function positionPointHighlight() {
    if (!state.hoveredPoint) {
      pointHighlight.hidden = true;
      return;
    }
    const screen = projectPoint(state.hoveredPoint);
    if (!screen) {
      pointHighlight.hidden = true;
      return;
    }
    const diameter = Math.max(7, pointMarkerDiameter() * POINT_HOVER_SCALE);
    pointHighlight.hidden = false;
    pointHighlight.style.width = `${diameter.toFixed(1)}px`;
    pointHighlight.style.height = `${diameter.toFixed(1)}px`;
    pointHighlight.style.transform = `translate3d(${screen.x}px, ${screen.y}px, 0) translate(-50%, -50%)`;
  }

  function clearRadarLayer() {
    if (!radarContext || !radarLayer) {
      return;
    }
    radarContext.setTransform(1, 0, 0, 1, 0, 0);
    radarContext.clearRect(0, 0, radarLayer.width, radarLayer.height);
  }

  function prepareRadarLayer() {
    if (!radarContext || !radarLayer) {
      return null;
    }
    const rect = container.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(MAX_LAYER_DPR, Math.max(1, window.devicePixelRatio || 1));
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (radarLayer.width !== pixelWidth || radarLayer.height !== pixelHeight) {
      radarLayer.width = pixelWidth;
      radarLayer.height = pixelHeight;
      radarLayer.style.width = `${width}px`;
      radarLayer.style.height = `${height}px`;
    }
    radarContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    radarContext.clearRect(0, 0, width, height);
    return { width, height };
  }

  function drawSelectionRadar(timestamp) {
    radarFrame = null;
    if (!state.selectedPoint || !radarContext || !radarLayer || !globe) {
      clearRadarLayer();
      return;
    }
    if (radarStartTime === null) {
      radarStartTime = timestamp;
    }
    const size = prepareRadarLayer();
    if (!size) {
      return;
    }
    const point = state.selectedPoint;
    const camera = globe.camera();
    const cam = camera.position;
    if (isFrontFacing(point, cam)) {
      camera.updateMatrixWorld();
      const elapsed = (timestamp - radarStartTime) % RADAR_PULSE_DURATION;
      const progress = elapsed / RADAR_PULSE_DURATION;
      const distance = Math.hypot(cam.x, cam.y, cam.z);
      const focal = size.height / (2 * Math.tan(camera.fov * Math.PI / 360));
      const screenRadius = pointMarkerDiameter() * RADAR_SIZE_FACTOR * 0.5 * progress;
      const q = screenRadius / Math.max(1, focal);
      const factor = Math.sqrt(1 + q * q);
      const sine = q * distance / (GLOBE_RADIUS * factor);
      const theta = sine >= 1
        ? Math.PI / 2
        : Math.max(0, Math.asin(sine) - Math.atan(q));
      const lat = point.lat * Math.PI / 180;
      const lng = point.lng * Math.PI / 180;
      const centerX = point.worldX / GLOBE_RADIUS;
      const centerY = point.worldY / GLOBE_RADIUS;
      const centerZ = point.worldZ / GLOBE_RADIUS;
      const eastX = Math.cos(lng);
      const eastZ = -Math.sin(lng);
      const northX = -Math.sin(lat) * Math.sin(lng);
      const northY = Math.cos(lat);
      const northZ = -Math.sin(lat) * Math.cos(lng);
      const cosTheta = Math.cos(theta);
      const sinTheta = Math.sin(theta);
      const spread = pointSpreadSpacing();
      const offsetX = (point.spreadX || 0) * spread;
      const offsetY = (point.spreadY || 0) * spread;
      const alpha = progress < 0.6
        ? 0.92 - 0.48 * (progress / 0.6)
        : 0.44 * (1 - (progress - 0.6) / 0.4);
      radarContext.beginPath();
      let drawing = false;
      for (let index = 0; index <= RADAR_SEGMENTS; index += 1) {
        const angle = index / RADAR_SEGMENTS * Math.PI * 2;
        const tangent = Math.cos(angle) * sinTheta;
        const normal = Math.sin(angle) * sinTheta;
        const unitX = centerX * cosTheta + eastX * tangent + northX * normal;
        const unitY = centerY * cosTheta + northY * normal;
        const unitZ = centerZ * cosTheta + eastZ * tangent + northZ * normal;
        const worldX = unitX * GLOBE_RADIUS;
        const worldY = unitY * GLOBE_RADIUS;
        const worldZ = unitZ * GLOBE_RADIUS;
        if (worldX * cam.x + worldY * cam.y + worldZ * cam.z <= POINT_RADIUS_SQ) {
          drawing = false;
          continue;
        }
        projectedVector.set(worldX, worldY, worldZ).applyMatrix4(camera.matrixWorldInverse);
        if (projectedVector.z >= -0.01) {
          drawing = false;
          continue;
        }
        projectedVector.applyMatrix4(camera.projectionMatrix);
        if (projectedVector.z < -1 || projectedVector.z > 1) {
          drawing = false;
          continue;
        }
        const x = (projectedVector.x + 1) * 0.5 * size.width + offsetX;
        const y = (1 - projectedVector.y) * 0.5 * size.height + offsetY;
        if (drawing) {
          radarContext.lineTo(x, y);
        } else {
          radarContext.moveTo(x, y);
          drawing = true;
        }
      }
      radarContext.lineJoin = "round";
      radarContext.lineCap = "round";
      radarContext.strokeStyle = `rgba(126, 232, 255, ${(alpha * 0.18).toFixed(3)})`;
      radarContext.lineWidth = 7;
      radarContext.stroke();
      radarContext.strokeStyle = `rgba(126, 232, 255, ${alpha.toFixed(3)})`;
      radarContext.lineWidth = 2;
      radarContext.stroke();
    }
    radarFrame = window.requestAnimationFrame(drawSelectionRadar);
  }

  function startSelectionRadar() {
    radarStartTime = null;
    if (radarFrame === null) {
      radarFrame = window.requestAnimationFrame(drawSelectionRadar);
    }
  }

  function stopSelectionRadar() {
    if (radarFrame !== null) {
      window.cancelAnimationFrame(radarFrame);
      radarFrame = null;
    }
    radarStartTime = null;
    clearRadarLayer();
  }

  function speciesLabel(point) {
    return `${point.species.genus} ${point.species.species}`;
  }

  function hashSpreadKey(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function createSpreadRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value + 0x6d2b79f5) >>> 0;
      let result = value;
      result = Math.imul(result ^ (result >>> 15), result | 1);
      result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }

  function assignSpreadSlots(points) {
    const groups = new Map();
    for (const point of points) {
      const key = `${point.lat.toFixed(5)}|${point.lng.toFixed(5)}`;
      let group = groups.get(key);
      if (!group) {
        group = [];
        groups.set(key, group);
      }
      group.push(point);
    }
    const minDistanceSq = POINT_SPREAD_MIN_DISTANCE * POINT_SPREAD_MIN_DISTANCE;
    for (const [key, group] of groups) {
      const count = group.length;
      if (count < 2) {
        continue;
      }
      group.sort((a, b) => {
        return speciesLabel(a).localeCompare(speciesLabel(b), "en")
          || String(a.formation || "").localeCompare(String(b.formation || ""), "en")
          || a.id - b.id;
      });
      const random = createSpreadRandom(hashSpreadKey(key));
      const offsets = [];
      let radius = 0.44 * Math.sqrt(count) + 0.08;
      let attempts = 0;
      while (offsets.length < count) {
        const angle = random() * Math.PI * 2;
        const distance = radius * Math.sqrt(random());
        const x = Math.cos(angle) * distance;
        const y = Math.sin(angle) * distance;
        let separated = true;
        for (const other of offsets) {
          const dx = other.x - x;
          const dy = other.y - y;
          if (dx * dx + dy * dy < minDistanceSq) {
            separated = false;
            break;
          }
        }
        attempts += 1;
        if (attempts % 500 === 0) {
          radius += 0.12;
        }
        if (separated) {
          offsets.push({ x, y });
        }
      }
      group.forEach((point, index) => {
        point.spreadX = offsets[index].x;
        point.spreadY = offsets[index].y;
      });
    }
  }

  function pickPoint(clientX, clientY) {
    if (!globe || !projectedVector || !state.visiblePoints.length) {
      return null;
    }
    const rect = container.getBoundingClientRect();
    const camera = globe.camera();
    const cam = camera.position;
    camera.updateMatrixWorld();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const diameter = pointMarkerDiameter();
    const spacing = pointSpreadSpacing();
    const pickRadius = Math.max(
      POINT_PICK_MIN_RADIUS,
      diameter * 0.5 + POINT_PICK_PADDING
    );
    let bestPoint = null;
    let bestDistanceSq = pickRadius * pickRadius;
    for (const point of state.visiblePoints) {
      if (!isFrontFacing(point, cam)) {
        continue;
      }
      projectedVector.set(point.worldX, point.worldY, point.worldZ).applyMatrix4(camera.matrixWorldInverse);
      if (projectedVector.z >= -0.01) {
        continue;
      }
      projectedVector.applyMatrix4(camera.projectionMatrix);
      if (projectedVector.z < -1 || projectedVector.z > 1) {
        continue;
      }
      let x = (projectedVector.x + 1) * 0.5 * rect.width;
      let y = (1 - projectedVector.y) * 0.5 * rect.height;
      if (point.spreadX || point.spreadY) {
        x += point.spreadX * spacing;
        y += point.spreadY * spacing;
      }
      const dx = x - localX;
      const dy = y - localY;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq <= bestDistanceSq) {
        bestDistanceSq = distanceSq;
        bestPoint = point;
      }
    }
    return bestPoint;
  }

  function fillDotPath(coords, radius) {
    if (!coords.length) {
      return;
    }
    pointsContext.beginPath();
    for (let index = 0; index < coords.length; index += 2) {
      const x = coords[index];
      const y = coords[index + 1];
      pointsContext.moveTo(x + radius, y);
      pointsContext.arc(x, y, radius, 0, Math.PI * 2);
    }
    pointsContext.fill();
  }

  function redrawPointsLayer() {
    if (!pointsContext || !pointsLayer || !globe) {
      return;
    }
    const rect = container.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(MAX_LAYER_DPR, Math.max(1, window.devicePixelRatio || 1));
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (pointsLayer.width !== pixelWidth || pointsLayer.height !== pixelHeight) {
      pointsLayer.width = pixelWidth;
      pointsLayer.height = pixelHeight;
      pointsLayer.style.width = `${width}px`;
      pointsLayer.style.height = `${height}px`;
    }
    pointsContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    pointsContext.clearRect(0, 0, width, height);

    validScreenPoints.length = 0;
    controversialScreenPoints.length = 0;
    const diameter = pointMarkerDiameter();
    const radius = diameter * 0.5;
    const spacing = pointSpreadSpacing();
    if (state.visiblePoints.length) {
      const camera = globe.camera();
      const cam = camera.position;
      camera.updateMatrixWorld();
      for (const point of state.visiblePoints) {
        if (!isFrontFacing(point, cam)) {
          continue;
        }
        projectedVector.set(point.worldX, point.worldY, point.worldZ).applyMatrix4(camera.matrixWorldInverse);
        if (projectedVector.z >= -0.01) {
          continue;
        }
        projectedVector.applyMatrix4(camera.projectionMatrix);
        if (projectedVector.z < -1 || projectedVector.z > 1) {
          continue;
        }
        let x = (projectedVector.x + 1) * 0.5 * width;
        let y = (1 - projectedVector.y) * 0.5 * height;
        if (point.spreadX || point.spreadY) {
          x += point.spreadX * spacing;
          y += point.spreadY * spacing;
        }
        if (x < -radius || x > width + radius || y < -radius || y > height + radius) {
          continue;
        }
        const target = point.status === "valid" ? validScreenPoints : controversialScreenPoints;
        target.push(x, y);
      }
      pointsContext.fillStyle = CONTROVERSIAL_POINT_COLOR;
      fillDotPath(controversialScreenPoints, radius);
      pointsContext.fillStyle = VALID_POINT_COLOR;
      fillDotPath(validScreenPoints, radius);
    }
    if (state.hoveredPoint) {
      positionPointHighlight();
    }
  }

  function schedulePointsRedraw() {
    if (pointsFrame !== null) {
      return;
    }
    pointsFrame = window.requestAnimationFrame(() => {
      pointsFrame = null;
      redrawPointsLayer();
    });
  }

  function cancelHoverPick() {
    pendingHover = null;
    if (hoverFrame !== null) {
      window.cancelAnimationFrame(hoverFrame);
      hoverFrame = null;
    }
  }

  function scheduleHoverPick(clientX, clientY) {
    pendingHover = { x: clientX, y: clientY };
    if (hoverFrame !== null) {
      return;
    }
    hoverFrame = window.requestAnimationFrame(() => {
      hoverFrame = null;
      const target = pendingHover;
      pendingHover = null;
      if (!target) {
        return;
      }
      setHoveredPoint(pickPoint(target.x, target.y));
    });
  }

  function tooltipHtml(point) {
    const species = point.species;
    const status = statusClass(point.status);
    const author = authorLine(species);
    const modeLabel = point.mode_label || species.mode_label || point.mode || species.mode || "";
    return `
      <div class="tip-head">
        <div class="tip-name"><em>${escapeHtml(species.genus)} ${escapeHtml(species.species)}</em></div>
        <span class="badge badge--${status}">${escapeHtml(point.status)}</span>
      </div>
      ${author ? `<div class="tip-author">${escapeHtml(author)}</div>` : ""}
      <div class="tip-grid">
        ${modeLabel ? `<div><span>Group</span><strong>${escapeHtml(modeLabel)}</strong></div>` : ""}
        <div><span>Formation</span><strong>${escapeHtml(point.formation || "Not specified")}</strong></div>
        <div><span>Region</span><strong>${escapeHtml(regionLine(point))}</strong></div>
      </div>
      <div class="tip-hint">Click for occurrence details</div>
    `;
  }

  function positionTooltip() {
    if (!state.hoveredPoint) {
      return;
    }
    const gap = 16;
    const padding = 12;
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    let left = state.pointer.x + gap;
    let top = state.pointer.y + gap;
    if (left + width > window.innerWidth - padding) {
      left = state.pointer.x - width - gap;
    }
    if (top + height > window.innerHeight - padding) {
      top = state.pointer.y - height - gap;
    }
    left = Math.max(padding, Math.min(left, window.innerWidth - width - padding));
    top = Math.max(padding, Math.min(top, window.innerHeight - height - padding));
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function detailHtml(point) {
    const species = point.species;
    const status = statusClass(point.status);
    const author = authorLine(species);
    const speciesAge = ageLine(species);
    const occurrenceAge = ageLine(point);
    const specimen = species.type_specimen || "Not specified";
    const paleo = Number.isFinite(point.paleolat) && Number.isFinite(point.paleolng)
      ? formatLatLng(point.paleolat, point.paleolng)
      : "No data";
    const typeBadge = species.is_type
      ? '<span class="badge badge--muted">type species</span>'
      : "";
    const modeLabel = point.mode_label || species.mode_label || point.mode || species.mode || "";
    const modeBadge = modeLabel
      ? `<span class="badge badge--muted">${escapeHtml(modeLabel)}</span>`
      : "";
    const image = species.image_url
      ? `<div class="detail__image"><img src="${escapeHtml(species.image_url)}" alt="${escapeHtml(species.genus)} ${escapeHtml(species.species)}" decoding="async"></div>`
      : "";
    return `
      <div class="detail__top">
        <div>
          <div class="detail__kicker">
            <span class="detail__eyebrow">Occurrence</span>
            <span class="badge badge--${status}">${escapeHtml(point.status)}</span>
          </div>
          <h2 class="detail__title"><em>${escapeHtml(species.genus)} ${escapeHtml(species.species)}</em></h2>
          ${author ? `<div class="detail__author">${escapeHtml(author)}</div>` : ""}
        </div>
        <button id="detail-close" class="icon-button" type="button" aria-label="Close occurrence card" title="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <div class="detail__species-meta">
        ${modeBadge}
        ${speciesStatusBadge(species)}
        ${typeBadge}
      </div>
      ${image}
      <section class="detail__section">
        <div class="detail__section-title">Species</div>
        <div class="detail__grid">
          <div class="detail__field">
            <span>Clade</span>
            <strong>${escapeHtml(species.clade || "—")}</strong>
          </div>
          <div class="detail__field">
            <span>Stage</span>
            <strong>${escapeHtml(species.stage || "—")}</strong>
          </div>
          <div class="detail__field">
            <span>Species age</span>
            <strong>${escapeHtml(speciesAge)}</strong>
          </div>
          <div class="detail__field">
            <span>Type specimen</span>
            <strong>${escapeHtml(specimen)}</strong>
          </div>
        </div>
      </section>
      <section class="detail__section">
        <div class="detail__section-title">Occurrence</div>
        <div class="detail__grid">
          <div class="detail__field detail__field--full">
            <span>Formation</span>
            <strong>${escapeHtml(point.formation || "Not specified")}</strong>
          </div>
          <div class="detail__field">
            <span>Occurrence age</span>
            <strong>${escapeHtml(occurrenceAge)}</strong>
          </div>
          <div class="detail__field">
            <span>Country and region</span>
            <strong>${escapeHtml(regionLine(point))}</strong>
          </div>
          <div class="detail__field">
            <span>Modern coordinates</span>
            <strong>${escapeHtml(formatLatLng(point.lat, point.lng))}</strong>
          </div>
          <div class="detail__field">
            <span>Paleocoordinates</span>
            <strong>${escapeHtml(paleo)}</strong>
          </div>
        </div>
      </section>
      <button id="detail-species-filter" class="detail__action" type="button">Show all occurrences of this species</button>
    `;
  }

  function openDetail(point) {
    state.selectedPoint = point;
    detail.innerHTML = `
      <button class="sheet-grip sheet-grip--top" type="button" aria-label="Resize occurrence card" title="Drag up or down to resize"></button>
      <div class="detail__scroll">${detailHtml(point)}</div>
    `;
    detail.hidden = false;
    const scroll = detail.querySelector(".detail__scroll");
    if (scroll) {
      scroll.scrollTop = 0;
    }
    document.body.classList.add("has-detail");
    const image = detail.querySelector(".detail__image img");
    const clampDetailHeight = () => {
      if (state.selectedPoint !== point) {
        return;
      }
      if (detail.dataset.sheetExpanded === "true") {
        fitSheetToContent(detail);
      } else {
        clampSheetHeight(detail);
      }
      rememberSheetExpanded(detail);
    };
    clampDetailHeight();
    if (image && !image.complete) {
      image.addEventListener("load", clampDetailHeight, { once: true });
      image.addEventListener("error", clampDetailHeight, { once: true });
    }
    layoutTimeline();
    startSelectionRadar();
  }

  function closeDetail() {
    if (!state.selectedPoint && detail.hidden) {
      return;
    }
    state.selectedPoint = null;
    detail.hidden = true;
    detail.innerHTML = "";
    document.body.classList.remove("has-detail");
    layoutTimeline();
    stopSelectionRadar();
  }

  function setSidebarOpen(open) {
    if (!open) {
      closeAllPickerDropdowns();
    }
    document.body.classList.toggle("filters-open", open);
    sidebarOpenButton.setAttribute("aria-expanded", String(open));
    if (open) {
      clampSheetHeight(sidebar);
    }
    layoutTimeline();
  }

  function scheduleFilterApply() {
    if (filterTimer !== null) {
      window.clearTimeout(filterTimer);
    }
    filterTimer = window.setTimeout(() => {
      filterTimer = null;
      applyFilters();
    }, 70);
  }

  async function runFilterQueue() {
    try {
      while (filterQueued) {
        filterQueued = false;
        try {
          if (!library) {
            throw new Error("Occurrence library is not loaded.");
          }
          const result = library.queryFilteredOccurrences(buildFilterQuery().toString());
          applyFilterResult(result);
        } catch (error) {
          filterQueued = false;
          console.error(error);
          const details = error && error.message ? ` ${error.message}` : "";
          showError(`Failed to filter occurrence data.${details}`);
        }
      }
    } finally {
      filterInFlight = null;
    }
  }

  function applyFilters() {
    if (!globe) {
      return Promise.resolve();
    }
    if (filterTimer !== null) {
      window.clearTimeout(filterTimer);
      filterTimer = null;
    }
    filterQueued = true;
    if (!filterInFlight) {
      filterInFlight = Promise.resolve().then(runFilterQueue);
    }
    return filterInFlight;
  }

  function hasActiveFilters() {
    return state.validity !== "all"
      || state.species.size > 0
      || state.formations.size > 0
      || state.countries.size > 0
      || state.clades.size > 0;
  }

  function fitCameraToPoints(points) {
    if (!globe || !points.length) {
      return;
    }
    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;
    for (const point of points) {
      const lat = point.lat * Math.PI / 180;
      const lng = point.lng * Math.PI / 180;
      const cosLat = Math.cos(lat);
      sumX += cosLat * Math.sin(lng);
      sumY += Math.sin(lat);
      sumZ += cosLat * Math.cos(lng);
    }
    const length = Math.hypot(sumX, sumY, sumZ);
    if (length < 0.08) {
      const current = globe.pointOfView();
      globe.pointOfView({
        lat: current.lat,
        lng: current.lng,
        altitude: CAMERA_FOCUS_MAX_ALTITUDE
      }, CAMERA_FOCUS_DURATION);
      return;
    }
    const centerX = sumX / length;
    const centerY = sumY / length;
    const centerZ = sumZ / length;
    let maxAngle = 0;
    for (const point of points) {
      const lat = point.lat * Math.PI / 180;
      const lng = point.lng * Math.PI / 180;
      const cosLat = Math.cos(lat);
      const dot = Math.max(-1, Math.min(1,
        centerX * cosLat * Math.sin(lng)
        + centerY * Math.sin(lat)
        + centerZ * cosLat * Math.cos(lng)
      ));
      maxAngle = Math.max(maxAngle, Math.acos(dot));
    }
    const aspect = Math.max(0.35, container.clientWidth / Math.max(1, container.clientHeight));
    const verticalHalfFov = 25 * Math.PI / 180;
    const horizontalHalfFov = Math.atan(Math.tan(verticalHalfFov) * aspect);
    const halfFov = Math.max(
      8 * Math.PI / 180,
      Math.min(verticalHalfFov, horizontalHalfFov) * CAMERA_FOCUS_FOV_PADDING
    );
    let altitude = CAMERA_FOCUS_MAX_ALTITUDE;
    if (maxAngle < Math.PI / 2) {
      altitude = Math.cos(maxAngle) + Math.sin(maxAngle) / Math.tan(halfFov) - 1;
    }
    altitude = Math.min(
      CAMERA_FOCUS_MAX_ALTITUDE,
      Math.max(CAMERA_FOCUS_MIN_ALTITUDE, altitude)
    );
    globe.pointOfView({
      lat: Math.asin(centerY) * 180 / Math.PI,
      lng: Math.atan2(centerX, centerZ) * 180 / Math.PI,
      altitude
    }, CAMERA_FOCUS_DURATION);
  }

  function hasFilterSelection() {
    return state.species.size > 0
      || state.formations.size > 0
      || state.clades.size > 0
      || state.countries.size > 0;
  }

  function buildFilterQuery() {
    const params = new URLSearchParams();
    params.set("status", state.validity);
    params.set("order", state.filterOrder.join(","));
    chainModes.forEach((mode) => {
      for (const value of filterDimensions[mode].set) {
        params.append(mode, value);
      }
    });
    for (const value of state.species) {
      params.append("species", value);
    }
    if (state.timelineEnabled && state.timeline) {
      if (state.timelineFollowFilters) {
        params.set("follow", "1");
      } else if (state.timelineMode === "range") {
        const older = Math.max(state.timelineRangeOlder, state.timelineRangeYounger);
        const younger = Math.min(state.timelineRangeOlder, state.timelineRangeYounger);
        params.set("age_min", younger.toFixed(3));
        params.set("age_max", older.toFixed(3));
      } else {
        params.set("age", state.timelineMa.toFixed(2));
      }
    }
    return params;
  }

  function applyFilterResult(result) {
    if (
      state.timeline
      && state.timelineEnabled
      && state.timelineFollowFilters
      && result
      && result.time_range
    ) {
      applyFollowedTimeRange(result.time_range);
    }
    if (result && result.status_counts) {
      renderStatusCounts(result.status_counts);
    }
    const rawOptions = result && result.options && typeof result.options === "object"
      ? result.options
      : {};
    pickerOptions.formation = decorateDimensionOptions("formation", rawOptions.formation);
    pickerOptions.clade = decorateDimensionOptions("clade", rawOptions.clade);
    pickerOptions.country = decorateDimensionOptions("country", rawOptions.country);
    pickerOptions.species = buildSpeciesOptions(rawOptions.species);

    chainModes.forEach((mode) => {
      const allowed = new Set(pickerOptions[mode].map((option) => option.value));
      const selected = filterDimensions[mode].set;
      for (const value of Array.from(selected)) {
        if (!allowed.has(value)) {
          selected.delete(value);
        }
      }
    });
    const allowedSpecies = new Set(pickerOptions.species.map((option) => option.value));
    for (const value of Array.from(state.species)) {
      if (!allowedSpecies.has(value)) {
        state.species.delete(value);
      }
    }
    syncAllFilters();

    const visibleIds = new Set(
      (result && Array.isArray(result.visible_ids) ? result.visible_ids : [])
        .map((value) => Number(value))
    );
    const visible = state.points.filter((point) => visibleIds.has(point.id));
    const shouldFocus = pendingCameraFocus && hasFilterSelection();
    pendingCameraFocus = false;
    state.visibleIds = visibleIds;
    state.visiblePoints = visible;
    schedulePointsRedraw();
    const visibleCount = result && Number.isFinite(Number(result.visible_count))
      ? Number(result.visible_count)
      : visible.length;
    const visibleSpecies = result && Number.isFinite(Number(result.species_count))
      ? Number(result.species_count)
      : new Set(visible.map((point) => point.species_key || point.asset_id)).size;
    resultCount.textContent = formatInt(visibleCount);
    speciesCount.textContent = formatInt(visibleSpecies);
    toggleCount.textContent = formatInt(visibleCount);
    resetButton.disabled = !hasActiveFilters();
    showResultsButton.disabled = visible.length === 0;
    emptyState.hidden = visible.length > 0;
    clampSheetHeight(sidebar);
    if (state.selectedPoint && !state.visibleIds.has(state.selectedPoint.id)) {
      closeDetail();
    }
    if (state.hoveredPoint && !state.visibleIds.has(state.hoveredPoint.id)) {
      setHoveredPoint(null);
    }
    if (shouldFocus && visible.length) {
      fitCameraToPoints(visible);
    }
    schedulePersistSettings();
  }

  function resetFilterState(options = {}) {
    const resetTimeline = options.resetTimeline === true;
    if (filterTimer !== null) {
      window.clearTimeout(filterTimer);
      filterTimer = null;
    }
    pendingCameraFocus = false;
    state.species.clear();
    state.validity = "all";
    state.formations.clear();
    state.countries.clear();
    state.clades.clear();
    if (resetTimeline && state.timeline) {
      cancelTimelineAnimation();
      state.timelineEnabled = false;
      state.timelineFollowFilters = false;
      state.timelineMode = "point";
      state.timelineMa = TIMELINE_DEFAULT_MA;
      const rangeDefaults = timelineRangeDefaults(state.timeline, state.timelineMa);
      state.timelineRangeOlder = rangeDefaults.older;
      state.timelineRangeYounger = rangeDefaults.younger;
      setTimelineModeUi("point");
      setTimelineActiveHandle("older");
      resetTimelineViewToDefaultEra();
      renderTimelineScale();
      updateTimelineUi(true);
    }

    pickerModes().forEach((mode) => {
      const ui = pickerModeUi(mode);
      ui.query = "";
      ui.input.value = "";
      ui.clear.hidden = true;
    });
    closeAllPickerDropdowns();
    syncAllFilters();
    syncStatusButtons();
  }

  function resetAllFilters() {
    resetFilterState();
    applyFilters();
  }

  function filterToSelectedSpecies() {
    if (!state.selectedPoint) {
      return;
    }
    const speciesKey = state.selectedPoint.species_key || state.selectedPoint.asset_id;
    resetFilterState({ resetTimeline: true });
    state.species.add(speciesKey);
    pendingCameraFocus = true;
    syncPickerUi("species", true);
    closeAllPickerDropdowns();
    applyFilters();
  }

  if (typeof Globe !== "function") {
    showError("Failed to load Globe.gl. Check your internet connection and refresh the page.");
    return;
  }

  const query = new URLSearchParams(window.location.search);

  function numberParam(name, fallback, min, max) {
    const raw = query.get(name);
    if (raw === null || raw === "") {
      return fallback;
    }
    const value = Number(raw);
    if (!Number.isFinite(value)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, value));
  }

  const initialPov = {
    lat: numberParam("lat", 18, -90, 90),
    lng: numberParam("lng", 12, -540, 540),
    altitude: numberParam("altitude", 1.85, 0.001, 4.2)
  };

  try {
    globe = Globe()(container)
      .backgroundColor("#040812")
      .backgroundImageUrl("https://unpkg.com/three-globe@2.45.7/example/img/night-sky.png")
      .atmosphereColor("#58a6ff")
      .atmosphereAltitude(0.2)
      .globeImageUrl(null)
      .showGraticules(false)
      .globeCurvatureResolution(1)
      .globeTileEngineMaxLevel(18)
      .globeTileEngineUrl(MODERN_TILE_URL)
      .enablePointerInteraction(false)
      .width(Math.max(1, container.clientWidth || window.innerWidth))
      .height(Math.max(1, container.clientHeight || window.innerHeight));
  } catch (error) {
    console.error(error);
    showError("Failed to initialize WebGL. Check WebGL support and hardware acceleration in your browser.");
    return;
  }

  projectedVector = globe.camera().position.clone();

  const globeMaterial = globe.globeMaterial();
  if (globeMaterial && globeMaterial.color) {
    globeMaterial.color.set("#0c3f61");
    if (globeMaterial.specular) {
      globeMaterial.specular.set("#2673a8");
    }
    if ("shininess" in globeMaterial) {
      globeMaterial.shininess = 16;
    }
    if (globeMaterial.emissive) {
      globeMaterial.emissive.set("#03111f");
    }
    globeMaterial.needsUpdate = true;
  }

  loaderTimer = window.setTimeout(hideLoader, 8000);
  if (typeof globe.onGlobeReady === "function") {
    globe.onGlobeReady(() => {
      globeReady = true;
      schedulePointsRedraw();
      maybeHideLoader();
    });
  } else {
    globeReady = true;
  }

  controls = globe.controls();
  controls.autoRotate = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.9;
  controls.minDistance = MIN_DISTANCE;
  controls.maxDistance = MAX_DISTANCE;
  controls.minPolarAngle = 0.06;
  controls.maxPolarAngle = Math.PI - 0.06;

  globe.pointOfView(initialPov, 0);

  controls.addEventListener("start", () => {
    cancelHoverPick();
    setHoveredPoint(null);
  });
  controls.addEventListener("change", schedulePointsRedraw);

  container.addEventListener("pointerdown", (event) => {
    pointerDown = event.button === 0 ? { x: event.clientX, y: event.clientY } : null;
  });

  container.addEventListener("click", (event) => {
    const down = pointerDown;
    pointerDown = null;
    if (!down || event.button !== 0) {
      return;
    }
    const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5;
    if (moved) {
      return;
    }
    const point = pickPoint(event.clientX, event.clientY);
    if (point) {
      openDetail(point);
    } else {
      closeDetail();
    }
  });

  window.addEventListener("pointermove", (event) => {
    state.pointer.x = event.clientX;
    state.pointer.y = event.clientY;
    const onGlobe = event.target instanceof Element && Boolean(event.target.closest("#globe"));
    if (!onGlobe || event.buttons !== 0) {
      cancelHoverPick();
      setHoveredPoint(null);
      return;
    }
    scheduleHoverPick(event.clientX, event.clientY);
  });

  window.addEventListener("blur", () => {
    cancelHoverPick();
    setHoveredPoint(null);
  });

  sidebarOpenButton.addEventListener("click", () => setSidebarOpen(true));
  sidebarCloseButton.addEventListener("click", () => setSidebarOpen(false));

  document.addEventListener("pointerdown", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const handle = target ? target.closest(".sheet-grip") : null;
    if (!handle) {
      return;
    }
    const panel = handle.closest(".sidebar, .detail");
    if (!panel) {
      return;
    }
    startSheetResize(event, panel);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
      return;
    }
    const target = event.target instanceof Element ? event.target : null;
    const handle = target ? target.closest(".sheet-grip") : null;
    if (!handle) {
      return;
    }
    const panel = handle.closest(".sidebar, .detail");
    if (!panel) {
      return;
    }
    event.preventDefault();
    const growKey = panel === sidebar ? "ArrowDown" : "ArrowUp";
    resizeSheetByKey(panel, event.key === growKey);
  });

  chainModes.forEach((mode) => {
    const ui = chainUi[mode];
    const selected = filterDimensions[mode].set;
    ui.input.addEventListener("focus", () => openPickerDropdown(mode));
    ui.input.addEventListener("click", () => openPickerDropdown(mode));
    ui.input.addEventListener("input", () => {
      ui.query = ui.input.value;
      ui.clear.hidden = ui.input.value.length === 0;
      applyChainSearch(mode);
      if (ui.dropdown.hidden) {
        openPickerDropdown(mode);
      } else {
        positionPickerDropdown(ui);
      }
    });
    ui.clear.addEventListener("click", () => {
      ui.query = "";
      ui.input.value = "";
      ui.clear.hidden = true;
      applyChainSearch(mode);
      openPickerDropdown(mode);
      ui.input.focus();
    });
    ui.list.addEventListener("change", (event) => {
      const checkbox = event.target instanceof Element
        ? event.target.closest('input[type="checkbox"]')
        : null;
      if (!checkbox) {
        return;
      }
      if (checkbox.checked) {
        selected.add(checkbox.value);
      } else {
        selected.delete(checkbox.value);
      }
      renderSelectedChips(mode, checkbox.checked);
      clampSheetHeight(sidebar);
      if (!ui.dropdown.hidden) {
        positionPickerDropdown(ui);
      }
      pendingCameraFocus = hasFilterSelection();
      scheduleFilterApply();
    });
    ui.selected.addEventListener("click", (event) => {
      const chip = event.target instanceof Element
        ? event.target.closest(".selected-chip")
        : null;
      if (!chip || chip.dataset.mode !== mode) {
        return;
      }
      selected.delete(chip.dataset.value);
      renderSelectedChips(mode);
      clampSheetHeight(sidebar);
      if (!ui.dropdown.hidden) {
        positionPickerDropdown(ui);
      }
      pendingCameraFocus = hasFilterSelection();
      scheduleFilterApply();
    });
    ui.toggle.addEventListener("click", () => {
      const expanded = ui.toggle.getAttribute("aria-expanded") === "true";
      setChainFilterExpanded(mode, !expanded);
      clampSheetHeight(sidebar);
      schedulePersistSettings();
    });
    ui.handle.addEventListener("dragstart", (event) => {
      draggedFilterMode = mode;
      ui.section.classList.add("is-dragging");
      closeAllPickerDropdowns();
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", mode);
      }
    });
    ui.handle.addEventListener("dragend", () => {
      finishFilterDrag();
    });
  });

  chainContainer.addEventListener("dragover", (event) => {
    if (!draggedFilterMode) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
    const dragged = chainUi[draggedFilterMode].section;
    const siblings = Array.from(chainContainer.children).filter((child) => child !== dragged);
    let insertBefore = null;
    for (const sibling of siblings) {
      const rect = sibling.getBoundingClientRect();
      if (event.clientY < rect.top + rect.height / 2) {
        insertBefore = sibling;
        break;
      }
    }
    if (insertBefore) {
      if (dragged.nextElementSibling !== insertBefore) {
        chainContainer.insertBefore(dragged, insertBefore);
      }
    } else if (chainContainer.lastElementChild !== dragged) {
      chainContainer.append(dragged);
    }
  });
  chainContainer.addEventListener("drop", (event) => {
    if (draggedFilterMode) {
      event.preventDefault();
    }
  });

  Object.keys(pickerUi).forEach((mode) => {
    const ui = pickerUi[mode];
    const selected = selectedPickerSet(mode);
    ui.input.addEventListener("focus", () => openPickerDropdown(mode));
    ui.input.addEventListener("click", () => openPickerDropdown(mode));
    ui.input.addEventListener("input", () => {
      ui.query = ui.input.value;
      ui.clear.hidden = ui.input.value.length === 0;
      renderPickerOptions(mode);
      openPickerDropdown(mode);
    });
    ui.clear.addEventListener("click", () => {
      ui.query = "";
      ui.input.value = "";
      ui.clear.hidden = true;
      renderPickerOptions(mode);
      ui.input.focus();
    });
    ui.options.addEventListener("change", (event) => {
      const checkbox = event.target instanceof Element
        ? event.target.closest('input[type="checkbox"]')
        : null;
      if (!checkbox) {
        return;
      }
      if (checkbox.checked) {
        selected.add(checkbox.value);
      } else {
        selected.delete(checkbox.value);
      }
      renderSelectedChips(mode, checkbox.checked);
      clampSheetHeight(sidebar);
      if (!ui.dropdown.hidden) {
        positionPickerDropdown(ui);
      }
      pendingCameraFocus = hasFilterSelection();
      scheduleFilterApply();
    });
    ui.selected.addEventListener("click", (event) => {
      const chip = event.target instanceof Element
        ? event.target.closest(".selected-chip")
        : null;
      if (!chip || !(chip.dataset.mode in pickerUi)) {
        return;
      }
      const chipMode = chip.dataset.mode;
      selectedPickerSet(chipMode).delete(chip.dataset.value);
      syncPickerUi(chipMode);
      clampSheetHeight(sidebar);
      pendingCameraFocus = hasFilterSelection();
      scheduleFilterApply();
    });
  });
  document.addEventListener("pointerdown", (event) => {
    if (!(event.target instanceof Element) || !event.target.closest(".search-picker, .chain-filter__field")) {
      closeAllPickerDropdowns();
    }
  });

  statusButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.validity = button.dataset.status || "all";
      syncStatusButtons();
      scheduleFilterApply();
    });
  });

  resetButton.addEventListener("click", resetAllFilters);
  showResultsButton.addEventListener("click", () => {
    if (state.visiblePoints.length) {
      fitCameraToPoints(state.visiblePoints);
    }
  });

  timelineEnabledInput.addEventListener("change", () => {
    cancelTimelineAnimation();
    state.timelineEnabled = timelineEnabledInput.checked;
    updateTimelineUi();
    pendingCameraFocus = false;
    applyFilters();
  });

  if (timelineFollowInput) {
    timelineFollowInput.addEventListener("change", () => {
      cancelTimelineAnimation(!timelineFollowInput.checked);
      state.timelineFollowFilters = timelineFollowInput.checked;
      syncTimelineFollowUi();
      pendingCameraFocus = false;
      applyFilters();
    });
  }

  timelineRange.addEventListener("input", () => {
    if (!state.timeline) {
      return;
    }
    cancelTimelineAnimation();
    disableTimelineFollowForManualChange();
    state.timelineMa = timelineRangeToMa(timelineRange.value);
    updateTimelineUi();
    if (state.timelineEnabled) {
      applyFilters();
    }
  });

  timelineModeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setTimelineMode(button.dataset.timelineMode);
    });
  });

  timelineRangeOlder.addEventListener("pointerdown", () => setTimelineActiveHandle("older"));
  timelineRangeYounger.addEventListener("pointerdown", () => setTimelineActiveHandle("younger"));
  timelineRangeOlder.addEventListener("focus", () => setTimelineActiveHandle("older"));
  timelineRangeYounger.addEventListener("focus", () => setTimelineActiveHandle("younger"));
  timelineRangeOlder.addEventListener("input", () => updateTimelineRangeFromInputs("older"));
  timelineRangeYounger.addEventListener("input", () => updateTimelineRangeFromInputs("younger"));

  timelineScale.addEventListener("mousedown", (event) => {
    if (event.button === 1) {
      event.preventDefault();
    }
  });

  timelineScale.addEventListener("auxclick", (event) => {
    if (event.button === 1) {
      event.preventDefault();
    }
  });

  timelineScale.addEventListener("pointerdown", (event) => {
    if (event.button === 0 && state.timeline && state.timelineMode === "range") {
      const target = event.target instanceof Element ? event.target : null;
      if (!target || !target.closest(".timeline__range--dual")) {
        const rect = timelineRangeOlder.getBoundingClientRect();
        if (rect.width > 0) {
          const value = timelineRangeValueFromClientX(event.clientX, rect);
          const olderValue = Number(timelineRangeOlder.value);
          const youngerValue = Number(timelineRangeYounger.value);
          if (Math.abs(value - olderValue) <= Math.abs(value - youngerValue)) {
            timelineRangeOlder.value = String(Math.min(value, youngerValue));
            setTimelineActiveHandle("older");
            timelineRangeOlder.focus({ preventScroll: true });
            updateTimelineRangeFromInputs("older");
          } else {
            timelineRangeYounger.value = String(Math.max(value, olderValue));
            setTimelineActiveHandle("younger");
            timelineRangeYounger.focus({ preventScroll: true });
            updateTimelineRangeFromInputs("younger");
          }
        }
      }
    }
    if (event.button !== 1 || !state.timeline) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    finishTimelinePanDrag();
    const view = timelineView();
    const rect = timelineScale.getBoundingClientRect();
    if (!view || view.zoom <= 1.001 || !(rect.width > 0)) {
      return;
    }
    timelinePanDrag = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      width: rect.width
    };
    timelineScale.classList.add("is-panning");
    document.body.classList.add("is-timeline-panning");
    if (typeof timelineScale.setPointerCapture === "function") {
      try {
        timelineScale.setPointerCapture(event.pointerId);
      } catch {}
    }
  });

  timelineScale.addEventListener("lostpointercapture", (event) => {
    finishTimelinePanDrag(event.pointerId);
  });

  window.addEventListener("pointermove", (event) => {
    if (!timelinePanDrag || event.pointerId !== timelinePanDrag.pointerId) {
      return;
    }
    event.preventDefault();
    const deltaX = event.clientX - timelinePanDrag.lastX;
    if (!deltaX) {
      return;
    }
    timelinePanDrag.lastX = event.clientX;
    panTimelineByPixels(deltaX, timelinePanDrag.width);
  }, { passive: false });

  window.addEventListener("pointerup", (event) => {
    if (!timelinePanDrag || event.pointerId !== timelinePanDrag.pointerId) {
      return;
    }
    event.preventDefault();
    finishTimelinePanDrag(event.pointerId);
  });

  window.addEventListener("pointercancel", (event) => {
    finishTimelinePanDrag(event.pointerId);
  });

  window.addEventListener("blur", () => {
    finishTimelinePanDrag();
  });

  timelinePanel.addEventListener("wheel", (event) => {
    if (!state.timeline) {
      return;
    }
    const view = timelineView();
    if (!view) {
      return;
    }
    const delta = normalizeWheelDelta(event);
    if (event.altKey) {
      const zoomDelta = Math.abs(delta.y) >= Math.abs(delta.x) ? delta.y : delta.x;
      if (!zoomDelta) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      timelineZoomAt(event.clientX, Math.exp(-zoomDelta * TIMELINE_ZOOM_SPEED));
      return;
    }
    if (view.zoom <= 1.001) {
      return;
    }
    const panDelta = Math.abs(delta.x) > Math.abs(delta.y) ? delta.x : delta.y;
    if (!panDelta) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    panTimeline(panDelta);
  }, { passive: false });

  window.addEventListener("resize", () => {
    if (detail.dataset.sheetExpanded === "true") {
      fitSheetToContent(detail);
    }
    clampSheetHeight(sidebar);
    clampSheetHeight(detail);
    rememberSheetExpanded(detail);
    layoutTimeline();
  });

  if ("ResizeObserver" in window) {
    const timelineLayoutObserver = new ResizeObserver(() => layoutTimeline());
    if (detail) {
      timelineLayoutObserver.observe(detail);
    }
    if (sidebar) {
      timelineLayoutObserver.observe(sidebar);
    }
  }

  detail.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) {
      return;
    }
    if (target.closest("#detail-close")) {
      closeDetail();
      return;
    }
    if (target.closest("#detail-species-filter")) {
      filterToSelectedSpecies();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }
    const openPickerMode = pickerModes()
      .find((mode) => !pickerModeUi(mode).dropdown.hidden);
    if (openPickerMode) {
      closePickerDropdown(openPickerMode);
      pickerModeUi(openPickerMode).input.blur();
      return;
    }
    if (state.selectedPoint) {
      closeDetail();
      return;
    }
    if (document.body.classList.contains("filters-open") && !window.matchMedia("(min-width: 980px)").matches) {
      setSidebarOpen(false);
    }
  });

  function restorePersistedSettings() {
    const saved = readStoredSettings();
    if (!saved) {
      return;
    }
    const filters = saved.filters && typeof saved.filters === "object" ? saved.filters : null;
    if (filters) {
      if (filters.validity === "all" || filters.validity === "valid" || filters.validity === "controversial") {
        state.validity = filters.validity;
      }
      state.species.clear();
      normalizedStoredList(filters.species).forEach((value) => state.species.add(value));
      state.formations.clear();
      normalizedStoredList(filters.formations).forEach((value) => state.formations.add(value));
      state.clades.clear();
      normalizedStoredList(filters.clades).forEach((value) => state.clades.add(value));
      state.countries.clear();
      normalizedStoredList(filters.countries).forEach((value) => state.countries.add(value));
      const order = normalizedStoredList(filters.order);
      if (
        order.length === chainModes.length
        && new Set(order).size === chainModes.length
        && chainModes.every((mode) => order.includes(mode))
      ) {
        state.filterOrder = order;
        order.forEach((mode) => chainContainer.append(chainUi[mode].section));
      }
      const collapsed = filters.collapsed && typeof filters.collapsed === "object"
        ? filters.collapsed
        : {};
      chainModes.forEach((mode) => {
        if (typeof collapsed[mode] === "boolean") {
          setChainFilterExpanded(mode, !collapsed[mode]);
        }
      });
    }
    syncStatusButtons();
    const timeline = saved.timeline && typeof saved.timeline === "object" ? saved.timeline : null;
    if (timeline) {
      restoredTimelineSettings = {
        enabled: typeof timeline.enabled === "boolean" ? timeline.enabled : null,
        followFilters: typeof timeline.followFilters === "boolean" ? timeline.followFilters : null,
        mode: timeline.mode === "point" || timeline.mode === "range" ? timeline.mode : null,
        ma: storedNumber(timeline.ma),
        rangeOlder: storedNumber(timeline.rangeOlder),
        rangeYounger: storedNumber(timeline.rangeYounger),
        viewOldest: storedNumber(timeline.viewOldest),
        viewYoungest: storedNumber(timeline.viewYoungest)
      };
    }
  }

  window.addEventListener("pagehide", persistSettings);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      persistSettings();
    }
  });

  function resizeGlobe() {
    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    globe.width(width).height(height);
    schedulePointsRedraw();
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(resizeGlobe).observe(container);
  } else {
    window.addEventListener("resize", resizeGlobe);
  }

  async function loadLibrary() {
    if (!window.PFLLibrary || typeof window.PFLLibrary.openLibrary !== "function") {
      throw new Error("Occurrence library failed to load.");
    }
    if (typeof window.initSqlJs !== "function") {
      throw new Error("SQLite engine failed to load.");
    }
    const wasmUrl = new URL("vendor/sql-wasm.wasm", document.baseURI).href;
    const sqlPromise = window.initSqlJs({ locateFile: () => wasmUrl });
    const responsePromise = fetch(window.PFLLibrary.DEFAULT_DATABASE_URL, { cache: "no-store" });
    const [SQL, response] = await Promise.all([sqlPromise, responsePromise]);
    if (!response.ok) {
      throw new Error(`Database download failed with HTTP ${response.status}.`);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    return window.PFLLibrary.openLibrary(SQL, bytes);
  }

  async function initData() {
    try {
      library = await loadLibrary();
      const payload = library.payload;
      const speciesMap = payload.species && typeof payload.species === "object" ? payload.species : {};
      speciesCatalog.clear();
      for (const [assetId, species] of Object.entries(speciesMap)) {
        if (species) {
          speciesCatalog.set(assetId, species);
        }
      }
      const points = [];
      for (const occurrence of payload.occurrences || []) {
        const species = speciesMap[occurrence.species_key] || speciesMap[occurrence.asset_id];
        if (!species) {
          continue;
        }
        const lat = Number(occurrence.lat);
        const lng = Number(occurrence.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          continue;
        }
        const phi = (90 - lat) * Math.PI / 180;
        const theta = (90 - lng) * Math.PI / 180;
        const sinPhi = Math.sin(phi);
        points.push({
          ...occurrence,
          lat,
          lng,
          worldX: GLOBE_RADIUS * sinPhi * Math.cos(theta),
          worldY: GLOBE_RADIUS * Math.cos(phi),
          worldZ: GLOBE_RADIUS * sinPhi * Math.sin(theta),
          species
        });
      }
      if (!points.length) {
        throw new Error("No occurrences with coordinates found in the database.");
      }
      assignSpreadSlots(points);

      state.points = points;
      setupTimeline(payload.timeline);

      const validCount = points.filter((point) => point.status === "valid").length;
      const controversialCount = points.length - validCount;
      renderStatusCounts({
        all: points.length,
        valid: validCount,
        controversial: controversialCount
      });

      await applyFilters();
      dataLoaded = true;
      maybeHideLoader();
    } catch (error) {
      console.error(error);
      const details = error && error.message ? ` ${error.message}` : "";
      showError(`Failed to load occurrence data.${details}`);
    }
  }

  restorePersistedSettings();
  setSidebarOpen(window.matchMedia("(min-width: 980px)").matches);
  initData();
})();
