"use client";

import { useEffect } from "react";

// What moves as it scrolls into view, and how. The movements themselves are at the end of globals.css.
const moves = {
  unveil: ".timeline img, .made img, .asked img, .project-body figure img",
  rule: ".timeline > li, .projects li, .changes li, .asked li:not(.pictured) a, .supporters div",
  weave: ".weave",
  rise: [
    "main > section > h2, main > section > h2 + p, .block > h2, .block > h2 + p, .read",
    ".judging table, .organizers li, .join > h2, .ways li, .actions",
    ".project-body > div > :not(figure), .project-body aside > *",
  ].join(),
};

/**
 * Brings things in once, as the reader reaches them. Only what starts below the screen waits,
 * so the page is whole without JavaScript, when printed, and for people who asked for less motion.
 */
export function Motion() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach(({ target }, index) => {
            seen.unobserve(target);
            (target as HTMLElement).style.setProperty("--wait", `${Math.min(index, 5) * 80}ms`);
            target.classList.replace("wait", "in");
          });
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const waiting = Object.entries(moves).flatMap(([move, selector]) =>
      [...document.querySelectorAll(selector)]
        .filter((element) => element.getBoundingClientRect().top > window.innerHeight)
        .map((element) => ({ element, move })),
    );
    for (const { element, move } of waiting) {
      element.classList.add(move, "wait");
      seen.observe(element);
    }
    return () => {
      seen.disconnect();
      for (const { element } of waiting) element.classList.remove("wait");
    };
  }, []);
  return null;
}
