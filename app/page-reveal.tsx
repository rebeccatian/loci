"use client";

import {
  createContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import PageLoader from "./loading";

export const PageLoading = createContext(false);

function artworkUrls(root: HTMLElement) {
  // Include the paper on body and Tailwind background/border URLs. Avoid
  // walking Google Maps' tile tree or fetching inactive hover styles.
  const layers = root.querySelectorAll('[class*="url("], [data-page-artwork]');
  const urls = new Set<string>();
  for (const layer of [document.body, ...layers]) {
    const style = getComputedStyle(layer);
    for (const source of [style.backgroundImage, style.borderImageSource]) {
      for (const match of source.matchAll(/url\("([^"]+)"\)/g)) {
        urls.add(match[1]);
      }
    }
  }
  return Array.from(urls);
}

function decodeBackground(src: string) {
  const image = new Image();
  image.src = src;
  return image.decode();
}

export default function PageReveal({
  ready = true,
  children,
}: {
  ready?: boolean;
  children: ReactNode;
}) {
  const content = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!loading) return;
    // A stalled third-party request must never trap visitors behind the overlay.
    const timer = window.setTimeout(() => setLoading(false), 8000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    if (!loading || !ready || !content.current) return;
    let active = true;
    const images = content.current.querySelectorAll<HTMLImageElement>(
      "img[data-page-image], img[data-nimg]",
    );
    const visible = Array.from(images).filter((image) => {
      const rect = image.getBoundingClientRect();
      return (
        rect.width > 0 &&
        rect.bottom > 0 &&
        rect.top < window.innerHeight &&
        getComputedStyle(image).visibility !== "hidden"
      );
    });

    // Decode the real Next.js image candidates and CSS artwork before revealing.
    Promise.allSettled([
      ...artworkUrls(content.current).map(decodeBackground),
      ...visible.map((image) => image.decode()),
      document.fonts.ready,
    ]).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loading, ready]);

  return (
    <PageLoading.Provider value={loading}>
      {loading && <PageLoader />}
      <div
        ref={content}
        className="contents"
        inert={loading}
        aria-busy={loading}
      >
        {children}
      </div>
    </PageLoading.Provider>
  );
}
