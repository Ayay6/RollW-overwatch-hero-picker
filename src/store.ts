import { useEffect, useRef, useState } from "react";
import { initialRoster, preloadPortraits, refreshRoster, type HeroRoster } from "./core/heroSource";
import { rerollSlot, rollSolo, rollTeam } from "./core/randomizer";
import { defaultSlots } from "./core/roles";
import type { Hero, Mode, Role, Slot, SoloPick } from "./core/types";

const PREFS_KEY = "owhp.widget.v1";

interface Prefs {
  mode: Mode;
  slots: Slot[];
  solo: SoloPick;
}

const defaultSolo = (): SoloPick => ({ roles: ["tank", "damage", "support"], heroKey: null, locked: false });

function loadPrefs(): Prefs {
  const fallback: Prefs = { mode: "solo", slots: defaultSlots(), solo: defaultSolo() };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<Prefs>;
    return {
      mode: p.mode === "team" ? "team" : "solo",
      slots: Array.isArray(p.slots) && p.slots.length === 5 ? p.slots : fallback.slots,
      solo: p.solo && Array.isArray(p.solo.roles) ? p.solo : fallback.solo,
    };
  } catch {
    return fallback;
  }
}

export function useWidget() {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [roster, setRoster] = useState<HeroRoster>(initialRoster);
  /** Bumped per slot whenever that slot should play its shuffle animation. */
  const [rollIds, setRollIds] = useState<number[]>(() => [0, 0, 0, 0, 0]);
  const [soloRollId, setSoloRollId] = useState(0);
  const pool = useRef<Hero[]>(roster.heroes);
  pool.current = roster.heroes;

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  // Bundled roster first, then a quiet background refresh of the hero list.
  useEffect(() => {
    preloadPortraits(roster.heroes);
    void refreshRoster().then((r) => {
      setRoster(r);
      preloadPortraits(r.heroes);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setSlots = (fn: (s: Slot[]) => Slot[]) => setPrefs((p) => ({ ...p, slots: fn(p.slots) }));
  const setSolo = (fn: (s: SoloPick) => SoloPick) => setPrefs((p) => ({ ...p, solo: fn(p.solo) }));

  // ---- team ----
  const toggleSlot = (i: number) => setSlots((s) => s.map((x, j) => (j === i ? { ...x, active: !x.active } : x)));

  const toggleLock = (i: number) => setSlots((s) => s.map((x, j) => (j === i && x.heroKey ? { ...x, locked: !x.locked } : x)));

  const rollTeamNow = (): boolean => {
    const current = prefs.slots;
    if (!current.some((s) => s.active && !s.locked)) return false;
    setSlots(() => rollTeam(current, pool.current));
    setRollIds((ids) => ids.map((id, i) => (current[i].active && !current[i].locked ? id + 1 : id)));
    return true;
  };

  const reroll = (i: number): boolean => {
    const next = rerollSlot(prefs.slots, i, pool.current);
    if (next === prefs.slots) return false;
    setSlots(() => next);
    setRollIds((ids) => ids.map((id, j) => (j === i ? id + 1 : id)));
    return true;
  };

  // ---- solo ----
  const toggleSoloRole = (role: Role) =>
    setSolo((s) => ({ ...s, roles: s.roles.includes(role) ? s.roles.filter((r) => r !== role) : [...s.roles, role] }));

  const toggleSoloLock = () => setSolo((s) => (s.heroKey ? { ...s, locked: !s.locked } : s));

  const rollSoloNow = (): boolean => {
    const s = prefs.solo;
    if (s.locked) return false;
    const key = rollSolo(s.roles, pool.current, s.heroKey);
    if (!key) return false;
    setSolo((x) => ({ ...x, heroKey: key }));
    setSoloRollId((n) => n + 1);
    return true;
  };

  return {
    mode: prefs.mode,
    setMode: (mode: Mode) => setPrefs((p) => ({ ...p, mode })),
    slots: prefs.slots,
    solo: prefs.solo,
    roster,
    rollIds,
    soloRollId,
    toggleSlot,
    toggleLock,
    reroll,
    toggleSoloRole,
    toggleSoloLock,
    /** The emblem: rolls whatever the current mode is. */
    roll: (): boolean => (prefs.mode === "solo" ? rollSoloNow() : rollTeamNow()),
    rerollSolo: rollSoloNow,
  };
}

export type WidgetApi = ReturnType<typeof useWidget>;
