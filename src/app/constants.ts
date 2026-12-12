
export declare const __KOBITOKEY_APP_VERSION__: string | undefined;

export const DEFAULT_PROJECT_ROOT = "";
export const DEFAULT_FIRMWARE_REPO_URL = "https://github.com/juichi50iii/KobitoKey_QWERTY";
export const USER_GUIDE_URL = "https://s-hiraoku.github.io/kobitokey-studio/user-guide/";
export const MOBILE_UNSUPPORTED_QUERY = "(max-width: 767px)";
export const COLOR_SCHEME_STORAGE_KEY = "kobitokey-color-scheme";
export const DOCK_HEIGHT_STORAGE_KEY = "kobitokey-dock-height";
export const DOCK_MIN_HEIGHT = 160;
/** Space the keyboard keeps above the dock while it is resized. */
export const DOCK_KEYBOARD_RESERVE = 140;
export const DARK_THEME_COLOR = "#1f1c17";
export const LIGHT_THEME_COLOR = "#fffdf8";
export const ENABLE_LAYER_STRUCTURE_EDITING = true;
export const APP_VERSION =
  typeof __KOBITOKEY_APP_VERSION__ === "string" && __KOBITOKEY_APP_VERSION__.trim()
    ? __KOBITOKEY_APP_VERSION__.trim()
    : "0.0.0";
