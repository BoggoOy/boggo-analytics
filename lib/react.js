"use client";
/**
 * <Analytics /> Reactille. Ilman path- ja route-propseja skripti seuraa sivunvaihtoja itse (History API). Kehys, joka tuntee reitin,
 * antaa ne (ks. @boggo/analytics/next), jolloin sivunvaihdot lähetetään täältä.
 */
import { useEffect } from "react";
import { inject, pageview, setBeforeSend } from "./index.js";

export function Analytics(props = {}) {
  const manual = "path" in props || "route" in props;
  useEffect(() => {
    inject({ mode: props.mode, beforeSend: props.beforeSend, disableAutoTrack: manual, scriptSrc: props.scriptSrc });
    // Kerran sivun elinaikana; beforeSendin muutos alla.
  }, []);
  useEffect(() => {
    if (props.beforeSend) setBeforeSend(props.beforeSend);
  }, [props.beforeSend]);
  useEffect(() => {
    if (manual) pageview({ path: props.path, route: props.route });
  }, [manual, props.path, props.route]);
  return null;
}
