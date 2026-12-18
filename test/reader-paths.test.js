import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { directoryTools, toolTopics } from '../src/data/toolDirectory.ts';
import { setupWriting } from '../src/lib/editorial.js';

test('topic filters include relevant guides and preserve their place in Guides',()=>{
  const dom = new JSDOM('<div data-writing-filters hidden>'+['all','tech','markets','life','guides'].map(t=>'<button data-filter="'+t+'"></button>').join('')+'</div><output id="filtercount"></output><a data-kind="tech">story</a><a data-kind="guides" data-topics="tech">bill</a><a data-kind="guides" data-topics="markets life">investing</a><a data-kind="guides" data-topics="markets">ETF</a>',{url:'https://example.invalid/insights'});
  const d=dom.window.document;
  setupWriting(d);
  for(const [key,expected] of Object.entries({tech:['story','bill'],markets:['investing','ETF'],life:['investing'],guides:['bill','investing','ETF'],all:['story','bill','investing','ETF']})){
    d.querySelector('[data-filter="'+key+'"]').click();
    assert.deepEqual([...d.querySelectorAll('[data-kind]:not([hidden])')].map(x=>x.textContent),expected);
    assert.equal(d.querySelectorAll('[aria-pressed="true"]').length,1);
  }
  dom.window.close();
});


test('each audience filter narrows the list of released tools',()=>{
  for(const topic of toolTopics){
    const results = directoryTools.filter(tool=>tool.topics.includes(topic.id));
    assert.ok(results.length > 0 && results.length < directoryTools.length, topic.label);
  }
});
