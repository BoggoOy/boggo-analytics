/** Testin next/navigation: testi asettaa polun ja parametrit. */
export const state = { pathname: "/", params: {} };
export const usePathname = () => state.pathname;
export const useParams = () => state.params;
