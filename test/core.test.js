// Smoke test of extension/core.js against a mocked X page (no network, no X).
const vm = require('vm'), fs = require('fs'), assert = require('assert');
function run(url, opts = {}) {
  const calls = { push: [], events: [], timers: [] };
  const state = { featureSwitch: { defaultConfig: {}, user: { config: {} } },
    entities: { tweets: { entities: { '111': { user: 'u1' } } }, users: { entities: { u1: { screen_name: 'alice' } } } } };
  const el = () => ({ style: {}, append() {}, remove() {}, setAttribute() {}, hidden: false });
  const root = { __reactContainer$x: { memoizedProps: { store: { getState: () => state } } } };
  const u = new URL(url);
  const win = { location: { pathname: u.pathname, search: u.search }, innerHeight: 800,
    history: { pushState: (a, b, p) => calls.push.push(p) },
    dispatchEvent: (e) => calls.events.push(e.type), addEventListener() {},
    Event: class { constructor(t) { this.type = t; } }, PopStateEvent: class { constructor(t) { this.type = t; } },
    Screen: function () {}, URLSearchParams, setInterval: (f) => { calls.timers.push(f); return calls.timers.length; }, clearInterval() {}, setTimeout: (f) => f(), ...opts.extra };
  Object.defineProperty(win.Screen.prototype, 'width', { configurable: true, get() { return 1920; } });
  win.window = win;
  win.document = { getElementById: () => root, createElement: el, documentElement: { append() {} }, querySelectorAll: () => [], querySelector: () => null };
  win.location.assign = () => {};
  vm.createContext(win);
  Object.assign(win, { Object, Array, Date, Event: win.Event });
  vm.runInContext(fs.readFileSync(__dirname + '/../extension/core.js', 'utf8'), win);
  return { win, calls, state };
}
// 1. button path on a status page
let t = run('https://x.com/alice/status/111');
t.win.__xas.fromPage();
assert.deepStrictEqual(t.calls.push, ['/alice/status/111/mediaViewer?currentTweet=111&currentTweetUser=alice']);
assert.strictEqual(t.state.featureSwitch.user.config.explore_relaunch_enable_immersive_web.value, true);
assert.strictEqual(t.state.entities.tweets.entities['111'], undefined);
assert.deepStrictEqual(t.calls.events, ['resize', 'popstate']);
// 2. launch via ?xas= with /i/ link: username comes from X's cache
t = run('https://x.com/i/status/111?xas=111');
assert.deepStrictEqual(t.calls.push, []);
t.calls.timers.forEach((f) => f());
assert.deepStrictEqual(t.calls.push, ['/alice/status/111/mediaViewer?currentTweet=111&currentTweetUser=alice']);
// 3. bookmarklet mode
t = run('https://x.com/alice/status/111', { extra: { __xasNow: 1 } });
assert.strictEqual(t.calls.push.length, 1);
console.log('core ok');
