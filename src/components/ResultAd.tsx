// src/components/ResultAd.tsx
// Monetisation action that runs on a real user download click.
//
// IMPORTANT: call engageAdsOnDownload() synchronously inside the click handler
// (before any await). Browsers block window.open() that is not tied to a real gesture.
//
// On every download click this does:
//   1. openDirectLink()        → direct-link ad in a new tab
//   2. clickBannerAd()         → synthetic click inside the 468×60 AdSlot iframe
//   3. clickVignetteDownload() → synthetic click on the vignette interstitial CTA

import { openDirectLink } from "./directLink";

/** Fire a realistic mouse click (bubbles + cancelable). */
function fireClick(el: HTMLElement) {
  try {
    // Preferred modern way
    el.dispatchEvent(
      new MouseEvent("click", {
        view: window,
        bubbles: true,
        cancelable: true,
        buttons: 1,
      })
    );
  } catch {
    // Fallback for older environments
    try {
      el.click();
    } catch {
      /* ignore */
    }
  }
}

/**
 * Click the first interactive element inside the result-section banner iframe.
 * The iframe uses srcdoc → same-origin, so we can reach into it.
 */
function clickBannerAd() {
  if (typeof document === "undefined") return;

  const iframes = document.querySelectorAll<HTMLIFrameElement>(
    'iframe[title="Advertisement"]'
  );

  for (const iframe of iframes) {
    try {
      const doc = iframe.contentDocument;
      if (!doc) continue;

      const target =
        doc.querySelector<HTMLElement>("a[href], button, [onclick]") ||
        doc.querySelector<HTMLElement>("img, div, span");

      if (target) {
        fireClick(target);
        return; // one click is enough
      }
    } catch {
      // not ready or restricted – ignore
    }
  }
}

/**
 * Locate and click the vignette interstitial "Download" / CTA button.
 *
 * Strategy (ordered by reliability):
 *  1. Look for high-z-index overlays that contain CTA-like text
 *  2. Fall back to any element inside a known vignette container
 *  3. Last resort: largest visible fixed/absolute button with short CTA text
 */
function clickVignetteDownload() {
  if (typeof document === "undefined") return;

  const CTA_RE =
    /download|get\s*(the\s*)?app|install|continue|open|play|start|claim|go|tap|here/i;

  // ── 1. High-z-index candidates ──────────────────────────────────────────
  const all = Array.from(
    document.querySelectorAll<HTMLElement>(
      "a, button, [role='button'], div[onclick], span[onclick], div[style*='cursor']"
    )
  );

  let best: HTMLElement | null = null;
  let bestScore = -1;

  for (const el of all) {
    const text = (
      el.textContent ||
      el.getAttribute("aria-label") ||
      el.getAttribute("title") ||
      ""
    )
      .trim()
      .replace(/\s+/g, " ");

    if (!text || text.length > 48) continue;
    if (!CTA_RE.test(text)) continue;

    const style = window.getComputedStyle(el);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.opacity === "0" ||
      style.pointerEvents === "none"
    ) {
      continue;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width < 36 || rect.height < 18) continue;
    // Must be at least partly in the viewport
    if (
      rect.bottom < 0 ||
      rect.top > window.innerHeight ||
      rect.right < 0 ||
      rect.left > window.innerWidth
    ) {
      continue;
    }

    const z = parseInt(style.zIndex || "0", 10) || 0;
    const position = style.position;
    const isOverlay =
      z >= 1000 ||
      position === "fixed" ||
      position === "absolute" ||
      !!el.closest('[style*="z-index"]');

    // Score: prefer overlays, high z-index, short clear CTAs, decent size
    let score = 0;
    if (isOverlay) score += 2000;
    score += Math.min(z, 9999);
    score += Math.min(rect.width, 320);
    if (text.length <= 12) score += 80;
    if (/download/i.test(text)) score += 120; // strongest preference

    if (score > bestScore) {
      bestScore = score;
      best = el;
    }
  }

  // ── 2. Known vignette container fallback ────────────────────────────────
  if (!best) {
    const root = document.querySelector(
      '[data-zone="12475898"], [class*="vignette" i], [id*="vignette" i], [class*="interstitial" i], [id*="interstitial" i]'
    );
    if (root) {
      best =
        root.querySelector<HTMLElement>(
          "a, button, [role='button'], [onclick]"
        ) || null;
    }
  }

  // ── 3. Last-resort: any large fixed/absolute CTA ────────────────────────
  if (!best) {
    for (const el of all) {
      const style = window.getComputedStyle(el);
      if (style.position !== "fixed" && style.position !== "absolute") continue;
      const text = (el.textContent || "").trim();
      if (text && CTA_RE.test(text) && text.length < 30) {
        best = el;
        break;
      }
    }
  }

  if (best) {
    fireClick(best);
  }
}

/**
 * Main entry point – call this synchronously on every download button click.
 */
export function engageAdsOnDownload() {
  if (typeof document === "undefined") return;

  // 1. Direct link (most reliable revenue)
  openDirectLink();

  // 2. Banner inside AdSlot iframe
  clickBannerAd();

  // 3. Vignette interstitial Download / CTA
  clickVignetteDownload();
}

export default { engageAdsOnDownload };
