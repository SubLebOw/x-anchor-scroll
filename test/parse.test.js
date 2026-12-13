const parse = require('../parse.js');
const assert = require('assert');
const cases = [
 ['https://x.com/jack/status/20', null],
 ['https://x.com/elonmusk/status/1700000000000000001', ['elonmusk','1700000000000000001']],
 ['https://twitter.com/elonmusk/status/1700000000000000001', ['elonmusk','1700000000000000001']],
 ['https://x.com/elonmusk/status/1700000000000000001/video/1', ['elonmusk','1700000000000000001']],
 ['https://twitter.com/Some_User/status/1700000000000000001/video/2?s=20&t=abc', ['Some_User','1700000000000000001']],
 ['https://x.com/elonmusk/status/1700000000000000001?s=46', ['elonmusk','1700000000000000001']],
 ['  https://mobile.twitter.com/a/status/1700000000000000001#x ', ['a','1700000000000000001']],
 ['x.com/a/status/1700000000000000001', ['a','1700000000000000001']],
 ['https://x.com/i/status/1700000000000000001', [null,'1700000000000000001']],
 ['https://x.com/i/web/status/1700000000000000001', [null,'1700000000000000001']],
 ['https://fxtwitter.com/a/status/1700000000000000001', ['a','1700000000000000001']],
 ['https://x.com/a/mediaViewer', null],
 ['1700000000000000001', [null,'1700000000000000001']],
 ['hello', null], ['', null],
];
for (const [i, exp] of cases) {
  const r = parse(i);
  if (!exp) assert.strictEqual(r, null, i);
  else { assert(r, i); assert.strictEqual(r.user, exp[0], i); assert.strictEqual(r.id, exp[1], i); assert(r.url.startsWith('https://x.com/') && r.url.endsWith('?xas=' + exp[1]), i); }
}
console.log('ok', cases.length, 'cases');
