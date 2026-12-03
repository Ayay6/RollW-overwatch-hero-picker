import { AnimatePresence, motion, useAnimate } from "motion/react";
import { useMemo, useState } from "react";
import type { Hero, Role } from "../core/types";
import type { WidgetApi } from "../store";
import logoUrl from "../assets/logo.png";
import { Emblem } from "./Emblem";
import { CloseGlyph, SoloGlyph, TeamGlyph } from "./Glyphs";
import { closeApp } from "../platform";
import { HeroSlot } from "./HeroSlot";
import { SoloView } from "./SoloView";

export function Widget({ api }: { api: WidgetApi }) {
  const { slots, roster, rollIds } = api;
  const [hovered, setHovered] = useState<number | null>(null);
  const [spinKey, setSpinKey] = useState(0);
  const [row, animateRow] = useAnimate();

  const byKey = useMemo(() => new Map(roster.heroes.map((h) => [h.key, h])), [roster.heroes]);
  const byRole = useMemo(() => {
    const m: Record<Role, Hero[]> = { tank: [], damage: [], support: [] };
    for (const h of roster.heroes) m[h.role].push(h);
    return m;
  }, [roster.heroes]);

  const solo = api.mode === "solo";
  const six = api.mode === "six";
  // The mode button cycles solo → 5v5 → 6v6.
  const nextMode = solo ? "team" : six ? "solo" : "six";
  const MODE_EN = { solo: "solo", team: "5v5", six: "6v6" } as const;
  const sideButton =
    "grid size-[22px] shrink-0 place-items-center rounded-full bg-white/20 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28),0_1px_4px_rgba(0,0,0,0.35)] outline-none";
  const soloHero = api.solo.heroKey ? byKey.get(api.solo.heroKey) : undefined;
  // In solo mode the single portrait reports itself as index 0.
  const hoveredKey = hovered === null ? null : solo ? api.solo.heroKey : (slots[hovered]?.heroKey ?? null);
  const hoveredHero = hoveredKey ? byKey.get(hoveredKey) : undefined;
  const label = hoveredHero?.name ?? null;

  const roll = () => {
    if (api.roll()) setSpinKey((k) => k + 1);
    else void animateRow(row.current, { x: [0, -4, 4, -2, 0] }, { duration: 0.3 });
  };

  return (
    // A dark plate behind everything, so the widget reads on any wallpaper,
    // light or dark (the window itself is transparent).
    <div className="mx-auto mt-1.5 flex w-fit select-none flex-col items-center rounded-[20px] bg-[#161a21] px-3 pb-2 pt-1.5 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(255,255,255,0.14)]">
      {/* Fixed-height stage, content bottom-aligned: solo (58px portrait + toggles) and
          team (46px slots + icons) occupy the same height, so switching modes never
          changes the window height or moves the emblem, and the icon rows line up. */}
      <div ref={row} className="flex h-[94px] items-end justify-center">
        {solo ? (
          <SoloView
            solo={api.solo}
            hero={soloHero}
            heroes={roster.heroes}
            rollId={api.soloRollId}
            onToggleRole={api.toggleSoloRole}
            onReroll={api.rerollSolo}
            onToggleLock={api.toggleSoloLock}
            onHover={(h) => setHovered(h ? 0 : null)}
                      />
        ) : (
          <div className={`flex ${six ? "gap-1.5" : "gap-2"}`}>
            {slots.map((slot, i) => (
              <HeroSlot
                key={i}
                index={i}
                slot={slot}
                hero={slot.heroKey ? byKey.get(slot.heroKey) : undefined}
                rolePool={slot.role === "flex" ? roster.heroes : byRole[slot.role]}
                compact={six}
                onCycleRole={six ? () => api.cycleRole(i) : undefined}
                rollId={rollIds[i]}
                onToggle={() => api.toggleSlot(i)}
                onReroll={() => api.reroll(i)}
                onToggleLock={() => api.toggleLock(i)}
                onHover={(h) => setHovered((cur) => (h ? i : cur === i ? null : cur))}
                              />
            ))}
          </div>
        )}
      </div>

      {/* hover-only hero name; reserves its line so nothing jumps */}
      <div className="flex h-[18px] items-end justify-center">
        <AnimatePresence mode="wait">
          {label && (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="text-shadow-name whitespace-nowrap text-[11.5px] font-medium tracking-wide text-white/90"
            >
              {label}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* buttons sit beside the emblem in the flow, so the plate always wraps them */}
      <div className="mt-0.5 flex items-center gap-2">
        <motion.button
          type="button"
          aria-label={`Switch to ${MODE_EN[nextMode]}`}
          title={`Switch to ${MODE_EN[nextMode]}`}
          onClick={() => api.setMode(nextMode)}
          className={sideButton}
          initial={{ opacity: 0.9 }}
          whileHover={{ opacity: 1, scale: 1.1 }}
        >
          {solo ? <SoloGlyph size={13} /> : six ? <span className="text-[11px] font-bold leading-none">6</span> : <TeamGlyph size={13} />}
        </motion.button>
        <Emblem onRoll={roll} spinKey={spinKey} image={logoUrl} />
        <motion.button
          type="button"
          aria-label="Quit"
          title="Quit"
          onClick={() => void closeApp()}
          className={sideButton}
          initial={{ opacity: 0.9 }}
          whileHover={{ opacity: 1, scale: 1.1 }}
        >
          <CloseGlyph size={10} />
        </motion.button>
      </div>
    </div>
  );
}
