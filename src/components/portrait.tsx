"use client";

import { useEffect, useRef } from "react";

/**
 * Hero portrait: the photograph itself, desaturated to match the site, breathing
 * gently and tilting a few degrees toward the pointer. Static under
 * prefers-reduced-motion and on touch-only devices.
 *
 * A hand-authored vector likeness was attempted and rejected: it read as a
 * helmet, and no bezier guessing reproduces an actual face. If a real
 * illustration exists later, swap the <img src> and keep the frame.
 */
export function Portrait({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(hover: none)").matches) return;

    let frame = 0;
    function onPointerMove(event: PointerEvent) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = el!.getBoundingClientRect();
        const x = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const y = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        el!.style.setProperty("--look-x", String(Math.max(-1, Math.min(1, x))));
        el!.style.setProperty("--look-y", String(Math.max(-1, Math.min(1, y))));
      });
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className={`portrait-tilt ${className ?? ""}`}>
      <div className="portrait-3d h-full w-full">
        <div className="portrait-breathe h-full w-full overflow-hidden rounded-full ring-1 ring-neutral-200 dark:ring-neutral-800">
          <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
            <filter id="portrait-line" colorInterpolationFilters="sRGB">
              <feColorMatrix type="saturate" values="0" />
              <feGaussianBlur stdDeviation="0.9" />
              <feConvolveMatrix
                order="3"
                preserveAlpha="true"
                kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1"
              />
              <feComponentTransfer>
                <feFuncR type="linear" slope="7" intercept="0" />
                <feFuncG type="linear" slope="7" intercept="0" />
                <feFuncB type="linear" slope="7" intercept="0" />
              </feComponentTransfer>
              <feColorMatrix
                type="matrix"
                values="-1 0 0 0 1  0 -1 0 0 1  0 0 -1 0 1  0 0 0 1 0"
              />
            </filter>
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element -- fixed local asset, traced by an SVG filter */}
          <img
            src="/portrait.jpg"
            alt="Tomas Baena"
            width={609}
            height={882}
            className="portrait-img h-full w-full object-cover"
            style={{ filter: "url(#portrait-line)" }}
          />
        </div>
      </div>
    </div>
  );
}
