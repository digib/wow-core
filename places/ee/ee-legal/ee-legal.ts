// Estonia's acts from Riigi Teataja, for the `legal` skill's reader (legal.ts), which finds it where WOW.md
// lists `ee` under `places:` (`ee-legal` skill). Its documented open data is yearly archives of every act
// (https://www.riigiteataja.ee/avaandmed/ERT/, gigabytes a year), no way to read one section; its pages
// are a script that a fetch gets only the shell of. So this reads the public API its own pages call,
// undocumented:
//   /akt/lyhendid                    every act's abbreviation, with an id and its title
//   /akt/<id>?leiaKehtiv=true        an act's versions' group (grupiId)
//   /akt/<grupiId>/redaktsioonid     every version, with the instant it comes into force, and the one in force
//                                    (asked by a version's id rather than the group's, it answers an empty list)
//   /akt/<version>/xml               a version whole: <paragrahv id="para10b1">, <loige id="para10b1lg7">,
//                                    <alampunkt id="para10b1lg7p3">, its text in <tavatekst>; amendment
//                                    notes (<muutmismarge>) left out
// A section's address is the version's with the section's id as its anchor, as the pages open it.
// Its examples are the way sections are written, not law: legal-check: skip-file
import type { Act, Get, Place, Section } from '../legal/legal-source.ts';

const API = 'https://www.riigiteataja.ee/public-api/api/v1';
const PAGE = 'https://www.riigiteataja.ee/akt';
const ZONE = 'Europe/Tallinn';

interface Abbreviation { id: number; lyhend: string; pealkiri: string }
interface Version { id: number; kehtivuseAlgus: string }

const json = async <T>(get: Get, path: string) => JSON.parse(await get(`${API}${path}`, { accept: 'application/json' })) as T;

const place: Place = ({ day, element, plain, superscript, unsuperscript }) => {
  /** para10b1lg7p3 as cited: § 10¹ lg 7 p 3 */
  function cited(id: string): string {
    const m = /^para(\d+)(?:b(\d+))?(?:lg(\d+)(?:b(\d+))?)?(?:p(\d+)(?:b(\d+))?)?$/.exec(id);
    if (!m) return id;
    const sup = (n?: string) => (n ? superscript(n) : '');
    return [`§ ${m[1]}${sup(m[2])}`, m[3] && `lg ${m[3]}${sup(m[4])}`, m[5] && `p ${m[5]}${sup(m[6])}`].filter(Boolean).join(' ');
  }

  /** A section's text: its number and title, then each subsection and point on a line of its own */
  function render(fragment: string): string {
    const lines: string[] = [];
    let line = '';
    const flush = () => { if (line.trim()) lines.push(line.trimEnd()); line = ''; };
    const parts = /<(loige|alampunkt)\b[^>]*>|<kuvatavNr\b[^>]*><!\[CDATA\[([\s\S]*?)\]\]><\/kuvatavNr>|<paragrahvPealkiri\b[^>]*>([\s\S]*?)<\/paragrahvPealkiri>|<tavatekst\b[^>]*>([\s\S]*?)<\/tavatekst>/g;
    for (const m of fragment.replace(/<muutmismarge\b[^>]*>[\s\S]*?<\/muutmismarge>/g, '').matchAll(parts)) {
      if (m[1]) {
        flush();
        if (m[1] === 'alampunkt') line = '  ';
      } else if (m[2] !== undefined) line += `${plain(m[2])} `;
      else if (m[3] !== undefined) {
        line += plain(m[3]);
        flush();
      } else line += `${plain(m[4])} `;
    }
    flush();
    return lines.join('\n');
  }

  return {
    zone: ZONE,
    address: 'riigiteataja.ee/akt/<version>#<section>',
    version: (line) => /riigiteataja\.ee\/(?:(?:et|en)\/)?akt\/(\d+)/.exec(line)?.[1],

    // § 10¹ lg 7 p 3, 10^1lg7p3 and para10b1lg7p3 are all para10b1lg7p3: an index as b and its digits
    id(section) {
      const id = section.replace(/^§\s*/, '').replace(/\s+/g, '').replace(/^para/, '')
        .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (sup) => `b${unsuperscript(sup)}`)
        .replace(/\^(\d+)/g, 'b$1');
      return `para${id}`;
    },

    async open(act, { on }, get): Promise<Act> {
      let id = act;
      if (!/^\d+$/.test(act)) {
        const all = await json<Abbreviation[]>(get, '/akt/lyhendid');
        const found = all.find((a) => a.lyhend === act) ?? all.find((a) => a.lyhend.toLowerCase() === act.toLowerCase());
        if (!found) throw new Error(`Riigi Teataja has no act abbreviated ${act}: its abbreviations are at ${API}/akt/lyhendid`);
        // An abbreviation names one act; where it's case alone that tells two apart, the exact one is taken above
        id = String(found.id);
      }
      const { grupiId } = await json<{ grupiId?: number }>(get, `/akt/${id}?leiaKehtiv=true`);
      if (!grupiId) throw new Error(`${API}/akt/${id}?leiaKehtiv=true named no group of versions (grupiId): Riigi Teataja's API may have changed`);
      const { redaktsioonid: versions, kehtivRedaktsioon: current } = await json<{ redaktsioonid?: Version[]; kehtivRedaktsioon?: number | null }>(get, `/akt/${grupiId}/redaktsioonid`);
      if (!Array.isArray(versions)) throw new Error(`${API}/akt/${grupiId}/redaktsioonid listed no versions (redaktsioonid): Riigi Teataja's API may have changed`);
      const starts = versions.map((v) => ({ id: String(v.id), from: day(new Date(v.kehtivuseAlgus), ZONE) })).sort((a, b) => a.from.localeCompare(b.from));
      const chosen = on ? starts.filter((v) => v.from <= on).at(-1) : starts.find((v) => v.id === String(current));
      if (!chosen) throw new Error(on ? `${act} had no version in force on ${on}` : `${act} has no version in force today: give a day with --on`);
      const xml = await get(`${API}/akt/${chosen.id}/xml`);
      // Newer versions' tags carry ids; a day may carry its zone (2027-01-01+02:00)
      const tag = (name: string) => new RegExp(`<${name}\\b[^>]*>([^<]*)</${name}>`).exec(xml)?.[1];
      const date = (name: string) => tag(name)?.slice(0, 10);
      const notes = starts.filter((v) => v.from > chosen.from).map((v) => `a later version, ${v.id}, comes into force ${v.from}: read it with --on ${v.from}`);
      const section = (sectionId: string): Section | undefined => {
        if (!/^para\d+[\dbplg]*$/.test(sectionId)) return undefined;
        const at = new RegExp(`<(paragrahv|loige|alampunkt)\\b[^>]*\\sid="${sectionId}"`).exec(xml);
        if (!at) return undefined;
        return { id: sectionId, cited: cited(sectionId), text: render(element(xml, at.index, at[1])), url: `${PAGE}/${chosen.id}#${sectionId}` };
      };
      return {
        act: tag('lyhend') ?? act,
        title: plain(/<aktinimi\b[^>]*>[\s\S]*?<pealkiri\b[^>]*>([\s\S]*?)<\/pealkiri>/.exec(xml)?.[1] ?? act),
        version: chosen.id,
        from: date('kehtivuseAlgus') ?? chosen.from,
        to: date('kehtivuseLopp'),
        notes,
        section,
        sections: () => [...xml.matchAll(/<paragrahv\b[^>]*\sid="([^"]+)"/g)].map((m) => section(m[1])!),
      };
    },
  };
};

export default place;
