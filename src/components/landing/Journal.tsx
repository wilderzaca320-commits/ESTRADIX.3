import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import j1 from "@/assets/journal-1.jpg";
import j2 from "@/assets/journal-2.jpg";
import j3 from "@/assets/journal-3.jpg";
import j4 from "@/assets/journal-4.jpg";

const MotionLink = motion(Link);

type Entry = {
  title: string;
  subtitle: string;
  img: string;
  date: string;
  to: string;
  search?: Record<string, unknown>;
};

const ENTRIES: Entry[] = [
  { title: "Videos de Estadística", subtitle: "Publicados por docentes", img: j1, date: "Ago 2026", to: "/recursos", search: { category: "Videos" } },
  { title: "Calculadora Estadística", subtitle: "Herramienta Activa", img: j2, date: "Ago 2026", to: "/calculator" },
  { title: "Ejercicios Resueltos", subtitle: "Guías paso a paso", img: j3, date: "Jul 2026", to: "/recursos", search: { category: "Ejercicios Resueltos" } },
  { title: "Formularios y Apuntes", subtitle: "Recursos de Apoyo", img: j4, date: "Jul 2026", to: "/recursos", search: { category: "Formularios" } },
];

const reveal = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-100px" },
  transition: { duration: 1, ease: [0.25, 0.1, 0.25, 1] as [number, number, number, number] },
};

export default function Journal() {
  return (
    <section className="bg-bg py-16 md:py-24">
      <div className="max-w-[1200px] mx-auto px-6 md:px-10 lg:px-16">
        <motion.div {...reveal} className="flex items-end justify-between flex-wrap gap-6 mb-12">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-8 h-px bg-stroke" />
              <span className="text-xs text-muted uppercase tracking-[0.3em]">TAREAS</span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-display text-text-primary tracking-tight">
              Herramientas de <span className="italic">Trabajo</span>
            </h2>
            <p className="mt-3 text-sm md:text-base text-muted max-w-md">
              Espacio interactivo para la visualización de videos, resolución de guías y ejecución
              de cálculos.
            </p>
          </div>
          <Link to="/recursos" className="hidden md:inline-flex group relative rounded-full text-sm">
            <span className="absolute inset-0 rounded-full accent-gradient opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="relative inline-flex items-center gap-2 m-[2px] rounded-full border border-stroke bg-bg px-5 py-2.5 text-text-primary">
              Ver todos <ArrowUpRight className="w-4 h-4" />
            </span>
          </Link>
        </motion.div>

        <div className="flex flex-col gap-4">
          {ENTRIES.map((e, i) => (
            <MotionLink
              to={e.to as never}
              search={e.search as never}
              key={e.title}
              {...reveal}
              transition={{ ...reveal.transition, delay: i * 0.06 }}
              className="group flex items-center gap-4 sm:gap-6 p-4 bg-surface/30 hover:bg-surface border border-stroke rounded-[40px] sm:rounded-full transition-colors"
            >
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden flex-shrink-0">
                <img
                  src={e.img}
                  alt={e.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg sm:text-2xl font-display italic text-text-primary truncate">
                  {e.title}
                </h3>
                <p className="text-xs text-muted mt-1">
                  {e.subtitle} · {e.date}
                </p>
              </div>
              <ArrowUpRight className="w-5 h-5 text-muted group-hover:text-text-primary transition-colors" />
            </MotionLink>
          ))}
        </div>
      </div>
    </section>
  );
}
