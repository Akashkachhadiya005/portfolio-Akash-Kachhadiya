"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import dynamic from "next/dynamic";
import { skills } from "@/data/skills";
import type { SkillGroup } from "@/types";

const NetworkLoadingPlaceholder = () => (
  <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
    Loading 3D...
  </div>
);

const SkillNetwork = dynamic(() => import("@/components/three/SkillNetwork"), {
  ssr: false,
  loading: NetworkLoadingPlaceholder,
});

// Split skill groups: 3 left, 3 right (equal count)
const leftGroups = skills.slice(0, 3);
const rightGroups = skills.slice(3, 6);

function SkillCard({ group, delay }: { group: SkillGroup; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4, delay }}
      className="flex h-full flex-col rounded-xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
    >
      <h3 className="text-sm font-semibold text-foreground">{group.category}</h3>
      <div className="mt-3 flex flex-1 flex-wrap content-start gap-1.5">
        {group.items.map((item) => (
          <span
            key={item}
            className="rounded-full border border-accent/20 bg-accent/5 px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:bg-accent/10 hover:text-accent"
          >
            {item}
          </span>
        ))}
      </div>
    </motion.div>
  );
}

export function SkillsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  // Defer downloading and initializing Three.js + R3F + 28 <Html> spheres until
  // the visitor scrolls near #skills. Cuts initial mobile TBT & DOM bloat dramatically
  // without changing anything visible when scrolled into view.
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isXl, setIsXl] = useState<boolean | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const mq = window.matchMedia("(min-width: 1280px)");

    const onMqChange = () => setIsXl(mq.matches);
    mq.addEventListener("change", onMqChange);

    // Preload the chunk on first user scroll/pointer intent or Skills nav hover
    // so jumping via Navbar shows the 3D scene immediately with zero delay,
    // while still keeping initial cold Lighthouse Hero boot untouched.
    let prefetched = false;
    const prefetch = () => {
      if (prefetched) return;
      prefetched = true;
      void import("@/components/three/SkillNetwork");
    };

    const navSkillsLink = document.querySelector('a[href="#skills"]');
    navSkillsLink?.addEventListener("pointerenter", prefetch, { once: true });
    window.addEventListener("pointerdown", prefetch, { once: true, passive: true });
    window.addEventListener("scroll", prefetch, { once: true, passive: true });

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          prefetch();
          setShouldLoad(true);
          setIsXl(mq.matches);
          io.disconnect();
        }
      },
      { rootMargin: "1100px 0px" },
    );
    io.observe(el);

    return () => {
      mq.removeEventListener("change", onMqChange);
      navSkillsLink?.removeEventListener("pointerenter", prefetch);
      window.removeEventListener("pointerdown", prefetch);
      window.removeEventListener("scroll", prefetch);
      io.disconnect();
    };
  }, []);

  return (
    <section ref={sectionRef} id="skills" className="bg-muted/30 py-20 sm:py-28">
      {/* Capped shell, same as Projects and Certifications. On `page-shell` (96vw
          with no ceiling) the skill cards kept widening on zoom-out and the chips
          inside spread into loose, unreadable rows. */}
      <div className="page-shell-narrow">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <h2 className="text-sm font-medium uppercase tracking-widest text-accent-text">
            Skills & Technologies
          </h2>
          <p className="mt-2 text-3xl font-bold sm:text-4xl">What I Work With</p>
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-semibold text-accent shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent"></span>
              </span>
              Interactive Neural Physics
            </span>
            <span className="hidden sm:inline text-muted-foreground">•</span>
            <span className="text-muted-foreground font-medium">
              Drag & collide technologies to ignite electrical storm arcs
            </span>
          </div>
        </motion.div>

        {/* Desktop: cards | 3D orbit | cards */}
        <div className="mt-14 hidden xl:grid xl:grid-cols-10 xl:gap-5">
          {/* Left column — wider cards */}
          <div className="col-span-3 grid grid-rows-3 gap-5">
            {leftGroups.map((group, i) => (
              <SkillCard key={group.category} group={group} delay={i * 0.08} />
            ))}
          </div>

          {/* Center 3D Neural Network.
              NOTE: do NOT animate `scale` on a wrapper that contains the R3F
              <Canvas>. R3F measures its size with a ResizeObserver, and a
              ResizeObserver never reports transform changes — so it latches
              whatever the rect was mid-animation and the canvas ends up smaller
              than its box, top-left aligned. That silently offsets every ball
              and every hit-test. Fade + translate only. */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.2 }}
            // `relative z-10`: the network is no longer clipped, so its soft
            // halos reach a little past the frame. Without a z-index the right
            // card column (later in DOM order) would paint over that bleed while
            // the left column would not — an asymmetry you can see. Lifting the
            // whole column above both makes the bleed even on either side.
            className="relative z-10 col-span-4 flex items-stretch justify-center"
          >
            <div className="relative w-full min-h-[400px]">
              {shouldLoad && isXl === true ? <SkillNetwork /> : <NetworkLoadingPlaceholder />}
            </div>
          </motion.div>

          {/* Right column — wider cards */}
          <div className="col-span-3 grid grid-rows-3 gap-5">
            {rightGroups.map((group, i) => (
              <SkillCard key={group.category} group={group} delay={i * 0.08} />
            ))}
          </div>
        </div>

        {/* Tablet + Mobile: cards grid + orbit below */}
        <div className="mt-12 xl:hidden">
          <div className="grid gap-5 sm:grid-cols-2">
            {skills.map((group, i) => (
              <SkillCard key={group.category} group={group} delay={i * 0.06} />
            ))}
          </div>

          {/* 3D network for tablet — same no-scale rule as above */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-10 flex justify-center"
          >
            {/* Was `hidden md:flex`, so phones never saw the network at all. It
                renders at every width now; SkillNetwork measures the frame and
                shrinks the balls to fit, so 28 of them still settle on a narrow
                screen instead of jamming into a blob. */}
            <div className="relative h-[420px] w-full max-w-[420px] sm:h-[460px] sm:max-w-[560px]">
              {shouldLoad && isXl === false ? <SkillNetwork /> : <NetworkLoadingPlaceholder />}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
