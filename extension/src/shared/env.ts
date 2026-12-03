
/** Injected at build time from extension/.env via Vite `define`. */
declare const __UNDERSTUDY_WEB_APP_ORIGIN__: string;
declare const __UNDERSTUDY_API_ORIGIN__: string;

export const WEB_APP_ORIGIN = __UNDERSTUDY_WEB_APP_ORIGIN__;
export const API_ORIGIN = __UNDERSTUDY_API_ORIGIN__;