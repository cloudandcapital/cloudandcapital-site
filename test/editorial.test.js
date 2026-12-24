import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { setupCalculators, setupNavigation, setupWriting } from '../src/lib/editorial.js';
import { mainLinks, spaceXStory } from '../src/data/editorial.ts';

const read = path => readFile(new URL('../src/'+path,import.meta.url),'utf8');
const usd = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
async function calculators(t) {
  const [home, tools] = await Promise.all([read('pages/index.astro'),read('components/HomepageTools.astro')]);
  const dom = new JSDOM(home.slice(home.indexOf('<main')).replace('<HomepageTools />',tools));
  t.after(()=>dom.window.close());
  const d = dom.window.document;
  const byId = id=>d.getElementById(id);
  setupCalculators(d);
  return {
    set(id,n) {
      byId(id).value=String(n);
      byId(id).dispatchEvent(new dom.window.Event('input'));
    },
    text: id=>byId(id).textContent,
    click: id=>byId(id).click(),
    byId
  };
}
test('AI comparison includes half hours, break-even, zero hours and reset', async t=>{
  const {text,set,click,byId}=await calculators(t);
  assert.equal(text('net'),'$110');
  assert.equal(byId('saved').disabled,false);
  set('time',.5);
  assert.equal(text('net'),'$25');
  assert.equal(text('direction'),'Net savings');
  set('rate',80);
  assert.equal(text('direction'),'Break-even');
  set('time',0);
  assert.equal(text('net'),'$40');
  set('saved',0);
  assert.equal(text('net'),'$0');
  click('reset');
  assert.equal(text('net'),'$110');
});
test('switching example matches the published assumptions and changes when staff costs are included', async t=>{
  const {text,set,click}=await calculators(t);
  assert.equal(text('stayCost'),'$78,300');
  assert.equal(text('switchCost'),'$35,000');
  assert.equal(text('savings'),'$43,300/mo');
  assert.match(text('payback'),/3\.2 months/);
  assert.match(text('year'),/\$379,600 less/);
  set('extra',10000);
  assert.equal(text('savings'),'$33,300/mo');
  assert.match(text('payback'),/4\.2 months/);
  click('caseReset');
  assert.equal(text('savings'),'$43,300/mo');
});
test('150 scenarios price a move only once and handle ties, no payback and negative savings', async t=>{
  const {text,set}=await calculators(t);
  for(const cleanup of [0,100,21700,50000,64900,65000])
    for(const move of [0,5000,140000,180000,350000])
      for(const extra of [0,100,3300,43300,50000]) {
        set('cleanup',cleanup);set('move',move);set('extra',extra);
        const monthly=65000-cleanup-extra;
        const year=12*monthly-move;
        assert.equal(text('savings'),usd(Math.abs(monthly))+'/mo');
        assert.equal(text('savingsLabel'), monthly>0?'Switching saves':monthly<0?'Staying saves':'Monthly difference');
        assert.equal(text('payback').includes('pays for itself'),monthly>0&&move>0);
        assert.ok(text('year').includes(year ? usd(Math.abs(year))+(year>0?' less':' more') : 'break even'));
        assert.doesNotMatch(text('verdict'),/NaN|Infinity|undefined/);
      }
});
test('the mobile menu closes on Escape, resizing, and navigation with no duplicate listeners', t=>{
  const dom = new JSDOM('<header class="sitehead"><button class="toggle" hidden></button><nav id="nav"><a href="#part">Go</a></nav></header><main id="part"></main>');
  t.after(()=>dom.window.close());
  const w=dom.window,d=w.document;
  let resized;
  w.matchMedia=()=>({addEventListener:(_,f)=>{resized=f;}});
  setupNavigation(d);setupNavigation(d);
  const button=d.querySelector('button');
  button.click();
  assert.equal(button.getAttribute('aria-expanded'),'true');
  d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));
  assert.equal(d.activeElement,button);
  assert.equal(button.getAttribute('aria-expanded'),'false');
  button.click();resized();
  assert.equal(button.getAttribute('aria-expanded'),'false');
  button.click();d.querySelector('a').click();
  assert.equal(button.getAttribute('aria-expanded'),'false');
});
test('current and legacy service anchors reveal the correct offer', t=>{
  const dom=new JSDOM('<header class="sitehead"><button class="toggle"></button><nav id="nav"></nav></header><div><details id="technology-cost-review" data-offer open></details></div><div><span id="workflow-projects"></span><details id="workflow-review" data-offer></details></div>', {url:'https://preview.invalid/services#workflow-projects'});
  const w=dom.window,d=w.document;
  t.after(()=>w.close());
  w.matchMedia=()=>({});
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  setupNavigation(d);
  assert.equal(d.querySelector('details[open]').id,'workflow-review');
  w.history.replaceState(null,'','#technology-cost-review');
  w.dispatchEvent(new w.Event('hashchange'));
  assert.equal(d.querySelector('details[open]').id,'technology-cost-review');
});
test('writing categories keep a single pressed filter and reset on resource deep links',t=>{
  const dom=new JSDOM('<div data-writing-filters hidden><button data-filter="all"></button><button data-filter="tech"></button></div><div id="filtercount"></div><a data-kind="tech"></a><a data-kind="guides"></a>', {url:'https://preview.invalid/insights'});
  const d=dom.window.document;
  t.after(()=>dom.window.close());
  setupWriting(d);d.querySelector('[data-filter=tech]').click();
  assert.equal(d.querySelectorAll('[aria-pressed=true]').length,1);
  assert.equal(d.getElementById('filtercount').textContent,'1 article shown');
  assert.ok(d.querySelector('[data-kind=guides]').hidden);
  dom.window.history.replaceState(null,'','#resources');
  dom.window.dispatchEvent(new dom.window.Event('hashchange'));
  assert.equal(d.querySelectorAll('[data-kind][hidden]').length,0);
});
test('the footer centers all rows on all widths and review controls stay out of production',async ()=>{
  const style=await read('styles/editorial.css');
  const layout=await read('layouts/EditorialLayout.astro');
  assert.match(style,/footer\.footer\{[^}]*align-items:center;justify-content:center/);
  assert.match(style,/footer\.footer nav\{[^}]*justify-content:center;flex-wrap:wrap/);
  const home=await read('pages/index.astro');
  assert.match(home,/I read the fine print<br>so you don’t have to\.<\/h3>/);
  assert.doesNotMatch(home,/href="#footnote"|class="star"|And yet here you are|Back to the letter/);
  assert.ok(layout.includes('href="/#contact"'));
  assert.doesNotMatch(layout+style,/previewSize|review-phone|data:font/);
  for (const component of ['HeadMeta','Analytics','ColorModeToggle'])assert.ok(layout.includes('<'+component));
});
test('all main navigation destinations have sitemap entries and the old homepage anchors survive',async ()=>{
  const sitemap=await read('pages/sitemap.xml.ts');
  const home=(await read('pages/index.astro'))+(await read('components/HomepageTools.astro'));
  for(const link of mainLinks)assert.ok(sitemap.includes("'"+link.href+"'"),link.href);
  for(const anchor of ['about','services','writing','tools','instagram','credentials','contact','comparison','footnote','sunday-letter'])assert.ok(home.includes('id="'+anchor+'"'),anchor);
});

