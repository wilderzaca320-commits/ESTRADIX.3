import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { Hero } from "./Hero";

const MARQUEE = Array(10).fill("EL FUTURO DE TECNOLOGIA Y ANALISIS • ").join("");

export default function Footer() {
  const marqueeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!marqueeRef.current) return;
    const tween = gsap.to(marqueeRef.current, {
      xPercent: -50,
      duration: 40,
      ease: "none",
      repeat: -1,
    });
    return () => {
      tween.kill();
    };
  }, []);

  return (
    <footer
      id="contact"
      className="relative bg-bg pt-16 md:pt-20 pb-8 md:pb-12 overflow-hidden border-t border-stroke"
    >
      <div className="absolute inset-0 overflow-hidden">
        <Hero flipped />
        <div className="absolute inset-0 bg-black/60" />
      </div>

      <div className="relative z-10">
        {/* Marquee */}
        <div className="overflow-hidden whitespace-nowrap py-8 md:py-16">
          <div
            ref={marqueeRef}
            className="inline-block text-6xl md:text-9xl font-display italic text-text-primary/90"
          >
            {MARQUEE}
            {MARQUEE}
          </div>
        </div>

        {/* CTA */}
        <div className="max-w-[1200px] mx-auto px-6 md:px-10 lg:px-16 text-center my-16 md:my-24">
          <p className="text-xs text-muted uppercase tracking-[0.3em] mb-6">Contáctanos</p>
          <a
            href="mailto:estardix123@gmail.com"
            className="group relative inline-flex rounded-full"
          >
            <span className="absolute -inset-[2px] rounded-full accent-gradient opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="relative inline-flex items-center gap-3 rounded-full bg-surface/70 backdrop-blur-md border border-stroke px-7 py-4 text-lg md:text-2xl font-display italic text-text-primary">
              estardix123@gmail.com
            </span>
          </a>
        </div>

        {/* Footer bar */}
        <div className="max-w-[1200px] mx-auto px-6 md:px-10 lg:px-16 flex items-center justify-between flex-wrap gap-4 pt-8 border-t border-stroke/60">
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="relative flex w-2 h-2">
              <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
              <span className="relative w-2 h-2 rounded-full bg-emerald-400" />
            </span>
            Available for projects
          </div>
          <div className="flex items-center gap-5 text-xs text-muted">
            {["Twitter", "LinkedIn", "Dribbble", "GitHub"].map((s) => (
              <a key={s} href="#" className="hover:text-text-primary transition-colors">
                {s}
              </a>
            ))}
          </div>
          <div className="text-xs text-muted">© 2026 ESTARDIX</div>
        </div>
      </div>
    </footer>
  );
}
