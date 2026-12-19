"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Every scroll/pointer effect in the Broadsheet layout, driven off data
 * attributes so the pages themselves stay server-rendered:
 *
 *   [data-progress]  reading-progress bar width
 *   [data-parallax]  masthead drifts against the scroll
 *   [data-ghost]     accent ghost type offsets from the pointer
 *   [data-plate]     second ink plate misregisters the other way
 *   [data-tilt]      portrait tips toward the cursor
 *
 * Nothing here is required for the page to be readable — with JS off
 * everything stays in its painted resting state.
 */
export default function BroadsheetFx() {
  const pathname = usePathname();

  // Pages marked [data-fit-screen] (the front page) must show the footer without
  // scrolling on a laptop or desktop. If the content is taller than the window,
  // zoom the middle row (rail + page) out just enough. The header and footer
  // stay at full size so the top bar never changes scale.
  useEffect(() => {
    const middle = document.querySelector("main")?.parentElement ?? null;
    const wrap = middle?.parentElement ?? null;
    const fit = () => {
      if (!wrap || !middle) return;
      middle.style.zoom = "";
      if (!document.querySelector("[data-fit-screen]") || window.innerWidth < 1024) return;
      const bars = wrap.offsetHeight - middle.offsetHeight; // header + footer
      const z = Math.max(0.55, Math.min(1, (window.innerHeight - bars) / middle.offsetHeight));
      if (z < 1) middle.style.zoom = String(z);
    };
    fit();
    document.fonts?.ready.then(fit);
    // Images and the live clock can still change the height after the first pass.
    const late = window.setTimeout(fit, 800);
    window.addEventListener("load", fit);
    window.addEventListener("resize", fit);
    return () => {
      window.clearTimeout(late);
      window.removeEventListener("load", fit);
      window.removeEventListener("resize", fit);
      if (middle) middle.style.zoom = "";
    };
  }, [pathname]);
  // The editor overlay flips body[data-editing]; re-run the effect on it.
  const [editing, setEditing] = useState(0);

  useEffect(() => {
    const observer = new MutationObserver(() => setEditing((n) => n + 1));
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-editing"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const progresses = document.querySelectorAll<HTMLElement>("[data-progress]");
    const applyProgress = () => {
      const max =
        Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) -
        window.innerHeight;
      const pct = max > 0 ? Math.max(0, Math.min(100, (window.scrollY / max) * 100)) : 0;
      progresses.forEach((bar) => {
        bar.style.width = pct.toFixed(2) + "%";
      });
    };

    window.addEventListener("scroll", applyProgress, { passive: true });
    window.addEventListener("resize", applyProgress);
    applyProgress();

    const cleanups = [
      () => window.removeEventListener("scroll", applyProgress),
      () => window.removeEventListener("resize", applyProgress),
    ];
    if (
      document.body.dataset.editing ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return () => cleanups.forEach((cleanup) => cleanup());
    }

    const parallax = document.querySelectorAll<HTMLElement>("[data-parallax]");
    // Parallax owns the Y offset, the pointer pass owns X — keep them apart
    // so neither clobbers the other when both write `translate`.
    const offsets = new WeakMap<HTMLElement, { x: string; y: string }>();
    const offsetOf = (el: HTMLElement) => {
      let o = offsets.get(el);
      if (!o) offsets.set(el, (o = { x: "0px", y: "0px" }));
      return o;
    };

    const applyScroll = () => {
      const y = window.scrollY;
      parallax.forEach((el) => {
        const f = parseFloat(el.dataset.parallax || "0");
        const o = offsetOf(el);
        o.y = (-y * f).toFixed(1) + "px";
        el.style.translate = `${o.x} ${o.y}`;
      });
    };
    window.addEventListener("scroll", applyScroll, { passive: true });
    applyScroll();
    cleanups.push(() => window.removeEventListener("scroll", applyScroll));

    /* ---- pointer: plate misregistration and portrait tilt ---- */
    const ghosts = document.querySelectorAll<HTMLElement>("[data-ghost]");
    const plates = document.querySelectorAll<HTMLElement>("[data-plate]");
    const tilts = document.querySelectorAll<HTMLElement>("[data-tilt]");

    let px = window.innerWidth * 0.3;
    let py = 260;

    const paint = () => {
      const nx = px / window.innerWidth - 0.5; // -0.5 … 0.5
      const ny = (py - window.scrollY) / Math.max(1, window.innerHeight) - 0.5;

      ghosts.forEach((el) => {
        el.style.translate = `${(nx * 22).toFixed(2)}px ${(ny * 10).toFixed(2)}px`;
      });
      plates.forEach((el) => {
        el.style.translate = `${(nx * -26).toFixed(2)}px ${(ny * -14).toFixed(2)}px`;
      });
      tilts.forEach((el) => {
        el.style.rotate = `${(nx * 2.4).toFixed(2)}deg`;
        el.style.translate = `${(nx * -14).toFixed(1)}px ${(ny * -8).toFixed(1)}px`;
      });
      parallax.forEach((el) => {
        const o = offsetOf(el);
        o.x = (nx * -18).toFixed(1) + "px";
        el.style.translate = `${o.x} ${o.y}`;
      });
    };

    const onMove = (ev: MouseEvent) => {
      px = ev.clientX;
      py = ev.clientY + window.scrollY;
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    cleanups.push(() => window.removeEventListener("mousemove", onMove));

    let frame = requestAnimationFrame(function loop() {
      paint();
      frame = requestAnimationFrame(loop);
    });
    cleanups.push(() => cancelAnimationFrame(frame));

    return () => cleanups.forEach((fn) => fn());
  }, [pathname, editing]);

  return null;
}
