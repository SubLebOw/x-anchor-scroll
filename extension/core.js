// X Anchor Scroll core. Runs in the page's own JS world (needs X's internal state).
// Used by the extension (auto-runs) and by the bookmarklet (index.html wraps this file).
// Based on X Scroll Mode by maiki74 (MIT) https://github.com/maiki74/x-scroll-mode
// v1.1: X's rebuilt Dec 2026 web client has no Redux store; open mediaViewer with ?source= instead.
(function () {
  if (window.__xas) return window.__xas.fromPage();
  const FLAG = 'explore_relaunch_enable_immersive_web';
  const launch = new URLSearchParams(location.search).get('xas'); // set by the web page: ?xas=
  const inViewer = () => /\/mediaViewer$/i.test(location.pathname);
  // X rebuilt web (2026-12): no Redux; viewer works on desktop without feature switches.
  const rebuiltClient = () =>
    !!document.querySelector('script[src*="/x-web/"], [data-immersive-viewer]');
  const feedSel =
    '[data-testid="vss-scroll-view"], [data-immersive-viewer] .snap-y.overflow-y-auto';

  // X bounces the feed back to the normal post on wide screens: pretend to be a phone while the feed is open.
  const realWidth = Object.getOwnPropertyDescriptor(Screen.prototype, 'width').get;
  Object.defineProperty(Screen.prototype, 'width', {
    configurable: true,
    get() { return inViewer() ? 400 : realWidth.call(this); },
  });

  function findStore() {
    if (document.querySelector('[data-immersive-viewer]')) return null;
    const root = document.getElementById('react-root');
    const key = root && Object.keys(root).find((k) => k.startsWith('__reactContainer'));
    const stack = [key ? root[key] : root?._reactRootContainer?._internalRoot?.current];
    for (let n = 0; stack.length && n < 5000; n++) {
      const f = stack.pop();
      if (!f) continue;
      if (f.memoizedProps?.store?.getState) return f.memoizedProps.store;
      stack.push(f.sibling, f.child);
    }
  }

  // username for a post id, from X's cache (so links without a username work)
  function userFor(state, id) {
    const t = state?.entities?.tweets?.entities?.[id];
    const uid = t?.user ?? t?.user_id_str;
    const u = state?.entities?.users?.entities?.[uid];
    return u?.screen_name;
  }

  function viewerPath(user, id, withSource) {
    let q = 'currentTweet=' + id + '&currentTweetUser=' + user;
    if (withSource) q += '&source=tweet'; // rebuilt: related/algorithmic feed (not profile/me)
    return '/' + user + '/status/' + id + '/mediaViewer?' + q;
  }

  function openFeed(user, id) {
    const state = findStore()?.getState();
    user = user && user !== 'i' ? user : userFor(state, id) || 'i';

    if (state) {
      // Classic client: flip the hidden switch, clear cache, soft-navigate.
      state.featureSwitch.defaultConfig[FLAG] = state.featureSwitch.user.config[FLAG] = { value: true };
      delete state.entities?.tweets?.entities?.[id];
      history.pushState({}, '', viewerPath(user, id, false));
      dispatchEvent(new Event('resize'));
      dispatchEvent(new PopStateEvent('popstate'));
      return true;
    }

    // Rebuilt client (or store not ready): hard-navigate into the viewer.
    // Viewer works without switches; ?source= picks the feed type.
    location.assign(viewerPath(user, id, true));
    return true;
  }

  // the post to start from: the one you are on, else the video nearest the middle of the screen
  function pickPost() {
    const here = location.pathname.match(/^\/(\w+)\/status\/(\d+)/);
    if (here) return { user: here[1], id: here[2] };
    const mid = innerHeight / 2;
    const dist = (v) => { const r = v.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - mid); };
    const video = [...document.querySelectorAll('article [data-testid="videoPlayer"], article video')].sort((a, b) => dist(a) - dist(b))[0];
    const m = [...(video?.closest('article')?.querySelectorAll('a[href*="/status/"]') ?? [])]
      .map((a) => a.getAttribute('href').match(/^\/(\w+)\/status\/(\d+)/)).find(Boolean);
    return m && { user: m[1], id: m[2] };
  }

  const toast = (text) => {
    const t = document.createElement('div');
    t.textContent = text;
    t.style.cssText = 'position:fixed;left:50%;top:20px;transform:translateX(-50%);z-index:999999;padding:10px 16px;border-radius:12px;background:#111;color:#fff;font:14px sans-serif;border:1px solid #444';
    document.documentElement.append(t);
    setTimeout(() => t.remove(), 3500);
  };

  function fromPage() {
    const p = pickPost();
    if (!p) return toast('Anchor Scroll: no video found on this page');
    if (!openFeed(p.user, p.id)) toast('Anchor Scroll: X is still loading, try again');
  }

  // opened from the web page (?xas=): wait for X to load the post, then jump into the feed
  if (launch && /^\d+$/.test(launch) && !window.__xasNow) {
    const started = Date.now();
    const iv = setInterval(() => {
      if (Date.now() - started > 30000) {
        clearInterval(iv);
        return toast('Anchor Scroll: could not start (is the post a video? are you logged in?)');
      }
      // Rebuilt: no tweet cache in Redux — open once the path or rebuilt markers are there.
      if (rebuiltClient() || document.getElementById('react-root')) {
        const state = findStore()?.getState?.();
        const readyClassic = state?.entities?.tweets?.entities?.[launch];
        const readyRebuilt = rebuiltClient() || (Date.now() - started > 1200 && !state);
        if (!readyClassic && !readyRebuilt) return;
        clearInterval(iv);
        const m = location.pathname.match(/^\/(\w+)\/status\//);
        setTimeout(() => {
          if (!openFeed(m && m[1], launch)) toast('Anchor Scroll: X is still loading, use the button');
        }, 400);
      }
    }, 300);
  }

  // ---- extras: button, arrows, keys, volume ----
  const btn = document.createElement('button');
  btn.textContent = '▶ Scroll from here';
  btn.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:99999;padding:10px 16px;border:0;border-radius:999px;background:#1d9bf0;color:#fff;font:bold 14px sans-serif;cursor:pointer';
  btn.onclick = fromPage;

  const step = (dir) => {
    const feed = document.querySelector(feedSel);
    feed?.scrollBy({ top: dir * feed.clientHeight, behavior: 'smooth' });
  };
  const currentVideo = () => {
    const mid = innerHeight / 2;
    return [...document.querySelectorAll(feedSel + ' video')].find((v) => {
      const r = v.getBoundingClientRect();
      return r.top <= mid && r.bottom >= mid;
    });
  };
  const togglePlay = () => { const v = currentVideo(); if (v) v.paused ? v.play() : v.pause(); };

  addEventListener('keydown', (e) => {
    if (!inViewer() || e.target.matches('input, textarea, [contenteditable]')) return;
    const dir = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (dir) { e.preventDefault(); step(dir); }
    else if (e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); togglePlay(); }
  }, true);
  addEventListener('click', (e) => {
    if (!inViewer() || e.target.closest('button, a, input, [role="button"], [role="slider"], [role="link"]')) return;
    if (e.target.closest('[data-testid="videoComponent"], [data-testid="videoPlayer"], [data-immersive-viewer]')) togglePlay();
  });

  const arrows = document.createElement('div');
  arrows.hidden = true;
  arrows.style.cssText = 'position:fixed;right:80px;top:80px;z-index:99999';
  for (const [label, name, dir] of [['▲', 'Previous video', -1], ['▼', 'Next video', 1]]) {
    const b = document.createElement('button');
    b.textContent = label; b.title = name; b.setAttribute('aria-label', name);
    b.style.cssText = 'display:block;width:44px;height:44px;margin:8px 0;border:0;border-radius:50%;background:rgba(255,255,255,.2);color:#fff;font-size:18px;cursor:pointer';
    b.onclick = () => step(dir);
    arrows.append(b);
  }
  let volume = null;
  const applyVolume = (v) => {
    if (volume === null || !v.closest(feedSel)) return;
    if (v.volume !== volume) v.volume = volume;
  };
  const slider = document.createElement('input');
  slider.type = 'range'; slider.min = 0.05; slider.max = 1; slider.step = 0.05; slider.value = 1;
  slider.title = 'Volume'; slider.setAttribute('aria-label', 'Volume');
  slider.style.cssText = 'display:block;height:110px;margin:12px auto 0;writing-mode:vertical-lr;direction:rtl;cursor:pointer';
  slider.oninput = () => { volume = Number(slider.value); document.querySelectorAll(feedSel + ' video').forEach(applyVolume); };
  arrows.append(slider);
  addEventListener('play', (e) => applyVolume(e.target), true);

  const mount = () => document.documentElement.append(btn, arrows);
  document.documentElement ? mount() : addEventListener('DOMContentLoaded', mount);
  setInterval(() => { btn.hidden = inViewer(); arrows.hidden = !inViewer(); }, 500);

  window.__xas = { fromPage };
  if (window.__xasNow) fromPage();
  return window.__xas;
})();
