"use client";

import React, { useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  ArrowRight,
  Check,
  FileDown,
  Filter,
  KeyRound,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { EASE, WordsIn } from "./motion";

/* ------------------------------------------------------------------ */
/* Illustrations: a few cards and lines, in the problem/solution style */
/* ------------------------------------------------------------------ */

const card =
  "rounded-xl border border-border bg-card shadow-[0_12px_32px_-16px_rgb(30_27_75/0.3)]";
const chip =
  "flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[12px] whitespace-nowrap shadow-sm";

const appear = (delay: number, y = 10) => ({
  initial: { opacity: 0, y },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

function EditorArt() {
  return (
    <div className="relative h-[300px] w-[460px]">
      <motion.div
        className={`${card} absolute top-8 left-0 w-[360px]`}
        {...appear(0)}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5 text-[12px] text-subtle">
          <span className="font-mono">top_customers.sql</span>
          <span className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-white">
            Run
          </span>
        </div>
        <pre className="px-4 py-3.5 font-mono text-[12.5px] leading-[1.8] text-syn-text">
          <span className="text-syn-kw">SELECT</span> name,{" "}
          <span className="text-syn-fn">COUNT</span>(*){"\n"}
          <span className="text-syn-kw">FROM</span> customers{"\n"}
          <span className="text-syn-kw">JOIN</span> orders{" "}
          <span className="text-syn-kw">USING</span> (id){"\n"}
          <span className="text-syn-kw">LIMIT</span>{" "}
          <span className="text-syn-const">4</span>;
        </pre>
      </motion.div>
      <motion.div className={`${chip} absolute top-0 right-0`} {...appear(0.3)}>
        <span className="h-1.5 w-1.5 rounded-full bg-ok" /> 4 rows · 12 ms
      </motion.div>
      <motion.div
        className={`${chip} absolute right-2 bottom-14`}
        {...appear(0.45)}
      >
        <Lock className="h-3.5 w-3.5 text-accent-fg" /> DROP and TRUNCATE locked
      </motion.div>
      <motion.div
        className={`${chip} absolute bottom-0 left-10`}
        {...appear(0.6)}
      >
        <ShieldAlert className="h-3.5 w-3.5 text-err" /> Production asks first
      </motion.div>
    </div>
  );
}

function ExplorerArt() {
  const rows = [
    ["1042", "paid", "2026-11-02 08:30"],
    ["1043", "paid", "2026-11-20 18:45"],
    ["1045", "paid", "2026-11-04 11:47"],
  ];
  return (
    <div className="relative h-[300px] w-[460px]">
      <motion.div className={`${chip} absolute top-0 left-0`} {...appear(0)}>
        <Filter className="h-3.5 w-3.5 text-accent-fg" />
        <span className="font-mono">status = &apos;paid&apos;</span>
      </motion.div>
      <motion.div
        className={`${card} absolute top-12 left-0 w-[380px] overflow-hidden`}
        {...appear(0.15)}
      >
        <div className="grid grid-cols-[0.6fr_0.7fr_1.4fr] bg-bg-200 px-4 py-2 font-mono text-[11px] text-subtle">
          <span>id</span>
          <span>status</span>
          <span>shipped_at</span>
        </div>
        {rows.map((r, i) => (
          <div
            key={r[0]}
            className={`grid grid-cols-[0.6fr_0.7fr_1.4fr] border-t border-border px-4 py-2.5 font-mono text-[12px] ${
              i === 1 ? "bg-primary/[0.06]" : ""
            }`}
          >
            <span className="text-syn-const">{r[0]}</span>
            <span className="text-foreground/80">{r[1]}</span>
            <span
              className={i === 1 ? "text-accent-fg" : "text-muted-foreground"}
            >
              {r[2]}
            </span>
          </div>
        ))}
      </motion.div>
      <motion.div
        className={`${chip} absolute right-0 bottom-6`}
        {...appear(0.45)}
      >
        <Check className="h-3.5 w-3.5 text-ok" /> Saved as a datetime, not text
      </motion.div>
    </div>
  );
}

function ErArt() {
  const table = (name: string, cols: [string, boolean?][], delay: number) => (
    <motion.div
      className={`${card} w-[150px] overflow-hidden text-[11.5px]`}
      {...appear(delay)}
    >
      <div className="border-b border-border bg-bg-200 px-3 py-1.5 font-medium">
        {name}
      </div>
      {cols.map(([c, pk]) => (
        <div
          key={c}
          className="flex items-center gap-1.5 px-3 py-1 font-mono text-foreground/80"
        >
          {pk ? (
            <KeyRound className="h-3 w-3 text-warn" />
          ) : (
            <span className="w-3" />
          )}
          {c}
        </div>
      ))}
    </motion.div>
  );
  return (
    <div className="relative h-[300px] w-[460px]">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 460 300"
        fill="none"
        aria-hidden="true"
      >
        {[
          "M150 70 C 210 70, 220 150, 290 150",
          "M150 230 C 210 230, 220 170, 290 170",
        ].map((d, i) => (
          <motion.path
            key={d}
            d={d}
            stroke="var(--color-primary)"
            strokeOpacity="0.6"
            strokeWidth="1.5"
            strokeDasharray="5 5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, ease: EASE, delay: 0.4 + i * 0.2 }}
          />
        ))}
      </svg>
      <div className="absolute top-6 left-0">
        {table("customers", [["id", true], ["name"], ["email"]], 0)}
      </div>
      <div className="absolute top-[170px] left-0">
        {table("products", [["id", true], ["sku"], ["price"]], 0.1)}
      </div>
      <div className="absolute top-[100px] left-[290px]">
        {table("orders", [["id", true], ["customer_id"], ["product_id"]], 0.2)}
      </div>
    </div>
  );
}

function SyncArt() {
  return (
    <div className="relative h-[300px] w-[460px]">
      <motion.div
        className={`${card} absolute top-6 left-0 w-[170px] px-4 py-3`}
        {...appear(0)}
      >
        <p className="font-mono text-[12px]">orders-prod</p>
        <p className="mt-0.5 text-[11px] text-subtle">PostgreSQL</p>
      </motion.div>
      <motion.div
        className={`${card} absolute top-6 right-0 w-[170px] px-4 py-3`}
        {...appear(0.1)}
      >
        <p className="font-mono text-[12px]">orders-staging</p>
        <p className="mt-0.5 text-[11px] text-subtle">PostgreSQL</p>
      </motion.div>
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 460 300"
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d="M172 52 L 288 52"
          stroke="var(--color-primary)"
          strokeWidth="1.5"
          className="dash-flow"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.7 }}
          transition={{ delay: 0.3 }}
        />
      </svg>
      <motion.div
        className={`${chip} absolute top-[86px] left-1/2 -translate-x-1/2`}
        {...appear(0.35)}
      >
        <ArrowRight className="h-3.5 w-3.5 text-accent-fg" /> 2 tables, indexes
        and keys
      </motion.div>
      <motion.div
        className={`${card} absolute bottom-6 left-1/2 flex w-[260px] -translate-x-1/2 items-center gap-3 px-4 py-3`}
        {...appear(0.55)}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-accent-fg">
          <FileDown className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-mono text-[12px]">orders-prod.sql</span>
          <span className="block text-[11px] text-subtle">
            Backup ready · 2.4 MB
          </span>
        </span>
        <Check className="h-4 w-4 text-ok" />
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    title: "SQL editor",
    text: "Write SQL with autocomplete for your schema. Destructive statements stay locked, and production asks twice.",
    Art: EditorArt,
  },
  {
    title: "Data explorer",
    text: "Filter and edit any table without SQL. Every value is saved as its real type, so an edit never corrupts a row.",
    Art: ExplorerArt,
  },
  {
    title: "ER diagrams",
    text: "See how your schema fits together, drawn from the live database, and export it as PNG or PDF.",
    Art: ErArt,
  },
  {
    title: "Sync and backup",
    text: "Copy schema and data between clusters in the right order, and back up or restore across engines.",
    Art: SyncArt,
  },
];

/** One item in the list; its line fills as you scroll through it. */
function Step({
  index,
  active,
  progress,
  onSelect,
}: {
  index: number;
  active: boolean;
  progress: MotionValue<number>;
  onSelect: () => void;
}) {
  const n = STEPS.length;
  const fill = useTransform(progress, [index / n, (index + 1) / n], [0, 1]);
  const step = STEPS[index];
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active}
      className="group relative w-full py-5 text-left"
    >
      <span className="absolute inset-x-0 bottom-0 h-px bg-border" />
      <motion.span
        className="absolute bottom-0 left-0 h-px w-full origin-left bg-foreground"
        style={{ scaleX: active ? fill : 0 }}
      />
      <span
        className={`block text-[22px] font-medium tracking-[-0.02em] transition-colors duration-300 ${
          active
            ? "text-foreground"
            : "text-subtle group-hover:text-muted-foreground"
        }`}
      >
        {step.title}
      </span>
      <span
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <span className="overflow-hidden">
          <span className="block max-w-[440px] pt-2.5 text-[15px] leading-relaxed text-muted-foreground">
            {step.text}
          </span>
        </span>
      </span>
    </button>
  );
}

