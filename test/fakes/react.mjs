/** Testin React: useEffect kirjaa vaikutukset, testi ajaa ne (runEffects). */
export const effects = [];
export function useEffect(fn, deps) {
  effects.push({ fn, deps });
}
export function createElement(type, props) {
  return { type, props };
}
export function runEffects() {
  for (const e of effects.splice(0)) e.fn();
}
