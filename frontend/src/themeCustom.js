const THEME_CUSTOM_KEY = "erp_theme_custom";

const GRADIENT_DEFAULTS = {
  light: { enabled: false, color1: "#2563eb", color2: "#0ea5e9" },
  dark: { enabled: false, color1: "#3b82f6", color2: "#38bdf8" },
};

const LIGHT_DEFAULTS = {
  bg: "#f5f7fb",
  panelBg: "#ffffff",
  text: "#111827",
  mutedText: "#6b7280",
  border: "#e5e7eb",
  softBg: "#fafafa",
  primary: "#2563eb",
  secondary: "#64748b",
  success: "#16a34a",
  danger: "#dc2626",
  warning: "#d97706",
};

const DARK_DEFAULTS = {
  bg: "#0b1220",
  panelBg: "#111827",
  text: "#f3f4f6",
  mutedText: "#9ca3af",
  border: "#374151",
  softBg: "#1f2937",
  primary: "#60a5fa",
  secondary: "#94a3b8",
  success: "#22c55e",
  danger: "#f87171",
  warning: "#f59e0b",
};

function isHexColor(value) {
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(value || "").trim());
}


function buildGradientFallback(raw, mode) {
  const defaults = GRADIENT_DEFAULTS[mode];
  return { ...defaults, ...(raw || {}) };
}

function buildFallback(raw, mode) {
  const defaults = mode === "dark" ? DARK_DEFAULTS : LIGHT_DEFAULTS;
  return { ...defaults, ...(raw || {}) };
}

export function getThemeCustom() {
  try {
    const raw = localStorage.getItem(THEME_CUSTOM_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      light: buildFallback(parsed.light, "light"),
      dark: buildFallback(parsed.dark, "dark"),
      gradients: {
        light: buildGradientFallback(parsed.gradients?.light, "light"),
        dark: buildGradientFallback(parsed.gradients?.dark, "dark"),
      },
    };
  } catch {
    return {
      light: { ...LIGHT_DEFAULTS },
      dark: { ...DARK_DEFAULTS },
      gradients: {
        light: { ...GRADIENT_DEFAULTS.light },
        dark: { ...GRADIENT_DEFAULTS.dark },
      },
    };
  }
}

export function applyThemeCustomForMode(mode, values) {
  const defaults = mode === "dark" ? DARK_DEFAULTS : LIGHT_DEFAULTS;
  const clean = { ...defaults, ...values };
  const root = document.documentElement;
  root.style.setProperty("--bg", clean.bg);
  root.style.setProperty("--panel-bg", clean.panelBg);
  root.style.setProperty("--text", clean.text);
  root.style.setProperty("--muted-text", clean.mutedText);
  root.style.setProperty("--border", clean.border);
  root.style.setProperty("--soft-bg", clean.softBg);
  root.style.setProperty("--primary", clean.primary);
  root.style.setProperty("--secondary", clean.secondary);
  root.style.setProperty("--success", clean.success);
  root.style.setProperty("--danger", clean.danger);
  root.style.setProperty("--warning", clean.warning);
}

export function saveThemeCustom(mode, values) {
  const current = getThemeCustom();
  const defaults = mode === "dark" ? DARK_DEFAULTS : LIGHT_DEFAULTS;
  const clean = {};
  Object.entries({ ...defaults, ...values }).forEach(([k, v]) => {
    clean[k] = isHexColor(v) ? v : defaults[k];
  });
  const next = { ...current, [mode]: clean };
  localStorage.setItem(THEME_CUSTOM_KEY, JSON.stringify(next));
  applyThemeCustomForMode(mode, clean);
  return next;
}

export function resetThemeCustom(mode) {
  const current = getThemeCustom();
  const next = {
    ...current,
    [mode]: mode === "dark" ? { ...DARK_DEFAULTS } : { ...LIGHT_DEFAULTS },
  };
  localStorage.setItem(THEME_CUSTOM_KEY, JSON.stringify(next));
  applyThemeCustomForMode(mode, next[mode]);
  return next;
}

export function themeColorFields() {
  return [
    ["bg", "bgColor"],
    ["panelBg", "panelColor"],
    ["text", "textColor"],
    ["mutedText", "mutedTextColor"],
    ["border", "borderColor"],
    ["softBg", "softBgColor"],
    ["primary", "primaryColor"],
    ["secondary", "secondaryColor"],
    ["success", "successColor"],
    ["danger", "dangerColor"],
    ["warning", "warningColor"],
  ];
}

export { isHexColor, LIGHT_DEFAULTS, DARK_DEFAULTS };


export function applyGradientForMode(mode, gradient) {
  const root = document.documentElement;
  const g = buildGradientFallback(gradient, mode);
  if (g.enabled) {
    root.style.setProperty("--app-gradient", `linear-gradient(135deg, ${g.color1}, ${g.color2})`);
  } else {
    root.style.setProperty("--app-gradient", "none");
  }
}

export function saveGradientCustom(mode, gradient) {
  const current = getThemeCustom();
  const next = {
    ...current,
    gradients: {
      ...(current.gradients || {}),
      [mode]: buildGradientFallback(gradient, mode),
    },
  };
  localStorage.setItem(THEME_CUSTOM_KEY, JSON.stringify(next));
  applyGradientForMode(mode, next.gradients[mode]);
  return next;
}

export function exportThemeProfile() {
  return JSON.stringify(getThemeCustom(), null, 2);
}

export function importThemeProfile(raw) {
  const parsed = JSON.parse(raw);
  const next = {
    light: buildFallback(parsed.light, "light"),
    dark: buildFallback(parsed.dark, "dark"),
    gradients: {
      light: buildGradientFallback(parsed.gradients?.light, "light"),
      dark: buildGradientFallback(parsed.gradients?.dark, "dark"),
    },
  };
  localStorage.setItem(THEME_CUSTOM_KEY, JSON.stringify(next));
  return next;
}


export function buildThemePayload() {
  return getThemeCustom();
}
