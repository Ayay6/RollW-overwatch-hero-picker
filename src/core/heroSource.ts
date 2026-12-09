import heroesSnapshot from "../data/heroes.json";
import { validateHeroList, type HeroListItem } from "./data/schema";
import { readNow, refresh, type DataSource, type Resource, type Synced } from "./data/sync";
import type { Hero } from "./types";

/**
 * The hero roster for the app. Source: OverFast API (unofficial, MIT;
 * scraped from https://overwatch.blizzard.com/en-us/heroes/), refreshed at
 * most daily in the background; falls back to the bundled snapshot.
 */

const API = "https://overfast-api.tekrop.fr";
const DAY = 24 * 60 * 60 * 1000;

const heroesResource: Resource<HeroListItem[]> = {
  id: "heroes",
  url: `${API}/heroes?locale=en-us`,
  validate: (raw) => validateHeroList(raw),
  snapshot: { data: heroesSnapshot.items as HeroListItem[], syncedAt: heroesSnapshot.syncedAt },
  ttlMs: DAY,
};

export type HeroSourceKind = DataSource;
export interface HeroRoster {
  heroes: Hero[];
  source: DataSource;
  fetchedAt: number | null;
  error?: string;
}

/**
 * The live list can lag a day or so behind a hero's launch, and a fresh copy
 * of it would then drop a hero the bundled snapshot already has. Heroes are
 * never taken out of the game, so keep any the snapshot has and the list lacks.
 */
export function withSnapshotHeroes(items: HeroListItem[], snapshot: HeroListItem[] = heroesResource.snapshot.data): HeroListItem[] {
  const have = new Set(items.map((h) => h.key));
  const missing = snapshot.filter((h) => !have.has(h.key));
  return missing.length ? [...items, ...missing] : items;
}

/** Playable in regular modes only (skip Stadium-only entries). */
function toRoster(s: Synced<HeroListItem[]>): HeroRoster {
  const heroes = withSnapshotHeroes(s.data)
    .filter((h) => h.gamemodes.length === 0 || h.gamemodes.includes("quickplay"))
    .map((h) => ({ key: h.key, name: h.name, role: h.role, portrait: h.portrait }));
  return { heroes, source: s.source, fetchedAt: s.syncedAt, error: s.error };
}

/** Synchronous: cache or snapshot. Used for first paint and every draw. */
export function initialRoster(): HeroRoster {
  return toRoster(readNow(heroesResource));
}

export async function refreshRoster(force = false): Promise<HeroRoster> {
  return toRoster(await refresh(heroesResource, { force }));
}

/** Warm the browser cache so the shuffle animation never flashes empty tiles. */
export function preloadPortraits(heroes: Hero[]): void {
  for (const h of heroes) {
    if (!h.portrait) continue;
    const img = new Image();
    img.decoding = "async";
    img.src = h.portrait;
  }
}
