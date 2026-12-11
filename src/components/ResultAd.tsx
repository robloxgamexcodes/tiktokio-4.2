// src/components/ResultAd.tsx
// Monetisation action that runs on a real user download click.
//
// IMPORTANT: call engageAdsOnDownload() synchronously inside the click handler
// (before any await). Browsers block window.open() that is not tied to a real gesture.

import { openDirectLink } from "./directLink";

export function engageAdsOnDownload() {
  if (typeof document === "undefined") return;
  openDirectLink();
}

export default { engageAdsOnDownload };
