// The EU's acts from EUR-Lex, by CELEX number, for the `legal` skill's reader (legal.ts), which finds it
// where WOW.md lists `eu` under `places:` (`eu-legal` skill). EUR-Lex's pages answer a script 202 with
// nothing, so this asks the Publications Office's Cellar, which serves the same documents by CELEX
// (https://publications.europa.eu/resource/celex/<CELEX>, XHTML in the language asked for). An article
// is its <div class="eli-subdivision" id="art_14">. 32006L0112 is the act as adopted; its text in force
// is a consolidated version, 02006L0112-20250101, the day it's consolidated to in its number.
import type { Act, Place, Section } from '../legal/legal-source.ts';

const CELLAR = 'https://publications.europa.eu/resource/celex';
const PAGE = 'https://eur-lex.europa.eu/legal-content';
/** The EU's 24 official languages, by the code --lang takes and the Publications Office's own */
const LANGUAGES: Record<string, string> = {
  bg: 'bul', cs: 'ces', da: 'dan', de: 'deu', el: 'ell', en: 'eng', es: 'spa', et: 'est', fi: 'fin', fr: 'fra', ga: 'gle', hr: 'hrv',
  hu: 'hun', it: 'ita', lt: 'lit', lv: 'lav', mt: 'mlt', nl: 'nld', pl: 'pol', pt: 'por', ro: 'ron', sk: 'slk', sl: 'slv', sv: 'swe',
};

const place: Place = ({ element, plain }) => {
  /** An article's text: each paragraph, row or list item on a line of its own, a lone number joined to its text */
  function render(fragment: string): string {
    const lines = fragment
      .replace(/\s+/g, ' ')
      .replace(/<\/(p|div|tr|li|h\d)>|<br\s*\/?>/g, '\n')
      .split('\n')
      // A consolidated text's markers of what amended it (▼M16, ▲, ►C1, ◄) aren't the law's words
      .map((line) => plain(line).replace(/[▼►]\s*[A-Z]\d+|[▲◄]/g, '').trim())
      .filter(Boolean);
    const out: string[] = [];
    for (const line of lines) {
      const last = out.at(-1);
      if (last !== undefined && /^(\(?[0-9a-z]{1,4}[.)]|[—–-])$/i.test(last)) out[out.length - 1] = `${last} ${line}`;
      else out.push(line);
    }
    return out.join('\n');
  }

  return {
    zone: 'Europe/Brussels',
    address: 'CELEX:<number>',
    version: (line) => /CELEX(?::|%3A)([0-9A-Z-]+)/i.exec(line)?.[1] ?? /resource\/celex\/([0-9A-Z-]+)/i.exec(line)?.[1],

    // 14, Art. 14, Article 14 and art_14 are all art_14
    id: (article) => `art_${article.replace(/^(art(icle)?[._ ]?\s*)/i, '').replace(/\s+/g, '')}`,

    async open(celex, { lang = 'en' }, get): Promise<Act> {
      const code = LANGUAGES[lang];
      if (!code) throw new Error(`--lang takes one of ${Object.keys(LANGUAGES).join(', ')}, not ${lang}`);
      if (!/^[0-9][0-9]{4}[A-Z]{1,2}[0-9]{4}(-\d{8})?$/.test(celex)) throw new Error(`${celex} isn't a CELEX number (32006L0112, or 02006L0112-20250101 consolidated)`);
      const xhtml = await get(`${CELLAR}/${celex}`, { accept: 'application/xhtml+xml', 'accept-language': code });
      const consolidated = /-(\d{4})(\d{2})(\d{2})$/.exec(celex);
      const title = [...xhtml.matchAll(/<p class="(?:title-doc-first|title-doc-last|oj-doc-ti)[^"]*"[^>]*>([\s\S]*?)<\/p>/g)].slice(0, 3).map((m) => plain(m[1])).join(' ');
      const url = (id: string) => `${PAGE}/${lang.toUpperCase()}/TXT/?uri=CELEX:${celex}#${id}`;
      const section = (id: string): Section | undefined => {
        if (!/^art_\d+[a-z]*$/i.test(id)) return undefined;
        const at = xhtml.indexOf(`<div class="eli-subdivision" id="${id}">`);
        if (at < 0) return undefined;
        return { id, cited: `Art. ${id.replace(/^art_/, '')}`, text: render(element(xhtml, at, 'div')), url: url(id) };
      };
      return {
        act: celex,
        title: title || celex,
        version: celex,
        from: consolidated ? `${consolidated[1]}-${consolidated[2]}-${consolidated[3]}` : undefined,
        notes: consolidated ? [] : [`${celex} is the act as adopted: the text in force is its latest consolidated version, 0${celex.slice(1)}-<YYYYMMDD>, listed on EUR-Lex's page for it`],
        section,
        sections: () => [...xhtml.matchAll(/<div class="eli-subdivision" id="(art_[^"]+)">/g)].map((m) => section(m[1])!),
      };
    },
  };
};

export default place;
