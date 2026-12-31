export type Theme = "light" | "dark";

const STORAGE_KEY = "tema";
const CHANGE_EVENT = "tema-degisti";
const BROWSER_BAR: Record<Theme, string> = { light: "#ffffff", dark: "#060709" };

/**
 * Sayfa çizilmeden önce çalışır, açılışta beyaz parlama olmaz.
 * Seçim yapılmadıysa cihazın ayarını izler. Depolama kapalıysa da çalışmalı.
 */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${STORAGE_KEY}")}catch(e){}
if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
document.documentElement.dataset.theme=t})()`;

export const readTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** Telefonun üst çubuğu da sayfanın rengini alsın. */
export function paintBrowserBar(theme: Theme): void {
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", BROWSER_BAR[theme]));
}

export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Depolama kapalı: seçim bu sayfa açık kaldıkça geçerli.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function onThemeChange(listener: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, listener);
  return () => window.removeEventListener(CHANGE_EVENT, listener);
}
