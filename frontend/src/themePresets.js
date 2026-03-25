const THEME_PRESETS_KEY = "erp_theme_presets";
const ACTIVE_PRESET_KEY = "erp_active_theme_preset";

const BUILTIN_PRESETS = [
  {
    name: "Ocean Light",
    mode: "light",
    values: {
      bg: "#f5f9ff",
      panelBg: "#ffffff",
      text: "#0f172a",
      mutedText: "#64748b",
      border: "#dbeafe",
      softBg: "#eff6ff",
      primary: "#2563eb",
      secondary: "#0ea5e9",
      success: "#16a34a",
      danger: "#dc2626",
      warning: "#d97706",
    },
  },
  {
    name: "Midnight Blue",
    mode: "dark",
    values: {
      bg: "#020617",
      panelBg: "#0f172a",
      text: "#e2e8f0",
      mutedText: "#94a3b8",
      border: "#1e293b",
      softBg: "#111827",
      primary: "#3b82f6",
      secondary: "#38bdf8",
      success: "#22c55e",
      danger: "#f87171",
      warning: "#f59e0b",
    },
  },
  {
    name: "Emerald ERP",
    mode: "light",
    values: {
      bg: "#f7fcfa",
      panelBg: "#ffffff",
      text: "#06281f",
      mutedText: "#4b5563",
      border: "#d1fae5",
      softBg: "#ecfdf5",
      primary: "#059669",
      secondary: "#10b981",
      success: "#16a34a",
      danger: "#dc2626",
      warning: "#d97706",
    },
  },
  {
    name: "Graphite Dark",
    mode: "dark",
    values: {
      bg: "#0a0a0a",
      panelBg: "#171717",
      text: "#fafafa",
      mutedText: "#a3a3a3",
      border: "#262626",
      softBg: "#1f1f1f",
      primary: "#a855f7",
      secondary: "#52525b",
      success: "#22c55e",
      danger: "#fb7185",
      warning: "#f59e0b",
    },
  },
];

export function getBuiltInPresets() {
  return BUILTIN_PRESETS;
}

export function getCustomPresets() {
  try {
    const raw = localStorage.getItem(THEME_PRESETS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomPreset(preset) {
  const current = getCustomPresets();
  const next = [...current, preset];
  localStorage.setItem(THEME_PRESETS_KEY, JSON.stringify(next));
  return next;
}

export function deleteCustomPreset(name) {
  const current = getCustomPresets();
  const next = current.filter((p) => p.name !== name);
  localStorage.setItem(THEME_PRESETS_KEY, JSON.stringify(next));
  return next;
}

export function getAllPresets() {
  return [...getBuiltInPresets(), ...getCustomPresets()];
}

export function setActivePreset(name) {
  localStorage.setItem(ACTIVE_PRESET_KEY, name);
}

export function getActivePreset() {
  return localStorage.getItem(ACTIVE_PRESET_KEY) || "";
}
