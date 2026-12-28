// What every source of law gives legal.ts and legal-check.ts (the `legal` skill), and what they share: an
// act opened in one version, its sections by the publisher's own ids, the addresses that name a version,
// and text read out of the publisher's markup. Each source is a place's: its folder's
// <code>-legal.ts, beside this skill once synced, exports a Place, given what's shared here, since in wow
// it sits in places/<code>/<code>-legal/ and imports nothing from this folder but its types.
// The markup's reading and the day are every source's, shared in .wow/scripts/sources.ts.
// Its examples are the way sections are written, not law: legal-check: skip-file
import { day, element, type Get, plain, superscript, unsuperscript } from '../../../.wow/scripts/sources.ts';

export { type Get, unsuperscript };

export interface Section {
  /** The publisher's own id for it (para10b1lg7, art_14), which its address opens at */
  id: string;
  /** As a person cites it (§ 10¹ lg 7, Art. 14) */
  cited: string;
  text: string;
  url: string;
}

/** An act in one version, as a source opened it */
export interface Act {
  /** As it was asked for, or as its publisher abbreviates it */
  act: string;
  title: string;
  /** The version's own id, as its publisher names it in its address */
  version: string;
  /** The days it's in force, where the source says (YYYY-MM-DD) */
  from?: string;
  to?: string;
  /** What to know before citing it: later versions, or that the text isn't consolidated */
  notes: string[];
  section(id: string): Section | undefined;
  sections(): Section[];
}

export interface Source {
  open(act: string, options: { on?: string; lang?: string }, get: Get): Promise<Act>;
  /** A section as asked for (10¹, § 10¹, 14), in the publisher's own id */
  id(section: string): string;
  /** The version a source line's address names, where it's this publisher's address */
  version(line: string): string | undefined;
  /** How an address naming a version looks, for a message */
  address: string;
  /** The place's time zone, whose day a reading is recorded on and a version's days are read in */
  zone: string;
}

/** A place's source, made from what's shared here */
export type Place = (shared: Shared) => Source;

/** What a place's source is given */
export const shared = { day, element, plain, superscript, unsuperscript };
export type Shared = typeof shared;
