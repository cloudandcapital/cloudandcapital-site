import assert from 'node:assert/strict';
import test from 'node:test';
import { renewalMarkup } from '../scripts/renewal-markup.mjs';

test('renewal previews preserve the exact Astro markup before the setup script', () => {
  const markup = '<main data-label="R&amp;D">{record.name}</main>\n<!-- <script>example</script> -->\n';
  const source = `---\nconst record = {};\n---\n${markup}<SCRIPT type="module">setup();</SCRIPT>\n`;
  assert.equal(renewalMarkup(source), markup);
});

test('renewal previews reject missing, unclosed, duplicate or non-final setup scripts', () => {
  const setup = '<script>setup();</script>';
  for (const suffix of ['', '<script>setup();', setup + setup, setup + '<footer>Notes</footer>']) {
    assert.throws(() => renewalMarkup('<main>Example</main>' + suffix), /renewal setup script/);
  }
});
