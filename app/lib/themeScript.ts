export const THEME_KEY = "pdfmaster_theme";

/** Runs before the first paint, so a chosen theme doesn't flash. */
export const THEME_SCRIPT =
  `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
