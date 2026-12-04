"use client";

import { useSyncExternalStore } from "react";

import { formatDateTime } from "@/lib/utils";

const subscribe = () => () => {};

/**
 * Formats a timestamp in the viewer's timezone. The server can't know that timezone, so the
 * server render and the hydration pass both use UTC, then the client switches to local time.
 */
export function LocalDateTime({ iso }: { iso: string }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return <time dateTime={iso}>{formatDateTime(iso, hydrated ? undefined : "UTC")}</time>;
}
