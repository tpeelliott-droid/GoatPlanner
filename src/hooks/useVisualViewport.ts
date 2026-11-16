import { useEffect, useState } from "react";

/**
 * Tracks the browser's visual viewport (height + offsetTop), which shrinks
 * and shifts when the on-screen keyboard opens — unlike window.innerHeight
 * / 100vh, which stay fixed on iOS. Fixed-position sheets need both: height
 * alone isn't enough once iOS auto-scrolls the page to reveal the focused
 * input, which moves the visible area's top away from 0.
 */
export function useVisualViewport() {
  const [viewport, setViewport] = useState(() => ({
    height: window.visualViewport?.height ?? window.innerHeight,
    offsetTop: window.visualViewport?.offsetTop ?? 0,
  }));

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setViewport({ height: vv.height, offsetTop: vv.offsetTop });
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  return viewport;
}
