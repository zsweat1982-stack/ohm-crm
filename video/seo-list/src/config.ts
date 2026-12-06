// ─────────────────────────────────────────────────────────────
// ALL TIMINGS LIVE HERE. Everything is in FRAMES at 30fps
// (30 frames = 1 second). Retime to your music by editing this file.
// ─────────────────────────────────────────────────────────────
export const BRAND = {
  navy: "#1B2A4A",
  white: "#FFFFFF",
  red: "#B03A3A",
  grey: "#C9CED8",
  font: "Montserrat",
};

export const CONFIG = {
  FPS: 30,
  WIDTH: 1080,
  HEIGHT: 1920,

  // ── Section lengths ───────────────────────────────
  HOOK_FRAMES: 90, // 3.0s
  ITEM_FRAMES: 36, // 1.2s per list card (default for all 26)
  RECAP_FRAMES: 90, // 3.0s
  CTA_FRAMES: 90, // 3.0s

  // Optional: per-card lengths to land cuts on beats.
  // Provide exactly 26 numbers, or leave null to use ITEM_FRAMES for all.
  // e.g. ITEM_DURATIONS: [30, 30, 45, 30, ...]
  ITEM_DURATIONS: null as number[] | null,

  // ── Hook ──────────────────────────────────────────
  HOOK_WORD_START: 3, // frame the first word pops
  HOOK_WORD_STAGGER: 5, // frames between words
  HOOK_LINE_GAP_EXTRA: 4, // extra frames of pause between the two sentences

  // ── List cards ────────────────────────────────────
  SNAP_FRAMES: 6, // scale 0.9→1 + fade duration

  // ── Recap ─────────────────────────────────────────
  RECAP_HEADER_FRAMES: 8, // header fade-in
  RECAP_START: 6, // frame the first row appears
  RECAP_STAGGER: 2, // frames between rows
  RECAP_FADE: 8, // each row's fade duration

  // ── CTA ───────────────────────────────────────────
  CTA_STAGGER: 8, // frames between logo → text → button

  // ── Social safe zones (px) ────────────────────────
  SAFE_TOP: 250,
  SAFE_BOTTOM: 350,
};

export const ITEMS = [
  "Search Intent",
  "Keyword Research",
  "Search Volume vs Real Demand",
  "Topical Authority",
  "Topic Clusters",
  "Pillar Pages",
  "Information Gain",
  "E-E-A-T",
  "Helpful Content",
  "Title Tags",
  "Meta Descriptions",
  "Header Hierarchy",
  "Internal Linking",
  "Anchor Text",
  "Orphan Pages",
  "Crawl Budget",
  "Crawlability",
  "Indexability",
  "robots.txt",
  "XML Sitemaps",
  "Canonical Tags",
  "Duplicate Content",
  "Keyword Cannibalisation",
  "301 vs 302 Redirects",
  "Redirect Chains",
  "Soft 404s",
];

export const itemDurations = (): number[] => {
  const d = CONFIG.ITEM_DURATIONS;
  if (d && d.length === ITEMS.length) return d;
  return ITEMS.map(() => CONFIG.ITEM_FRAMES);
};

export const TOTAL_ITEM_FRAMES = () => itemDurations().reduce((a, b) => a + b, 0);

export const TOTAL_FRAMES = () =>
  CONFIG.HOOK_FRAMES + TOTAL_ITEM_FRAMES() + CONFIG.RECAP_FRAMES + CONFIG.CTA_FRAMES;
