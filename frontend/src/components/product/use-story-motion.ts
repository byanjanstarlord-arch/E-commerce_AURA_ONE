"use client";
import { useEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { chapterProgress, SHOTS } from "./choreography";
import type { SceneState } from "./lamp-scene";

export function useStoryMotion(stage: RefObject<HTMLDivElement | null>, state: RefObject<SceneState>, compact: boolean | null, reduced: boolean) {
  useEffect(() => {
    if (compact === null || !stage.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const element = stage.current;
    const sections = Array.from(element.querySelectorAll<HTMLElement>(".story-scene"));
    let offsets = sections.map(section => section.offsetTop);
    let distance = Math.max(1, element.offsetHeight - window.innerHeight);
    const copyBottoms = () => sections.map(section => {
      const content = section.querySelector<HTMLElement>(".hero-content,.story-copy");
      return content ? content.offsetTop + content.offsetHeight : 0;
    });
    let bottoms = copyBottoms();
    let stageTop = element.getBoundingClientRect().top + window.scrollY;
    let disposed = false;
    let refreshFrame = 0;
    const scroll = { position: 0 };
    const lenis = compact || reduced ? null : new Lenis({ autoRaf: false, smoothWheel: true, duration: .9, anchors: { offset: -88 }, prevent: node => node.closest("dialog") !== null });
    const tick = (time: number) => lenis?.raf(time * 1000);
    if (lenis) { lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add(tick); }

    const context = gsap.context(() => {
      // This paused DOM timeline follows the same measured chapter progress as 3D.
      const copy = gsap.timeline({ paused: true });
      if (!reduced) sections.forEach((section, index) => {
        const content = section.querySelector(".story-copy");
        if (content) copy.fromTo(content, { opacity: .45, y: compact ? 10 : 18 }, { opacity: 1, y: 0, duration: .45, ease: "power1.out", immediateRender: false }, Math.max(0, index - .8));
      });
      const sync = () => {
        state.current.progress = chapterProgress(scroll.position * distance, offsets);
        const active = Math.min(sections.length - 1, Math.round(state.current.progress));
        state.current.copyBottom = stageTop + offsets[active] + bottoms[active] - window.scrollY;
        if (compact) {
          const top = Math.min(window.innerHeight * .67, Math.max(window.innerHeight * .44, state.current.copyBottom + 24));
          const available = Math.max(window.innerHeight * .24, window.innerHeight - top - 64);
          const illustrationHeight = available / .78;
          element.style.setProperty("--fallback-top", (top - illustrationHeight * .1).toFixed(1) + "px");
          element.style.setProperty("--fallback-height", illustrationHeight.toFixed(1) + "px");
        }
        if (!reduced) copy.time(state.current.progress, false);
        state.current.invalidate?.();
        element.setAttribute("data-story-progress", state.current.progress.toFixed(3));
        const phase = Math.min(SHOTS.length - 1, state.current.progress);
        const index = Math.floor(phase), a = SHOTS[index], b = SHOTS[Math.min(index + 1, SHOTS.length - 1)];
        const amount = phase % 1;
        const x = a.x + (b.x - a.x) * amount;
        element.style.setProperty("--fallback-shift", compact ? "0vw" : ((x - 1.5) / 3 * 40).toFixed(3) + "vw");
      };
      const controller = gsap.timeline({ scrollTrigger: {
        id: "aura-story", trigger: element, start: "top top", end: "bottom bottom", scrub: reduced ? true : .6,
        invalidateOnRefresh: true,
        onRefresh: () => { offsets = sections.map(section => section.offsetTop); bottoms = copyBottoms(); stageTop = element.getBoundingClientRect().top + window.scrollY; distance = Math.max(1, element.offsetHeight - window.innerHeight); sync(); },
      } }).to(scroll, { position: 1, duration: 1, ease: "none", onUpdate: sync });
      controller.scrollTrigger?.refresh();
      controller.progress(controller.scrollTrigger?.progress || 0);
      sync();
    }, element);

    const scheduleRefresh = () => {
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => { if (!disposed) ScrollTrigger.refresh(); });
    };
    const resize = new ResizeObserver(scheduleRefresh);
    resize.observe(element);
    sections.forEach(section => resize.observe(section));
    document.fonts.ready.then(() => { if (!disposed) scheduleRefresh(); });
    return () => {
      disposed = true; cancelAnimationFrame(refreshFrame); resize.disconnect();
      context.revert(); gsap.ticker.remove(tick); lenis?.destroy();
    };
  }, [stage, state, compact, reduced]);
}
