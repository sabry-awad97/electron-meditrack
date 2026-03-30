import { useEffect } from "react";

interface UseRevealOnScrollOptions {
  threshold?: number;
  rootMargin?: string;
  selector?: string;
}

/**
 * Custom hook to reveal elements on scroll using Intersection Observer
 * Automatically observes all elements with the specified selector
 */
export function useRevealOnScroll(options: UseRevealOnScrollOptions = {}) {
  const { threshold = 0.1, rootMargin = "0px", selector = ".reveal" } = options;

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>(selector);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold, rootMargin },
    );

    elements.forEach((element) => {
      observer.observe(element);
    });

    return () => {
      observer.disconnect();
    };
  }, [threshold, rootMargin, selector]);
}