/**
 * On wide screens the section stays pinned while you scroll through the four
 * steps, then lets go after the last one. On phones they simply stack.
 */
export function Workflow() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setActive(
      Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length))),
    ),
  );

  // Scroll to the part of the pinned stretch that belongs to step i.
  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: top + span * ((i + 0.05) / STEPS.length),
      behavior: "smooth",
    });
  };

  const { Art } = STEPS[active];

  return (
    <section id="product-tour" className="pt-28">
      <div className="mx-auto max-w-[900px] px-5 text-center">
        <WordsIn
          as="h2"
          text={"Built for the work\nyou do every day"}
          className="font-display text-[clamp(2.4rem,5.5vw,4rem)] leading-[1.02] tracking-[-0.04em] text-foreground"
        />
      </div>

      {/* Wide screens: pinned while the steps play out */}
      <div
        ref={ref}
        className="relative mt-6 hidden lg:block"
        style={{ height: `${STEPS.length * 75 + 25}vh` }}
      >
        <div className="sticky top-[72px] flex h-[calc(100vh-72px)] items-center">
          <div className="mx-auto grid w-full max-w-[1200px] grid-cols-[5fr_7fr] items-center gap-16 px-5">
            <div className="flex flex-col">
              {STEPS.map((s, i) => (
                <Step
                  key={s.title}
                  index={i}
                  active={i === active}
                  progress={scrollYProgress}
                  onSelect={() => goTo(i)}
                />
              ))}
            </div>
            <div className="flex h-[460px] items-center justify-center overflow-hidden rounded-[28px] bg-sand">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
                  transition={{ duration: 0.45, ease: EASE }}
                >
                  <Art />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Phones and tablets: one after another */}
      <div className="mx-auto mt-12 flex max-w-[560px] flex-col gap-12 px-5 lg:hidden">
        {STEPS.map(({ title, text, Art: StepArt }) => (
          <div key={title}>
            <h3 className="text-[22px] font-medium tracking-[-0.02em] text-foreground">
              {title}
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              {text}
            </p>
            <div className="mt-5 flex justify-center overflow-hidden rounded-[24px] bg-sand py-8">
              {/* The illustrations are drawn at 460 × 300; scale them to fit. */}
              <div className="relative h-[210px] w-[322px] sm:h-[270px] sm:w-[414px]">
                <div className="absolute top-0 left-0 origin-top-left scale-[0.7] sm:scale-90">
                  <StepArt />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
