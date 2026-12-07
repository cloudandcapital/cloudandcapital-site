import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

test('latest issue advances to December 6 while retaining the earlier issues in the archive', async () => {
  const {
    marketsMimosasLatest, marketsMimosasNovember6, marketsMimosasOctober24,
    marketsMimosasOctober11, marketsMimosasSeptember27, writing, newsletter,
  } = await import('../src/data/siteContent.ts');
  assert.equal(marketsMimosasLatest.title, 'How can a stock be up 3% on a Sunday?');
  assert.equal(marketsMimosasLatest.date, 'December 6, 2026');
  assert.equal(marketsMimosasLatest.href, 'https://cloudandcapital.substack.com/p/how-can-a-stock-be-up-3-on-a-sunday');
  assert.equal(marketsMimosasLatest.description, 'What Sunday-night stock prices can tell you and what still counts as the official close.');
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
