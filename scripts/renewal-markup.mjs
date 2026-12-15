import { JSDOM } from 'jsdom';

// Both tracked renewal components end in one setup script. Use the parser's
// source offsets so Astro expressions and whitespace survive unchanged.
export function renewalMarkup(source) {
  const markup = source.replace(/^---[\s\S]*?---\s*/, '');
  const dom = new JSDOM(markup, { includeNodeLocations: true });
  try {
    const scripts = dom.window.document.scripts;
    if (scripts.length !== 1) {
      throw new Error('Expected one renewal setup script');
    }
    const location = dom.nodeLocation(scripts[0]);
    if (!location?.endTag || markup.slice(location.endOffset).trim()) {
      throw new Error('Expected the renewal setup script to close at the end of the component');
    }
    return markup.slice(0, location.startOffset);
  } finally {
    dom.window.close();
  }
}
