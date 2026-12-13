# X Anchor Scroll

Paste an X video post link → open X's own vertical (TikTok/Reels-style) video feed, anchored on that video.

Live page: https://sublebow.github.io/x-anchor-scroll/

- `index.html` + `parse.js`: the page (extracts the post ID from x.com / twitter.com links and opens `https://x.com/<user>/status/<id>?xas=<id>`).
- `extension/`: tiny Manifest V3 extension (also served as `x-anchor-scroll-extension.zip`). When x.com loads with `?xas=<id>`, it waits for the post to load, turns on X's hidden `explore_relaunch_enable_immersive_web` switch, and navigates to `/<user>/status/<id>/mediaViewer`. Also adds a **Scroll from here** button, ↑/↓ keys, arrows, pause and volume.
- `bookmarklet.txt`: the same core as a bookmarklet (no install).
- `build.sh` regenerates the zip and bookmarklet. `node test/parse.test.js` tests link parsing.

Relies on X's internal code, so it can break when X changes its site. Needs you to be logged in to x.com. No credentials or API keys are used.

Credit: based on [X Scroll Mode](https://github.com/maiki74/x-scroll-mode) by maiki74, MIT licence (see LICENSE).
