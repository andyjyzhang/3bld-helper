export const THEME_STORAGE_KEY = "memo-lab-theme";

/**
 * Runs before first paint (inlined in <head>) so the saved or system theme is
 * applied without a flash of the wrong colors.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){}})();`;
