import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

test('the December 19 letter leads the archive without dropping earlier issues', async () => {
  const {
    marketsMimosasLatest, marketsMimosasDecember5, marketsMimosasNovember22,
    marketsMimosasNovember6, marketsMimosasOctober24,
    marketsMimosasOctober11, marketsMimosasSeptember27, writing, newsletter,
  } = await import('../src/data/siteContent.ts');
  const issues = writing.filter(item => item.topic === 'Markets & Mimosas');
  assert.deepEqual(issues.slice(0, 4), [
    marketsMimosasLatest, marketsMimosasDecember5, marketsMimosasNovember22, marketsMimosasNovember6,
  ]);
  assert.equal(new Set(issues.map(item => item.href)).size, issues.length);
  assert.equal(marketsMimosasLatest.title, 'The $13.8 Billion Reservation');
  assert.equal(marketsMimosasLatest.date, 'December 19, 2026');
  assert.equal(marketsMimosasLatest.href, 'https://cloudandcapital.substack.com/p/the-138-billion-reservation');
  assert.equal(marketsMimosasLatest.description, 'You could get every dollar of your deposit back from Micron and still wind up with more chips than you need.');
  assert.equal(marketsMimosasNovember22.date, 'November 22, 2026');
  assert.equal(marketsMimosasNovember22.href, 'https://cloudandcapital.substack.com/p/record-quarter-record-ipo-very-red');
  assert.equal(marketsMimosasDecember5.title, 'How can a stock be up 3% on a Sunday?');
  // Substack published the letter on December 5. The Sunday session it covers is December 6.
  assert.equal(marketsMimosasDecember5.date, 'December 5, 2026');
  assert.equal(marketsMimosasDecember5.href, 'https://cloudandcapital.substack.com/p/how-can-a-stock-be-up-3-on-a-sunday');
  assert.equal(marketsMimosasDecember5.description, 'What Sunday-night stock prices can tell you and what still counts as the official close.');
  assert.equal(newsletter.latestIssueHref, marketsMimosasLatest.href);
  assert.equal(marketsMimosasNovember6.date, 'November 6, 2026');
  assert.equal(marketsMimosasNovember6.href, 'https://cloudandcapital.substack.com/p/were-so-back-its-so-over-wait-the');
  assert.ok(writing.includes(marketsMimosasNovember6));
  assert.equal(marketsMimosasOctober24.date, 'October 24, 2026');
  assert.equal(marketsMimosasOctober24.href, 'https://cloudandcapital.substack.com/p/oil-went-up-gold-went-down-everybody');
  assert.ok(writing.includes(marketsMimosasOctober24));
  assert.equal(marketsMimosasOctober11.date, 'October 11, 2026');
  assert.equal(marketsMimosasOctober11.href, 'https://cloudandcapital.substack.com/p/the-ai-memory-boom-is-making-fortunes');
  assert.ok(writing.includes(marketsMimosasOctober11));
  assert.equal(marketsMimosasSeptember27.date, 'September 27, 2026');
  assert.equal(marketsMimosasSeptember27.href, 'https://cloudandcapital.substack.com/p/the-nasdaq-hit-a-record-your-account');
  assert.ok(writing.includes(marketsMimosasSeptember27));
  assert.ok(writing.includes(marketsMimosasLatest));
  await access(new URL(`public${marketsMimosasLatest.image}`, root));
});


test('homepage curates technology, markets and personal writing while retaining the archive', async () => {
  const { homepageWriting, writing, writingFeatured, marketsMimosasLatest,
    marketsMimosasOctober11, marketsMimosasSeptember27, featuredWriting, personalWriting } =
    await import('../src/data/siteContent.ts');
  assert.deepEqual(homepageWriting.map(article => article.href),
    [writingFeatured.href, marketsMimosasLatest.href, personalWriting.href]);
  assert.deepEqual(homepageWriting.map(article => article.label),
    ['Technology & costs', 'Markets & Mimosas', 'Personal article']);
  assert.equal(personalWriting.href, 'https://cloudandcapital.substack.com/p/id-like-a-say-in-this-actually');
  assert.equal(personalWriting.date, undefined);
  for (const article of [featuredWriting, marketsMimosasOctober11, marketsMimosasSeptember27, personalWriting]) {
    assert.ok(writing.includes(article));
  }
  await access(new URL(`public${personalWriting.archiveImage}`, root));
});

test('Substack introductions, archives and subscriptions have distinct direct destinations', async () => {
  const { newsletter, footerLinks } = await import('../src/data/siteContent.ts');
  const origin = 'https://cloudandcapital.substack.com';
  assert.equal(newsletter.aboutHref, origin + '/about');
  assert.equal(footerLinks.find(link => link.label === 'Substack').href, newsletter.aboutHref);
  assert.equal(newsletter.archiveHref, origin + '/archive');
  assert.equal(newsletter.subscribeHref, origin + '/subscribe');
});
