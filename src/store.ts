import { useEffect, useRef, useState } from "react";
import { initialRoster, preloadPortraits, refreshRoster, type HeroRoster } from "./core/heroSource";
import { rerollSlot, rollSolo, rollTeam } from "./core/randomizer";
import { defaultSixSlots, defaultSlots, SLOT_ROLE_CYCLE } from "./core/roles";
import type { Hero, Mode, Role, Slot, SlotRole, SoloPick } from "./core/types";

const PREFS_KEY = "owhp.widget.v1";

interface Prefs {
  /** The widget's plate: solid black or solid white. */
  plate: "dark" | "light";
  mode: Mode;
  /** The team size the team button goes back to: 5v5 ("team") or 6v6 ("six"). */
  lastTeam: "team" | "six";
  /** 5v5 slots (1-2-2). */
  slots: Slot[];
  /** 6v6 slots: their own team, each role switchable. */
  six: Slot[];
  solo: SoloPick;
}

const defaultSolo = (): SoloPick => ({ roles: ["tank", "damage", "support"], heroKey: null, locked: false });

function loadPrefs(): Prefs {
  const fallback: Prefs = { plate: "dark", mode: "solo", lastTeam: "team", slots: defaultSlots(), six: defaultSixSlots(), solo: defaultSolo() };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<Prefs>;
    return {
      // Every launch starts fresh: black plate, solo, and the team button opens 5v5.
      plate: "dark",
      mode: "solo",
      lastTeam: "team",
      slots: Array.isArray(p.slots) && p.slots.length === 5 ? p.slots : fallback.slots,
      // 6v6 always starts as 2 tank, 2 damage, 2 support.
      six: fallback.six,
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
  const [rollIds, setRollIds] = useState<number[]>(() => [0, 0, 0, 0, 0, 0]);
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

  /** The refresh button: fetch the hero list now, ignoring the once-a-day limit. */
  const [refreshing, setRefreshing] = useState(false);
  const refreshHeroes = async (): Promise<{ before: number; roster: HeroRoster }> => {
    const before = pool.current.length;
    setRefreshing(true);
    const r = await refreshRoster(true);
    setRoster(r);
    preloadPortraits(r.heroes);
    setRefreshing(false);
    return { before, roster: r };
  };

  // 5v5 and 6v6 keep separate teams; every team action works on the current one.
  const teamKey = prefs.mode === "six" ? "six" : "slots";
  const teamSlots = prefs[teamKey];
  const setSlots = (fn: (s: Slot[]) => Slot[]) => setPrefs((p) => ({ ...p, [teamKey]: fn(p[teamKey]) }));
  const setSolo = (fn: (s: SoloPick) => SoloPick) => setPrefs((p) => ({ ...p, solo: fn(p.solo) }));

  // ---- team ----
  const toggleSlot = (i: number) => setSlots((s) => s.map((x, j) => (j === i ? { ...x, active: !x.active } : x)));

  const toggleLock = (i: number) => setSlots((s) => s.map((x, j) => (j === i && x.heroKey ? { ...x, locked: !x.locked } : x)));

  const rollTeamNow = (): boolean => {
    const current = teamSlots;
    if (!current.some((s) => s.active && !s.locked)) return false;
    setSlots(() => rollTeam(current, pool.current));
    setRollIds((ids) => ids.map((id, i) => (current[i]?.active && !current[i].locked ? id + 1 : id)));
    return true;
  };

  /** 6v6: switch a slot's role Tank → Damage → Support → Flex. A hero who no longer fits is cleared. */
  const cycleRole = (i: number) =>
    setSlots((s) =>
      s.map((x, j) => {
        if (j !== i) return x;
        const role: SlotRole = SLOT_ROLE_CYCLE[(SLOT_ROLE_CYCLE.indexOf(x.role) + 1) % SLOT_ROLE_CYCLE.length];
        const heroRole = x.heroKey ? pool.current.find((h) => h.key === x.heroKey)?.role : undefined;
        const fits = role === "flex" || heroRole === role;
        return fits ? { ...x, role } : { ...x, role, heroKey: null, locked: false };
      }),
    );

  const reroll = (i: number): boolean => {
    const next = rerollSlot(teamSlots, i, pool.current);
    if (next === teamSlots) return false;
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
    plate: prefs.plate,
    togglePlate: () => setPrefs((p) => ({ ...p, plate: p.plate === "light" ? "dark" : "light" })),
    mode: prefs.mode,
    setMode: (mode: Mode) => setPrefs((p) => ({ ...p, mode, lastTeam: mode === "solo" ? p.lastTeam : mode })),
    lastTeam: prefs.lastTeam,
    slots: teamSlots,
    solo: prefs.solo,
    roster,
    refreshing,
    refreshHeroes,
    rollIds,
    soloRollId,
    toggleSlot,
    toggleLock,
    cycleRole,
    reroll,
    toggleSoloRole,
    toggleSoloLock,
    /** The emblem: rolls whatever the current mode is. */
    roll: (): boolean => (prefs.mode === "solo" ? rollSoloNow() : rollTeamNow()),
    rerollSolo: rollSoloNow,
  };
}

export type WidgetApi = ReturnType<typeof useWidget>;
