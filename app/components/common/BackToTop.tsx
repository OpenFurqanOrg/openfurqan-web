"use client";

import { useEffect, useRef, useState } from "react";

export default function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const visibleRef = useRef(false);
  const frameRef = useRef<number | null>(null);
  const lastScrollRef = useRef(0);

  useEffect(() => {
    const updateVisibility = () => {
      // Out of the way while reading down; back as soon as the reader turns up again.
      const { scrollY } = window;
      const moved = scrollY - lastScrollRef.current;
      frameRef.current = null;
      if (Math.abs(moved) < 8 && scrollY > 500) return;
      lastScrollRef.current = scrollY;
      const nextVisible = scrollY > 500 && moved < 0;
      if (nextVisible !== visibleRef.current) {
        visibleRef.current = nextVisible;
        setIsVisible(nextVisible);
      }
    };

    const toggleVisibility = () => {
      if (frameRef.current !== null) return;
      frameRef.current = window.requestAnimationFrame(updateVisibility);
    };

    updateVisibility();
    window.addEventListener("scroll", toggleVisibility, { passive: true });

    return () => {
      window.removeEventListener("scroll", toggleVisibility);
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  if (!isVisible) return null;

  return (
    <button
      className="back-to-top"
      onClick={scrollToTop}
      aria-label="Back to top"
      type="button"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m18 15-6-6-6 6" />
      </svg>
    </button>
  );
}
