import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { setupInstagramPosts } from '../src/lib/instagram-posts.js';

const home = await readFile(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
function fixture(t) {
  const { window } = new JSDOM(home.slice(home.indexOf('<main')));
  t.after(() => window.close());
  const doc = window.document;
  const strip = doc.querySelector('#insta-posts');
  const nav = doc.querySelector('#instagram .post-nav');
  const links = [...strip.querySelectorAll('a')];
  const [prev, next] = nav.querySelectorAll('button');
  const position = () => nav.querySelector('.post-position').textContent;
  let reduced = false;
  let width = 352;
  let behavior;
  window.matchMedia = query => ({ matches: reduced && query.includes('reduced-motion') });
  Object.defineProperties(strip, {
    clientWidth: { get: () => width },
    scrollWidth: { get: () => width > 620 ? width : width * links.length + (links.length - 1) * 15 }
  });
  const scroll = left => {
    strip.scrollLeft = left;
    strip.dispatchEvent(new window.Event('scroll'));
  };
  strip.scrollTo = opts => {
    behavior = opts.behavior;
    scroll(opts.left);
  };
  const resize = size => {
    width = size;
    window.dispatchEvent(new window.Event('resize'));
  };
  const press = (index, key) => {
    const event = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    links[index].dispatchEvent(event);
    return event.defaultPrevented;
  };
  return { doc, strip, nav, links, prev, next, position, scroll, resize, press,
    motion: () => behavior, reduceMotion: () => { reduced = true; } };
}

test('all three selected covers are ordinary links without JavaScript', t => {
  const { links, strip, nav } = fixture(t);
  assert.equal(nav.hidden, true);
  assert.equal(strip.hasAttribute('data-carousel'), false);
  assert.deepEqual(links.map(a => a.href.split('/').at(-2)), ['DekrJJrTYq3','DcoHL1sT5bI','DfiSs5EvNZF']);
  for (const a of links) {
    const img = a.querySelector('img');
    assert.ok(img.alt && img.src.includes(a.href.split('/').at(-2)));
    assert.equal(a.dataset.analyticsSource, 'homepage_instagram');
  }
});

test('post controls follow touch scrolling, clamp at both ends and respect reduced motion', t => {
  const { doc, strip, prev, next, nav, position, scroll, motion, reduceMotion } = fixture(t);
  setupInstagramPosts(doc);
  setupInstagramPosts(doc);
  assert.equal(nav.hidden, false);
  assert.equal(position(), '1 of 3');
  assert.ok(prev.disabled && !next.disabled);
  next.click();
  assert.equal(strip.scrollLeft, 367);
  assert.equal(position(), '2 of 3');
  assert.equal(motion(), 'smooth');
  assert.ok(!prev.disabled && !next.disabled);
  scroll(738);
  assert.equal(position(), '3 of 3');
  assert.ok(next.disabled && !prev.disabled);
  reduceMotion();
  prev.click();
  assert.equal(strip.scrollLeft, 367);
  assert.equal(motion(), 'auto');
  scroll(-14);
  assert.equal(position(), '1 of 3');
  assert.equal(prev.disabled, true);
});

test('keyboard navigation moves focus with the post and leaves the desktop grid alone', t => {
  const { doc, links, press, resize, position } = fixture(t);
  setupInstagramPosts(doc);
  assert.equal(press(0, 'ArrowRight'), true);
  assert.equal(doc.activeElement, links[1]);
  assert.equal(position(), '2 of 3');
  press(1, 'End');
  assert.equal(doc.activeElement, links[2]);
  press(2, 'ArrowLeft');
  assert.equal(doc.activeElement, links[1]);
  press(1, 'Home');
  assert.equal(doc.activeElement, links[0]);
  assert.equal(press(0, 'Tab'), false);
  resize(1000);
  assert.equal(press(0, 'ArrowRight'), false);
  assert.equal(doc.activeElement, links[0]);
});
