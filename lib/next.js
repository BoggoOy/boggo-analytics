"use client";
/**
 * <Analytics /> Next.js App Routerille: polku usePathnamesta ja reitin malli useParamsista kaksoispistemuodossa (/blog/:slug).
 * Lisää juuren layoutiin: import { Analytics } from "@boggo/analytics/next".
 */
import { createElement } from "react";
import { useParams, usePathname } from "next/navigation";
import { Analytics as ReactAnalytics } from "./react.js";
import { computeRoute } from "./route.js";

export function Analytics(props = {}) {
  const path = usePathname();
  const params = useParams();
  return createElement(ReactAnalytics, { ...props, path, route: computeRoute(path, params) });
}
