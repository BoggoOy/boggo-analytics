/** Tapahtuma, jonka skripti lähettää (POST /_boggo/insights/view, text/plain JSON). Tyhjät kentät jätetään pois. */
export interface AnalyticsEvent {
  /** Polku ilman kyselyosaa ja ankkuria (poistetaan aina, myös annetusta polusta), enintään 200 merkkiä. */
  p: string;
  /** Reitin malli kaksoispistemuodossa, esim. /blog/:slug tai /docs/:osat* (vain kehyksen antamana). */
  d?: string;
  /** Viittaajan isäntänimi (vain sivun ensimmäisessä latauksessa, ei omaa sivustoa www-alun kanssa tai ilman). */
  r?: string;
  /** utm_source, utm_medium, utm_campaign (enintään 100 merkkiä). */
  us?: string;
  um?: string;
  uc?: string;
  /** Skriptin versio. */
  v: string;
}

/** Palauta tapahtuma (muokattuna tai sellaisenaan) tai null, jolloin mitään ei lähetetä. */
export type BeforeSend = (event: AnalyticsEvent) => AnalyticsEvent | null;

export type Mode = "auto" | "development" | "production";

export interface InjectOptions {
  /** auto (oletus): development, kun NODE_ENV on development. Kehityksessä tapahtumat vain konsoliin. production lähettää myös localhostissa. */
  mode?: Mode;
  beforeSend?: BeforeSend;
  /** Sivunvaihdot pageview()llä eikä skriptin History API -seurannalla (koskee myös sivulla jo olevaa skriptitagia). */
  disableAutoTrack?: boolean;
  /** Oletus /_boggo/insights/script.js. */
  scriptSrc?: string;
}

export declare const VERSION: string;
export declare const SCRIPT_SRC: string;
export declare function inject(options?: InjectOptions): void;
export declare function pageview(view?: { path?: string | null; route?: string | null }): void;
export declare function setBeforeSend(beforeSend: BeforeSend): void;
export declare function computeRoute(
  pathname: string | null | undefined,
  params: Record<string, string | string[] | undefined> | null | undefined,
): string | null;
