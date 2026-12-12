/**
 * Starts a video without ever throwing. Some browsers, in-app browsers and autoplay-blocking extensions return
 * nothing from video.play() instead of a promise, so `v.play().catch(...)` threw "Cannot read properties of
 * undefined (reading 'catch')" and broke the whole home page for that visitor (Site health, 10 Dec 2026).
 */
export function playVideo(v: HTMLVideoElement) {
  try {
    const started = v.play() as Promise<void> | undefined;
    if (started && typeof started.catch === 'function') started.catch(() => {});
  } catch {
    /* the browser refused to play: the cover frame stays */
  }
}