test('About clips the portrait independently of the framed dog photo',async ()=>{
  const about=await read('pages/about.astro'), css=await read('styles/editorial.css');
  const d=new JSDOM(about).window.document;
  const portrait=d.querySelector('.album img.album-portrait');
  assert.equal(portrait.alt,'Diana Molski');
  assert.match(portrait.nextElementSibling.alt,/Myszka/);
  const rule=css.match(/\.album \.album-portrait\{([^}]+)\}/)?.[1] || '';
  assert.match(rule,/aspect-ratio:1;/);
  assert.match(rule,/clip-path:circle\(/);
  assert.match(rule,/border:0;/);
  assert.match(rule,/box-shadow:none/);
  assert.match(css,/\.album img\+img\{[^}]*border:clamp/);
});

test('The homepage introduces Diana with a credential link and preloads only its own illustration', async t=>{
  const [home,layout,css,about]=await Promise.all([
    read('pages/index.astro'),read('layouts/EditorialLayout.astro'),read('styles/editorial.css'),read('pages/about.astro')
  ]);
  const dom=new JSDOM(home);
  t.after(()=>dom.window.close());
  const intro=dom.window.document.querySelector('.hero .introduction');
  assert.equal(intro.querySelector('img').getAttribute('src'),'/editorial/photos/diana-molski-portrait.webp');
  assert.equal(intro.querySelector('p').textContent,'Hi, I’m Diana Molski.');
  assert.equal(intro.querySelector('a').getAttribute('href'),'/about#credentials');
  assert.equal(intro.querySelector('a').textContent,'FinOps Certified Practitioner');
  assert.match(about,/<details id="credentials">[\s\S]*?<li>FinOps Certified Practitioner<\/li>/);
  assert.ok(layout.includes('isHome && <link rel="preload" href="/editorial/art/diana-receipt.webp"'));
  assert.match(css,/\.hero \.diana\{[^}]*diana-receipt\.webp/);
  assert.doesNotMatch(css,/diana-b\.webp/);
});

