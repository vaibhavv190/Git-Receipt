// Palette + theme switching.
//
// Two independent settings, both saved in localStorage:
//   palette: forest | oxblood | carbon   (which colours)
//   theme:   dark | light                (which way round)
//
// They are stored as data-palette / data-theme on <html>; css/tokens.css does
// the rest. The same values are applied by a tiny inline script in index.html
// before first paint, so this file only needs to wire up the controls.

const PALETTES = ["forest", "oxblood", "carbon"];
const THEMES = ["dark", "light"];
const KEYS = { palette: "gr-palette", theme: "gr-theme" };

const root = document.documentElement;

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked (private mode, etc.): just don't persist
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

function currentPalette() {
  const value = root.dataset.palette;
  return PALETTES.includes(value) ? value : "forest";
}

function currentTheme() {
  const value = root.dataset.theme;
  return THEMES.includes(value) ? value : "dark";
}

const paletteButtons = document.querySelectorAll("[data-palette-choice]");
const themeSwitch = document.getElementById("theme-switch");

// Keep the controls' accessibility state in sync with <html>.
function syncControls() {
  const palette = currentPalette();
  paletteButtons.forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.paletteChoice === palette)
    );
  });

  if (themeSwitch) {
    // The switch is labelled "Dark mode", so checked means dark.
    themeSwitch.setAttribute("aria-checked", String(currentTheme() === "dark"));
  }
}

function setPalette(palette) {
  if (!PALETTES.includes(palette)) return;
  root.dataset.palette = palette;
  write(KEYS.palette, palette);
  syncControls();
}

function setTheme(theme) {
  if (!THEMES.includes(theme)) return;
  root.dataset.theme = theme;
  write(KEYS.theme, theme);
  syncControls();
}

paletteButtons.forEach((button) => {
  button.addEventListener("click", () => setPalette(button.dataset.paletteChoice));
});

if (themeSwitch) {
  themeSwitch.addEventListener("click", () => {
    setTheme(currentTheme() === "dark" ? "light" : "dark");
  });
}

// If the site is open in two tabs, keep them in step.
window.addEventListener("storage", (event) => {
  if (event.key === KEYS.palette && PALETTES.includes(event.newValue)) {
    root.dataset.palette = event.newValue;
  }
  if (event.key === KEYS.theme && THEMES.includes(event.newValue)) {
    root.dataset.theme = event.newValue;
  }
  syncControls();
});

// Re-apply what is saved (covers the case where the inline script was blocked).
const savedPalette = read(KEYS.palette);
const savedTheme = read(KEYS.theme);
if (PALETTES.includes(savedPalette)) root.dataset.palette = savedPalette;
if (THEMES.includes(savedTheme)) root.dataset.theme = savedTheme;

syncControls();
