// The sources of law a repository reads (the `legal` skill): one per place its WOW.md lists under
// `places:`, each place's <code>-legal.ts, found beside this skill where the sync put it
// (.agents/skills/<code>-legal/), or in wow, which holds it in places/<code>/<code>-legal/. legal.ts reads
// with them. legal-check.ts asks every place's source found there which version an address names, listed
// or not: knowing a publisher's address isn't reading its law, and a file a project takes from wow may
// cite a place it doesn't list. WOW.md is read as the gate reads it, never by throwing (settings, GH-5).
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { list, settings } from '../../../.wow/scripts/front-matter.ts';
import { type Place, shared, type Source } from './legal-source.ts';

export interface Places {
  /** Each place listed that has a source, by its code */
  sources: Record<string, Source>;
  /** The places listed that have none */
  missing: string[];
}

/** Where a place's source can be: beside this skill, synced, or in wow's places/ */
const candidates = (code: string) => [
  join(import.meta.dirname, '..', `${code}-legal`, `${code}-legal.ts`),
  join(import.meta.dirname, '../../../places', code, `${code}-legal`, `${code}-legal.ts`),
];

/** A place's code: a folder's name, eu or a country's two letters */
const CODE = /^[a-z]{2}$/;

/** A place's source, from its file */
const load = async (file: string) => ((await import(pathToFileURL(file).href)) as { default: Place }).default(shared);

/** A place's source, from a file that may be something else: a project's own `<project>-legal` folder,
 * its name two letters, isn't a place, and is passed over rather than refusing every commit */
async function placeOrNot(file: string): Promise<Source[]> {
  try {
    const { default: place } = await import(pathToFileURL(file).href) as { default: unknown };
    if (typeof place !== 'function') return [];
    const source = (place as Place)(shared);
    return typeof source?.version === 'function' && typeof source.address === 'string' ? [source] : [];
  } catch {
    return [];
  }
}

/** The sources of the places the repository at root lists */
export async function places(root: string): Promise<Places> {
  const found: Places = { sources: {}, missing: [] };
  for (const code of list('places', settings(join(root, 'WOW.md')))) {
    // A code is a folder's name: nothing else is looked up
    const file = CODE.test(code) ? candidates(code).find(existsSync) : undefined;
    if (file) found.sources[code] = await load(file);
    else found.missing.push(code);
  }
  return found;
}

/** Every place's source found beside this skill or in wow's places/, listed or not */
export async function every(): Promise<Source[]> {
  const folders = (at: string) => (existsSync(at) ? readdirSync(at) : []);
  const codes = new Set([
    ...folders(join(import.meta.dirname, '..')).map((name) => /^([a-z]{2})-legal$/.exec(name)?.[1]),
    ...folders(join(import.meta.dirname, '../../../places')),
  ].filter((code): code is string => !!code && CODE.test(code)));
  const files = [...codes].sort().flatMap((code) => candidates(code).filter(existsSync).slice(0, 1));
  return (await Promise.all(files.map(placeOrNot))).flat();
}

/** The version a source line's address names, by the first of the sources that knows its address */
export const version = (line: string, sources: Source[]) => sources.map((source) => source.version(line)).find(Boolean);