test('The opening links straight to services and the fictional bill increase, with tools and writing still available',async t=>{
  const [home,examples]=await Promise.all([read('pages/index.astro'),read('pages/services/examples.astro')]);
  const dom=new JSDOM(home),sample=new JSDOM(examples);
  t.after(()=>{dom.window.close();sample.window.close()});
  const d=dom.window.document;
  const links=[...d.querySelectorAll('.hero-note .actions a')];
  assert.deepEqual(links.map(a=>a.getAttribute('href')),['/services','/services/examples#cost']);
  assert.equal(links[0].textContent,'Work with me');
  assert.equal(links[1].firstChild.textContent,'Sample cost review');
  assert.equal(links[1].textContent,'Sample cost review of a $9,000 bill increase');
  assert.match(sample.window.document.querySelector('#cost').textContent,/fictional/i);
  assert.ok(d.querySelector('.hero-note p a[href="/tools"]'));
  assert.ok(d.querySelector('#writing a[href="{investigation.href}"]'));
});

test('The cost review starts with both monthly totals and leads to the inquiry before either guide',async t=>{
  const example=new JSDOM(await read('pages/services/examples.astro'));
  const services=new JSDOM(await read('pages/services.astro'));
  t.after(()=>{example.window.close();services.window.close()});
  const cost=example.window.document.querySelector('#cost');
  const summary=cost.querySelector('.reading-note');
  assert.ok(summary.compareDocumentPosition(cost.querySelector('table')) & example.window.Node.DOCUMENT_POSITION_FOLLOWING);
  assert.equal(summary.querySelector('strong').textContent,'{money(totals[0])} to {money(totals[2])}');
  assert.deepEqual([...cost.querySelectorAll('a')].map(a=>a.getAttribute('href')),
    ['/services#inquiry','/insights/using-cloud-cost-guard','/insights/using-ai-cost-lens']);
  assert.ok(services.window.document.querySelector('#inquiry a[href^="mailto:"]'));
});

test('The SpaceX story appears in Life & money without replacing the homepage investigation',async ()=>{
  const archive=await read('pages/insights/index.astro');
  assert.match(archive,/\.\.\.spaceXStory,\s*kind:'life'/);
  assert.equal(spaceXStory.href,'https://cloudandcapital.substack.com/p/my-kid-got-2-shares-of-spacex-where');
  assert.equal(spaceXStory.title,'My Kid Got 2 Shares of SpaceX. Where Should I Put the Next $100?');
  assert.ok((await read('pages/index.astro')).includes('href={investigation.href}'));
});

test('Work with me has its own café artwork and keeps both ways to get started',async t=>{
  const dom=new JSDOM(await read('pages/services.astro'));
  t.after(()=>dom.window.close());
  const cover=dom.window.document.querySelector('#work .cover');
  const art=cover.querySelector('img.review-art');
  assert.equal(art.getAttribute('src'),'/editorial/art/review-over-coffee.webp');
  assert.equal(art.width/art.height,4/3);
  assert.ok(art.alt && !cover.querySelector('.diana'));
  assert.deepEqual([...cover.querySelectorAll('a')].map(a=>a.getAttribute('href')),['#inquiry','/services/examples']);
});

test('Home pairs Diana’s portrait with the South Bay pier and keeps a self-contained newsletter headline',async ()=>{
  const home=await read('pages/index.astro');
  const doc=new JSDOM(home).window.document;
  const photos=[...doc.querySelectorAll('.about-home .photos img')];
  assert.deepEqual(photos.map(img=>img.getAttribute('src')),['/images/south-bay-sunset-about.webp','/editorial/photos/diana-laughing.webp']);
  for(const img of photos){
    assert.ok(img.width>=900 && img.height>=600 && img.alt);
    assert.equal(img.getAttribute('loading'),'lazy');
  }
  assert.ok(doc.querySelector('#sunday-letter #footnote'));
  assert.doesNotMatch(home,/and yet here you are|href="#footnote"|I also emailed a water company/i);
});
test('About leads to the cost example and the tracker links to both the guide and worksheet', async ()=>{
  const about=new JSDOM(await read('pages/about.astro')).window.document;
  const tracker=new JSDOM(await read('components/RenewalTracker.astro')).window.document;
  assert.ok(about.querySelector('.about-list a[href="/services/examples#cost"]'));
  for(const path of ['/insights/using-the-renewal-tracker','/resources/software-renewal']){
    assert.ok(tracker.querySelector('.rt-footer a[href="'+path+'"]'));
  }
});
