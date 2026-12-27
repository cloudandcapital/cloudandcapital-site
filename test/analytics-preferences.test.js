import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';
import * as analytics from '../src/lib/analytics.js';
import { setVisitMode, visitGuard, visitMode } from '../src/lib/analytics-preferences.js';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const source = await read('src/components/Analytics.astro');
function inlineScript(markup) {
  const scripts = JSDOM.fragment(markup).querySelectorAll('script');
  assert.equal(scripts.length, 1, 'expected one analytics bootstrap');
  assert.equal(scripts[0].hasAttribute('src'), false, 'external loader bypasses the gate');
  return scripts[0].textContent;
}
const body = inlineScript(source)
  .replace(/^\s*import .*?;$/gm, '').replaceAll('import.meta.env.PROD', 'isProduction');
const site = 'https://cloudandcapital.com';

test('the bootstrap check recognizes mixed case tags and rejects external or duplicate scripts', () => {
  assert.equal(inlineScript('<ScRiPt>example</SCRIPT>'), 'example');
  assert.throws(() => inlineScript('<SCRIPT SRC = "/external.js"></SCRIPT>'), /external loader/);
  assert.throws(() => inlineScript(source + '<SCRIPT></SCRIPT>'), /expected one/);
});

// Only exercise the site's own bootstrap. No external script is fetched.
function browser(t, url = site) {
  const dom = new JSDOM('<button data-analytics-event="cta_click" data-analytics-source="homepage_hero" data-analytics-destination="work">See services</button>',
    { url, runScripts: 'outside-only' });
  t.after(() => dom.window.close());
  const view = dom.window;
  Object.assign(view, analytics, { visitGuard, inject: opts => { view.vercelOptions = opts; } });
  return {
    view,
    start(production = true) {
      view.isProduction = production;
      runInContext(body, dom.getInternalVMContext());
    },
  };
}

function quiet(view) {
  view.document.querySelector('button').click();
  assert.equal(view.document.scripts.length, 0);
  for (const key of ['gtag', 'dataLayer', 'ccTrack', 'vercelOptions']) assert.equal(view[key], undefined, key);
}

test('standard visits keep one Google tag, existing privacy flags and validated events', t => {
  const { view, start } = browser(t, site + '/?analytics=off#exclude');
  start();
  assert.equal(view.document.scripts.length, 1);
  assert.equal(view.document.scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-GXRMNTEB3B');
  assert.equal(view.dataLayer.length, 2);
  assert.equal(view.dataLayer[1][0], 'config');
  assert.equal(view.dataLayer[1][1], 'G-GXRMNTEB3B');
  assert.equal(view.dataLayer[1][2].allow_google_signals, false);
  assert.equal(view.dataLayer[1][2].allow_ad_personalization_signals, false);
  const event = { type: 'pageview' };
  assert.equal(view.vercelOptions.beforeSend(event), event);
  view.document.querySelector('button').click();
  assert.equal(view.dataLayer[2][1], 'cta_click');
  assert.equal(view.ccTrack('tool_complete', { tool: 'signal_audit', result: 'completed' }), true);
  assert.equal(view.ccTrack('tool_complete', { tool: 'unknown', result: 'completed' }), false);
  assert.equal(view.dataLayer.length, 4);
  assert.equal(view.localStorage.length + view.sessionStorage.length, 0);
});

for (const mode of ['browser', 'tab']) {
  test(mode + ' exclusion blocks the first hit and restores only the requested preference', t => {
    const { view, start } = browser(t);
    view.localStorage.setItem('other-preference', 'keep');
    assert.ok(setVisitMode(view, mode));
    assert.equal(visitMode(view), mode);
    assert.equal(view.sessionStorage.length, mode === 'tab' ? 1 : 0);
    start();
    quiet(view);
    assert.ok(setVisitMode(view, 'standard'));
    assert.equal(visitMode(view), 'standard');
    assert.equal(view.localStorage.getItem('other-preference'), 'keep');
    quiet(view);
  });
}

test('browser-wide exclusion cannot be silently downgraded to a single tab', t => {
  const { view } = browser(t);
  assert.ok(setVisitMode(view, 'tab'));
  assert.ok(setVisitMode(view, 'browser'));
  assert.equal(setVisitMode(view, 'tab'), false);
  assert.equal(setVisitMode(view, 'unknown'), false);
  assert.equal(visitMode(view), 'browser');
  assert.ok(setVisitMode(view, 'standard'));
  assert.equal(visitMode(view), 'standard');
});

test('blocked storage fails quietly and a failed write never reports success', t => {
  const { view, start } = browser(t);
  Object.defineProperty(view, 'localStorage', { get() { throw new Error('storage blocked'); } });
  assert.equal(visitMode(view), 'unavailable');
  assert.equal(setVisitMode(view, 'browser'), false);
  start();
  quiet(view);
  const { view: limited } = browser(t);
  Object.defineProperty(limited, 'localStorage', { value: { getItem: () => null, setItem() {} } });
  assert.equal(setVisitMode(limited, 'browser'), false);
  assert.equal(visitMode(limited), 'standard');
});

test('open tabs, history restores and pending events respect a new exclusion', t => {
  for (const event of ['storage', 'pageshow', 'visibilitychange', 'pending']) {
    const { view, start } = browser(t);
    start();
    assert.ok(setVisitMode(view, 'browser'));
    if (event === 'storage') {
      view.dispatchEvent(new view.StorageEvent('storage', { key: view.localStorage.key(0), newValue: '1' }));
    } else if (event === 'pageshow') view.dispatchEvent(new view.Event(event));
    else if (event === 'visibilitychange') view.document.dispatchEvent(new view.Event(event));
    if (event !== 'pending') assert.equal(view['ga-disable-G-GXRMNTEB3B'], true);
    assert.equal(view.vercelOptions.beforeSend({ type: 'pageview' }), null);
    assert.equal(view.ccTrack('tool_start', { tool: 'signal_audit', entry: 'audit_setup' }), false);
    view.document.querySelector('button').click();
    assert.ok(setVisitMode(view, 'standard'));
    assert.equal(view.vercelOptions.beforeSend({ type: 'pageview' }), null);
    assert.equal(view.dataLayer.length, 2);
  }
});

test('automation, development and preview traffic never boot either tracker', t => {
  for (const [url, prod, automated] of [[site, true, true], [site, false, false],
    ['https://preview.vercel.app', true, false], ['http://localhost', true, false]]) {
    const { view, start } = browser(t, url);
    Object.defineProperty(view.navigator, 'webdriver', { value: automated });
    start(prod);
    quiet(view);
  }
});

test('preferences are unlisted, untracked, and no automatic loader bypasses the gate', async () => {
  const page = await read('src/pages/analytics-preferences.astro');
  assert.match(page, /<HeadMeta [^>]*noindex/);
  assert.doesNotMatch(page, /<Analytics|<\w+Layout|googletagmanager|<form/);
  assert.doesNotMatch(await read('src/pages/sitemap.xml.ts'), /analytics-preferences/);
  assert.doesNotMatch(await read('astro.config.mjs'), /webAnalytics:\s*\{\s*enabled:\s*true/);
});
