import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import workAuto from "@/assets/work-automotive.jpg";
import workArch from "@/assets/work-architecture.jpg";
import workHuman from "@/assets/work-human.jpg";
import workBrand from "@/assets/work-brand.jpg";
import type { ModuleId } from "@/components/calculator/CalculatorApp";

const PROJECTS: Array<{ title: string; img: string; span: string; aspect: string; moduleId: ModuleId }> = [
  { title: "Calculadora Básica", img: workAuto, span: "md:col-span-7", aspect: "aspect-[16/10]", moduleId: "calculator" },
  { title: "Resumen de Datos", img: workArch, span: "md:col-span-5", aspect: "aspect-[4/5]", moduleId: "summary" },
  { title: "Distribución Binomial", img: workHuman, span: "md:col-span-5", aspect: "aspect-[4/5]", moduleId: "binomial" },
  { title: "Distribución Normal", img: workBrand, span: "md:col-span-7", aspect: "aspect-[16/10]", moduleId: "normal" },
];

const reveal = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-100px" },
  transition: { duration: 1, ease: [0.25, 0.1, 0.25, 1] as [number, number, number, number] },
};

export default function Works() {
  return (
    <section id="work" className="bg-bg py-12 md:py-16">
      <div className="max-w-[1200px] mx-auto px-6 md:px-10 lg:px-16">
        <motion.div {...reveal} className="flex items-end justify-between flex-wrap gap-6 mb-12">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-8 h-px bg-stroke" />
              <span className="text-xs text-muted uppercase tracking-[0.3em]">
                Selecciona Módulos
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-display text-text-primary tracking-tight">
              Módulos de <span className="italic">Trabajo</span>
            </h2>
            <p className="mt-3 text-sm md:text-base text-muted max-w-md">
              Entorno modular para la resolución de guías y ejercicios.
            </p>
          </div>
          <Link to="/calculator" className="hidden md:inline-flex group relative rounded-full text-sm">
            <span className="absolute inset-0 rounded-full accent-gradient opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="relative inline-flex items-center gap-2 m-[2px] rounded-full border border-stroke bg-bg px-5 py-2.5 text-text-primary">
              Ver Módulos <ArrowUpRight className="w-4 h-4" />
            </span>
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6">
          {PROJECTS.map((p, i) => (
            <motion.div
              key={p.title}
              {...reveal}
              transition={{ ...reveal.transition, delay: i * 0.08 }}
              className={`group relative ${p.span} ${p.aspect} overflow-hidden rounded-3xl border border-stroke bg-surface`}
            >
              <Link
                to="/calculator"
                search={{ module: p.moduleId }}
                className="absolute inset-0 z-10"
                aria-label={`View ${p.title}`}
              />
              <img
                src={p.img}
                alt={p.title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 halftone opacity-20 mix-blend-multiply pointer-events-none" />
              <div className="absolute inset-0 bg-bg/70 opacity-0 group-hover:opacity-100 backdrop-blur-lg transition-opacity duration-500 pointer-events-none" />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
                <span className="relative rounded-full">
                  <span className="absolute -inset-[2px] rounded-full accent-gradient-animated" />
                  <span className="relative block rounded-full bg-text-primary text-bg px-5 py-2 text-sm">
                    View — <span className="font-display italic">{p.title}</span>
                  </span>
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
