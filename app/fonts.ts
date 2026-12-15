import localFont from "next/font/local";

/**
 * Self-hosted fonts (next/font): only latin + latin-ext of Plus Jakarta Sans and JetBrains Mono 500/700 latin.
 * Only the main latin face is preloaded; latin-ext downloads when a page shows Azerbaijani letters (ə, ğ, ş…).
 * The latin face gets a metric-matched fallback, so the swap doesn't shift the layout.
 */
export const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--nf-jakarta",
  adjustFontFallback: "Arial",
});

export const jakartaExt = localFont({
  src: "./fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2",
  weight: "200 800",
  display: "swap",
  preload: false,
  variable: "--nf-jakarta-ext",
  // No fallback family here: the stack falls through to the latin face (and its fallback) instead.
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
    },
  ],
});

export const mono = localFont({
  src: [
    { path: "./fonts/jetbrains-mono-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/jetbrains-mono-latin-700-normal.woff2", weight: "700" },
  ],
  display: "swap",
  preload: false,
  variable: "--nf-mono",
  adjustFontFallback: false,
});

export const fontVars = `${jakarta.variable} ${jakartaExt.variable} ${mono.variable}`;
