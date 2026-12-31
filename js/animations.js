/**
 * NovaTech motion helper.
 * Uses native observers so reveal effects also work for dynamically rendered cards.
 */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  initScrollReveal();
  initCartBadgeBounce();
});

/**
 * Reveals cards and section headings as they enter view, with a short grid cascade.
 */
function initScrollReveal() {
  if (!("IntersectionObserver" in window)) return;

  const selector = ".card, .section-header, .about-bento-grid > *";
  const observed = new WeakSet();
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
  );

  function observeTargets(root) {
    const targets = [];
    if (root.nodeType === 1 && root.matches(selector)) targets.push(root);
    targets.push(...root.querySelectorAll(selector));

    targets.forEach((target) => {
      if (observed.has(target)) return;
      observed.add(target);

      const grid = target.closest(".grid-4, .grid-3, .about-bento-grid");
      if (grid) {
        const gridItems = Array.from(grid.children).filter((item) =>
          item.matches(".card, .bento-card")
        );
        const itemIndex = Math.max(0, gridItems.indexOf(target));
        target.style.setProperty(
          "--reveal-delay",
          `${Math.min(itemIndex, 5) * 65}ms`
        );
      }

      revealObserver.observe(target);
    });
  }

  document.documentElement.classList.add("motion-ready");
  observeTargets(document);

  // Re-observe cards rendered later by search, filters, or Quick View.
  if ("MutationObserver" in window) {
    const contentObserver = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node.nodeType === 1) observeTargets(node);
        });
      });
    });
    contentObserver.observe(document.body, { childList: true, subtree: true });
  }
}

/**
 * Replays a small scale bounce whenever Store changes the cart badge text.
 */
function initCartBadgeBounce() {
  const badge = document.getElementById("cart-count");
  if (!badge || !("MutationObserver" in window)) return;

  const badgeObserver = new MutationObserver(() => {
    badge.classList.remove("is-popping");
    void badge.offsetWidth;
    badge.classList.add("is-popping");
  });
  badgeObserver.observe(badge, {
    childList: true,
    characterData: true,
    subtree: true,
  });

  badge.addEventListener("animationend", (event) => {
    if (event.animationName === "badgePop") {
      badge.classList.remove("is-popping");
    }
  });
}
