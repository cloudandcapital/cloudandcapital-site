// Run after npm run build. Exercise this build's rendered HTML, script and CSS.
// JSDOM verifies behavior and CSS rules; it does not certify browser layout.
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import entry from '../.vercel/output/functions/_render.func/dist/server/entry.mjs';
import { directoryTools, toolTopics, upcomingTools } from '../src/data/toolDirectory.ts';

const response = await entry.fetch(new Request('https://cloudandcapital.com/tools'));
assert.equal(response.status, 200);
const dom = new JSDOM(await response.text(), {
  runScripts: 'outside-only', url: 'https://cloudandcapital.com/tools',
});
const { document } = dom.window;
for (const link of document.querySelectorAll('link[rel="stylesheet"]')) {
  const href = link.getAttribute('href');
  if (href?.startsWith('/_astro/')) {
    const style = document.createElement('style');
    style.textContent = await readFile(new URL(`../dist/client${href}`, import.meta.url), 'utf8');
    document.head.append(style);
  }
}
const controls = document.querySelector('[data-tool-filters]');
const buttons = [...controls.querySelectorAll('[data-tool-filter]')];
const status = document.querySelector('[data-tool-status]');
const ideas = document.querySelector('details[data-tool-upcoming-section]');
const tools = [...document.querySelectorAll('#tool-gallery [data-tool-item]')];
const upcoming = [...ideas.querySelectorAll('[data-tool-upcoming]')];
const styleOf = element => dom.window.getComputedStyle(element);

assert.equal(controls.hidden, true);
assert.equal(ideas.open, false);
assert.equal(tools.length, 5);
assert.equal(upcoming.length, 4);
assert.equal(document.querySelectorAll('[data-tool-item]').length, tools.length + upcoming.length);
assert.ok([...tools, ...upcoming].every(item => styleOf(item).display !== 'none'));
assert.equal(document.querySelectorAll('a a').length, 0);

const script = [...document.scripts].find(item => item.textContent.includes('directoryReady'));
assert.ok(script, 'The built directory must include the filtering script');
// Run only the local directory script. The page remains usable before it runs.
dom.window.eval(script.textContent);
assert.equal(controls.hidden, false);
assert.equal(styleOf(controls).display, 'flex');
assert.equal(styleOf(controls).flexWrap, 'wrap');
assert.match(styleOf(controls).justifyContent, /^(normal|start|flex-start)$/);
assert.equal(styleOf(document.documentElement).getPropertyValue('--beige').trim().toLowerCase(), '#fff6ed');
assert.equal(status.getAttribute('role'), 'status');
assert.equal(status.getAttribute('aria-live'), 'polite');
assert.deepEqual(buttons.map(button => button.dataset.toolFilter), ['all', ...toolTopics.map(topic => topic.id)]);

function checkFilter(topic) {
  const id = topic?.id ?? 'all';
  const matches = item => !topic || item.topics.includes(id);
  const visibleIds = items => items.filter(item => styleOf(item).display !== 'none').map(item => item.dataset.toolId);
  const expectedTools = directoryTools.filter(matches).map(tool => tool.slug);
  const expectedIdeas = upcomingTools.filter(matches).map(idea => idea.slug);
  assert.deepEqual(visibleIds(tools), expectedTools, `${id} tool results`);
  assert.deepEqual(visibleIds(upcoming), expectedIdeas, `${id} upcoming ideas`);
  for (const button of buttons) {
    assert.equal(button.getAttribute('aria-pressed'), String(button.dataset.toolFilter === id));
  }
  for (const item of tools) {
    assert.equal(item.querySelector('article').dataset.filterTone, topic?.tone);
  }
  const count = expectedTools.length;
  const label = topic ? `${topic.label}: ` : '';
  assert.equal(status.textContent, `${label}${count} ${count === 1 ? 'tool' : 'tools'} to explore`);
  assert.equal(ideas.hidden, expectedIdeas.length === 0);
  assert.equal(ideas.querySelector('[data-tool-upcoming-count]').textContent,
    `${expectedIdeas.length} ${expectedIdeas.length === 1 ? 'idea' : 'ideas'}`);
}

checkFilter();
assert.equal(ideas.open, false);
ideas.querySelector('summary').click();
assert.equal(ideas.open, true);
for (const topic of [...toolTopics, null]) {
  const button = buttons.find(item => item.dataset.toolFilter === (topic?.id ?? 'all'));
  button.focus();
  button.click();
  assert.strictEqual(document.activeElement, button);
  checkFilter(topic);
  assert.equal(ideas.open, true, 'Filtering keeps the visitor’s open list of matching ideas');
}

for (const tool of directoryTools) {
  const card = document.querySelector(`[data-tool-id="${tool.slug}"] article`);
  const heading = card.querySelector('h2');
  assert.ok(heading.id);
  assert.equal(card.getAttribute('aria-labelledby'), heading.id);
  assert.equal(heading.textContent.trim(), tool.name);
  assert.equal(heading.querySelector('a').getAttribute('href'), tool.href);
  const [action, guide] = card.querySelectorAll('.stack a');
  assert.equal(action.getAttribute('href'), tool.href);
  assert.equal(action.textContent.trim(), tool.action);
  assert.equal(guide.getAttribute('href'), tool.companion.href);
  assert.equal(guide.getAttribute('aria-label'), `Walk me through ${tool.name}`);
  for (const link of [action, guide]) {
    assert.equal(styleOf(link).minHeight, '44px');
  }

  const preview = card.querySelector('details.tool-preview');
  assert.equal(preview.open, false);
  const summary = preview.querySelector('summary');
  assert.equal(summary.getAttribute('aria-label'), `See an example for ${tool.name}`);
  summary.click();
  assert.equal(preview.open, true);
  const enlarge = preview.querySelector('a.tool-expansion');
  const image = enlarge.querySelector('img');
  assert.equal(enlarge.getAttribute('href'), tool.image);
  assert.equal(enlarge.target, '_blank');
  assert.ok(enlarge.relList.contains('noopener'));
  assert.equal(image.getAttribute('src'), tool.image);
  assert.ok(image.alt.trim(), `${tool.name} needs descriptive alt text`);
  assert.deepEqual([image.width, image.height], [tool.imageWidth, tool.imageHeight]);
  assert.equal(styleOf(image).maxWidth, '100%');
  assert.equal(styleOf(image).height, 'auto');
  const asset = await stat(new URL(`../dist/client${tool.image}`, import.meta.url));
  assert.ok(asset.isFile() && asset.size > 0, `Missing preview for ${tool.name}`);
  summary.click();
  assert.equal(preview.open, false);
}
assert.equal(document.querySelector('[data-tool-id="cloud-cost-guard"] .tool-preview img').getAttribute('src'),
  '/images/cloud-cost-guard-billing-preview.jpg', 'Guard must show the AWS sample used in the walkthrough');
console.log('Verified five tools, four upcoming ideas, filters, focus, announcements, previews and guide links.');
dom.window.close();
// The Vercel SSR runtime holds background handles after the standalone check.
process.exit(0);
