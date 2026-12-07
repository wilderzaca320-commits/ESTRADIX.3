import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import LoadingScreen from "@/components/landing/LoadingScreen";
import Navbar from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/Hero";
import Works from "@/components/landing/Works";
import Journal from "@/components/landing/Journal";
import Explorations from "@/components/landing/Explorations";
import Stats from "@/components/landing/Stats";
import Footer from "@/components/landing/Footer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ESTARDIX \u2014 Calculadora Estad\u00edstica" },
      {
        name: "description",
        content:
          "ESTARDIX \u2014 an\u00e1lisis de datos, c\u00e1lculo preciso y ense\u00f1anza paso a paso de la estad\u00edstica.",
      },
      { property: "og:title", content: "ESTARDIX \u2014 Calculadora Estad\u00edstica" },
      {
        property: "og:description",
        content:
          "An\u00e1lisis de datos, c\u00e1lculo preciso y ense\u00f1anza de estad\u00edstica \u2014 todo en tu navegador.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (loading) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  }, [loading]);

  return (
    <div className="bg-bg text-text-primary font-body">
      <AnimatePresence>
        {loading && <LoadingScreen onComplete={() => setLoading(false)} />}
      </AnimatePresence>
      <Navbar />
      <main>
        <HeroSection />
        <Works />
        <Journal />
        <Explorations />
        <Stats />
      </main>
      <Footer />
    </div>
  );
}
