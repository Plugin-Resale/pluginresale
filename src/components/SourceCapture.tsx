"use client";

import { useEffect, useSyncExternalStore } from "react";
import { cleanSource, SOURCE_STORAGE_KEY } from "@/lib/signup-source";

// Where the visit came from: the utm_source of the link, else the site the visitor came from,
// else "direct". Worked out on the first page only, then kept for the time the tab stays open.
function getSource() {
  try {
    const saved = sessionStorage.getItem(SOURCE_STORAGE_KEY);
    if (saved) return saved;
  } catch {
    return "";
  }
  let source = cleanSource(new URLSearchParams(location.search).get("utm_source"));
  if (!source && document.referrer) {
    try {
      const host = new URL(document.referrer).hostname;
      if (host !== location.hostname) source = cleanSource(host);
    } catch {}
  }
  source ??= "direct";
  try {
    sessionStorage.setItem(SOURCE_STORAGE_KEY, source);
  } catch {}
  return source;
}

// In the layout: notes the source on whatever page the visit starts.
export function SourceCapture() {
  useEffect(() => {
    getSource();
  }, []);
  return null;
}

const subscribe = () => () => {};

// Hidden field of the sign-in forms carrying that source to the server.
export function SourceField() {
  const source = useSyncExternalStore(subscribe, getSource, () => "");
  return <input type="hidden" name="source" value={source} />;
}
