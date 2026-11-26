import type { BeforeSend, Mode } from "./index.js";

export interface AnalyticsProps {
  mode?: Mode;
  beforeSend?: BeforeSend;
  scriptSrc?: string;
  /** Nykyinen polku; annettuna sivunvaihdot lähetetään komponentista eikä skriptin seurannalla. */
  path?: string | null;
  /** Reitin malli kaksoispistemuodossa, esim. /blog/:slug. */
  route?: string | null;
}

export declare function Analytics(props?: AnalyticsProps): null;
export type { AnalyticsEvent, BeforeSend, Mode } from "./index.js";
