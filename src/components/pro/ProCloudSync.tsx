"use client";

import { useEffect } from "react";
import { hydrateProFromCloud } from "@/lib/pro/storage";

/**
 * Pulls the Professional module's cloud state into localStorage on mount. The
 * root CloudSync only knows the Foundations keys, so this covers ccarp_*.
 * Pages read their state in effects, so a late hydrate refreshes them via the
 * "ccarp:hydrated" event instead of blocking render.
 */
export function ProCloudSync() {
  useEffect(() => {
    hydrateProFromCloud().finally(() =>
      window.dispatchEvent(new Event("ccarp:hydrated"))
    );
  }, []);
  return null;
}
