import type { BeforeSend, Mode } from "./index.js";

export interface AnalyticsProps {
  mode?: Mode;
  beforeSend?: BeforeSend;
  scriptSrc?: string;
}

/** Next.js App Router: polku ja reitin malli lasketaan usePathnamesta ja useParamsista. */
export declare function Analytics(props?: AnalyticsProps): import("react").ReactElement;
export type { AnalyticsEvent, BeforeSend, Mode } from "./index.js";
