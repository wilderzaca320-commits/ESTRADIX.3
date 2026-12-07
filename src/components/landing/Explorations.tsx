import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import e1 from "@/assets/explore-1.jpg";
import e2 from "@/assets/explore-2.jpg";
import e3 from "@/assets/explore-3.jpg";
import e4 from "@/assets/explore-4.jpg";
import e5 from "@/assets/explore-5.jpg";
import e6 from "@/assets/explore-6.jpg";
import { ArrowUpRight } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const LEFT = [
  { img: e1, rotate: -3 },
  { img: e3, rotate: 2 },
  { img: e5, rotate: -1 },
];
const RIGHT = [
  { img: e2, rotate: 2 },
  { img: e4, rotate: -2 },
  { img: e6, rotate: 3 },
];

export default function Explorations() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "bottom bottom",
        pin: contentRef.current,
        pinSpacing: false,
      });

      gsap.to(leftColRef.current, {
        yPercent: -20,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
      gsap.to(rightColRef.current, {
        yPercent: -45,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative min-h-[300vh] bg-bg overflow-hidden">
      {/* Pinned center */}
      <div
        ref={contentRef}
        className="h-screen flex flex-col items-center justify-center text-center px-6 z-10 relative"
      >
        <div className="flex items-center gap-3 mb-4">
          <span className="w-8 h-px bg-stroke" />
          <span className="text-xs text-muted uppercase tracking-[0.3em]">Exploraciones</span>
        </div>
        <h2 className="text-5xl md:text-7xl font-display text-text-primary tracking-tight max-w-3xl">
          Entorno de <span className="italic">Datos</span>
        </h2>
        <p className="mt-4 text-sm md:text-base text-muted max-w-md">
          Herramientas de análisis, visualización de datos y práctica interactiva de estadística.
        </p>
        <a href="https://dribbble.com" className="mt-8 group relative rounded-full text-sm">
          <span className="absolute inset-0 rounded-full accent-gradient opacity-0 group-hover:opacity-100 transition-opacity" />
          <span className="relative inline-flex items-center gap-2 m-[2px] rounded-full border border-stroke bg-bg px-5 py-2.5 text-text-primary">
            Explorar más <ArrowUpRight className="w-4 h-4" />
          </span>
        </a>
      </div>

      {/* Parallax columns */}
      <div className="absolute inset-0 z-20 pointer-events-none">
        <div className="max-w-[1400px] mx-auto h-full grid grid-cols-2 gap-12 md:gap-40 px-6 md:px-12 pt-[20vh]">
          <div ref={leftColRef} className="flex flex-col gap-16 md:gap-24 items-end">
            {LEFT.map((item, i) => (
              <div
                key={i}
                className="aspect-square w-full max-w-[320px] overflow-hidden rounded-2xl border border-stroke shadow-2xl shadow-black/40"
                style={{ transform: `rotate(${item.rotate}deg)` }}
              >
                <img src={item.img} alt="" loading="lazy" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
          <div ref={rightColRef} className="flex flex-col gap-16 md:gap-24 items-start mt-[20vh]">
            {RIGHT.map((item, i) => (
              <div
                key={i}
                className="aspect-square w-full max-w-[320px] overflow-hidden rounded-2xl border border-stroke shadow-2xl shadow-black/40"
                style={{ transform: `rotate(${item.rotate}deg)` }}
              >
                <img src={item.img} alt="" loading="lazy" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
