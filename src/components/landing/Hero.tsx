import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import type HlsType from "hls.js";
import { Link } from "@tanstack/react-router";

const ROLES = ["Creative", "Fullstack", "Founder", "Scholar"];
const HLS_SRC = "https://stream.mux.com/Aa02T7oM1wH5Mk5EEVDYhbZ1ChcdhRsS2m1NYyx4Ua1g.m3u8";

export function Hero({ flipped = false }: { flipped?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let hls: HlsType | undefined;
    (async () => {
      const Hls = (await import("hls.js")).default;
      if (Hls.isSupported()) {
        hls = new Hls();
        hls.loadSource(HLS_SRC);
        hls.attachMedia(video);
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = HLS_SRC;
      }
    })();
    return () => hls?.destroy();
  }, []);

  return (
    <video
      ref={videoRef}
      autoPlay
      muted
      loop
      playsInline
      className={`absolute top-1/2 left-1/2 min-w-full min-h-full w-auto h-auto object-cover -translate-x-1/2 -translate-y-1/2 ${
        flipped ? "scale-y-[-1]" : ""
      }`}
    />
  );
}

export function HeroSection() {
  const [roleIdx, setRoleIdx] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const i = setInterval(() => setRoleIdx((r) => (r + 1) % ROLES.length), 2000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".name-reveal", { opacity: 0, y: 50, duration: 1.2, delay: 0.1 }).from(
        ".blur-in",
        { opacity: 0, filter: "blur(10px)", y: 20, duration: 1, stagger: 0.1 },
        "-=0.9",
      );
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={rootRef} className="relative w-full h-screen min-h-[700px] overflow-hidden bg-bg">
      <Hero />
      <div className="absolute inset-0 bg-black/30" />
      <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-bg to-transparent" />

      <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-6">
        <p className="blur-in text-xs text-muted uppercase tracking-[0.3em] mb-8">Estadisticas</p>
        <h1 className="name-reveal text-6xl md:text-8xl lg:text-9xl font-display italic leading-[0.9] tracking-tight text-text-primary mb-6">
          ESTARDIX
        </h1>
        <p className="blur-in text-lg md:text-xl text-text-primary/90 mb-4">
          A{" "}
          <span
            key={roleIdx}
            className="font-display italic text-text-primary animate-role-fade-in inline-block min-w-[6ch]"
          >
            {ROLES[roleIdx]}
          </span>{" "}
          lives in Chicago.
        </p>
        <p className="blur-in text-sm md:text-base text-muted max-w-md mb-12">
          Un entorno dinámico que simplifica el análisis de datos, el cálculo preciso y la enseñanza
          paso a paso de la estadística.
        </p>

        <div className="blur-in inline-flex flex-wrap gap-4 justify-center">
          <Link
            to="/register"
            className="group relative rounded-full text-sm px-7 py-3.5 transition-transform hover:scale-105"
          >
            <span className="absolute inset-0 rounded-full accent-gradient opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="relative block rounded-full bg-text-primary text-bg group-hover:bg-bg group-hover:text-text-primary m-[2px] px-[calc(1.75rem-2px)] py-[calc(0.875rem-2px)] transition-colors">
              Registrarse
            </span>
          </Link>
          <Link
            to="/login"
            className="group relative rounded-full text-sm px-7 py-3.5 transition-transform hover:scale-105"
          >
            <span className="absolute inset-0 rounded-full accent-gradient opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="relative block rounded-full border-2 border-stroke bg-bg text-text-primary group-hover:border-transparent m-[2px] px-[calc(1.75rem-4px)] py-[calc(0.875rem-4px)]">
              Iniciar sesión
            </span>
          </Link>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 z-10">
        <span className="text-xs text-muted uppercase tracking-[0.2em]">DESLIZA</span>
        <div className="relative w-px h-10 bg-stroke overflow-hidden">
          <div className="absolute inset-0 accent-gradient animate-scroll-down" />
        </div>
      </div>
    </section>
  );
}
