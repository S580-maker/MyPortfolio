import gsap from "gsap";

interface Original {
  html: string;
  aria: string | null;
}

const originals = new WeakMap<HTMLElement, Original>();

/**
 * Replaces an element's text with animated word/character spans and types it in
 * on the supplied GSAP timeline. Returns false when there is no text to type.
 */
export function typewrite(
  element: HTMLElement,
  timeline: gsap.core.Timeline,
  at: number,
  duration: number,
) {
  const text = (element.textContent || "").replace(/\s+/g, " ").trim();
  if (!text || element.children.length > 0) return false;

  originals.set(element, { html: element.innerHTML, aria: element.getAttribute("aria-label") });
  if (!element.hasAttribute("aria-label")) element.setAttribute("aria-label", text);

  const useWords = text.length > 90;
  const tokens = useWords ? text.split(" ") : text.split("");
  const animated: HTMLElement[] = [];
  const fragment = document.createDocumentFragment();

  tokens.forEach((token, index) => {
    if (useWords) {
      const word = document.createElement("span");
      word.className = "tw-word";
      word.textContent = token;
      fragment.appendChild(word);
      animated.push(word);
      if (index < tokens.length - 1) fragment.appendChild(document.createTextNode(" "));
      return;
    }

    for (const char of token) {
      if (char === " ") {
        fragment.appendChild(document.createTextNode(" "));
        continue;
      }
      const span = document.createElement("span");
      span.className = "tw-char";
      span.textContent = char;
      fragment.appendChild(span);
      animated.push(span);
    }
  });

  const caret = document.createElement("span");
  caret.className = "tw-caret";
  caret.setAttribute("aria-hidden", "true");
  fragment.appendChild(caret);

  element.innerHTML = "";
  element.appendChild(fragment);

  gsap.set(animated, { opacity: 0, y: "0.14em" });
  gsap.set(caret, { opacity: 0 });

  const count = Math.max(animated.length, 1);
  const step = Math.max(0.008, Math.min(0.085, duration / count));
  timeline.to(animated, {
    opacity: 1,
    y: 0,
    duration: 0.09,
    ease: "power2.out",
    stagger: { each: step, from: "start" },
  }, at);
  timeline.to(caret, { opacity: 1, duration: 0.01 }, at);
  timeline.to(caret, { opacity: 0, duration: 0.16 }, at + count * step + 0.12);

  return true;
}

/** Restores an element typed by `typewrite` back to its original markup. */
export function restoreTypewriter(element: HTMLElement) {
  const original = originals.get(element);
  if (!original) return;
  element.innerHTML = original.html;
  if (original.aria === null) element.removeAttribute("aria-label");
  else element.setAttribute("aria-label", original.aria);
  originals.delete(element);
}
