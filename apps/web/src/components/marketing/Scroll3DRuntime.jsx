"use client";

import { useEffect } from "react";

export default function Scroll3DRuntime() {
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const revealNodes = Array.from(document.querySelectorAll("[data-reveal]"));
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      revealNodes.forEach((el) => el.classList.add("is-revealed"));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              observer.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      );
      revealNodes.forEach((el) => observer.observe(el));
    }

    const depthNodes = Array.from(
      document.querySelectorAll("[data-depth-3d], [data-reveal]"),
    );
    const progressBar = document.querySelector("[data-scroll-progress]");
    const navNode = document.querySelector("[data-studio-nav]");

    let rafId = 0;
    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let active = true;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

    const updateFrame = () => {
      if (!active) return;
      const diff = targetY - currentY;
      currentY = Math.abs(diff) < 0.25 || prefersReduced ? targetY : currentY + diff * 0.14;

      const docHeight = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const docProgress = clamp(currentY / docHeight, 0, 1);

      if (progressBar) {
        progressBar.style.transform = `scaleX(${docProgress.toFixed(4)})`;
      }
      if (navNode) {
        navNode.setAttribute("data-scrolled", currentY > 36 ? "true" : "false");
      }

      if (!prefersReduced) {
        const vh = window.innerHeight || 800;
        for (const el of depthNodes) {
          const rect = el.getBoundingClientRect();
          const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
          const p = clamp(centerOffset, -1.25, 1.25);
          const enter = clamp((vh - rect.top) / (vh * 0.85), 0, 1);
          el.style.setProperty("--p", p.toFixed(4));
          el.style.setProperty("--enter", enter.toFixed(4));
        }
      }

      if (Math.abs(targetY - currentY) >= 0.25 && !prefersReduced) {
        rafId = window.requestAnimationFrame(updateFrame);
      } else {
        rafId = 0;
      }
    };

    const schedule = () => {
      targetY = window.scrollY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateFrame);
      }
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      active = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return <div className="tsg-scroll-ribbon" data-scroll-progress aria-hidden="true" />;
}
