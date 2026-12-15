"use client";

import { useEffect, useState } from "react";
import { Sun, Sunset, Moon } from "lucide-react";
import { getHomeBannerTime } from "./home-banner-time";

export function useBannerClock(enabled = true) {
  const [clock, setClock] = useState<ReturnType<
    typeof getHomeBannerTime
  > | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const update = () => setClock(getHomeBannerTime(new Date()));
    update();
    const timer = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [enabled]);

  const Icon =
    clock?.period === "evening"
      ? Moon
      : clock?.period === "afternoon"
        ? Sunset
        : Sun;
  return { clock, Icon };
}
