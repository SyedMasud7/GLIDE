import type { Page } from "@playwright/test";

/** Text and controls that reach past the right edge of the screen and cannot be scrolled into view. */
export function findCutOffContent(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const canScrollSideways = (element: Element) => {
      for (let node = element.parentElement; node; node = node.parentElement)
        if (/auto|scroll/.test(getComputedStyle(node).overflowX) && node.scrollWidth > node.clientWidth)
          return true;
      return false;
    };
    return [...document.querySelectorAll("main :is(h1, h2, h3, p, button, a, input, select, textarea)")]
      .filter((element) => {
        const { width, right } = element.getBoundingClientRect();
        return width > 0 && right > window.innerWidth + 1 && !canScrollSideways(element);
      })
      .map(
        (element) => `<${element.tagName.toLowerCase()}> ${(element.textContent ?? "").trim().slice(0, 50)}`,
      );
  });
}
