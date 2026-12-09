import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import type { HeroRoster } from "../core/heroSource";
import { RefreshGlyph } from "./Glyphs";

interface Props {
  refreshing: boolean;
  onRefresh: () => Promise<{ before: number; roster: HeroRoster }>;
  /** Classes of the small corner buttons, so it matches the ☀ / ☾ and the ✕. */
  buttonClass: string;
  light?: boolean;
}

/** What a refresh found, in a few words. */
function describe({ before, roster }: { before: number; roster: HeroRoster }): string {
  if (roster.error) return "Offline · using saved list";
  const added = roster.heroes.length - before;
  if (added > 0) return `+${added} new hero${added === 1 ? "" : "es"}`;
  return `Up to date · ${roster.heroes.length} heroes`;
}

/**
 * The ↻ beside the theme toggle (bottom-right): fetches the hero list now instead of waiting for the
 * daily background refresh, then says for a moment what it found.
 */
export function Refresh({ refreshing, onRefresh, buttonClass, light = false }: Props) {
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => setResult(null), 2200);
    return () => clearTimeout(t);
  }, [result]);

  const click = async () => {
    if (refreshing) return;
    setResult(null);
    setResult(describe(await onRefresh()));
  };

  return (
    <div className="absolute bottom-1.5 right-6 z-20">
      <motion.button
        type="button"
        aria-label="Refresh hero list"
        title="Refresh hero list"
        aria-busy={refreshing}
        onClick={() => void click()}
        className={buttonClass}
        whileTap={{ scale: 0.85 }}
        transition={{ scale: { duration: 0.1, ease: "easeOut" } }}
      >
        <motion.span
          className="grid place-items-center"
          animate={refreshing ? { rotate: 360 } : { rotate: 0 }}
          transition={refreshing ? { duration: 0.8, ease: "linear", repeat: Infinity } : { duration: 0 }}
        >
          <RefreshGlyph size={9} />
        </motion.span>
      </motion.button>
      <AnimatePresence>
        {result && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className={`pointer-events-none absolute bottom-5 right-0 whitespace-nowrap rounded-[10px] px-2.5 py-1.5 text-[10.5px] leading-none ${
              light
                ? "bg-white text-[#2b2d31] shadow-[0_6px_18px_-6px_rgba(0,0,0,0.3),inset_0_0_0_1px_rgba(0,0,0,0.08)]"
                : "bg-[#0c0f14]/95 text-white/90 shadow-[0_6px_18px_-6px_rgba(0,0,0,0.6),inset_0_0_0_1px_rgba(255,255,255,0.12)]"
            }`}
          >
            {result}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
