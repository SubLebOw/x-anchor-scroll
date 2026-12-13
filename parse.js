// Turns whatever the user pasted into { id, user, url }.  Works in browser (window.XAS) and node (module.exports).
(function (root) {
  function parse(input) {
    var s = String(input || '').trim();
    if (!s) return null;
    var id = null, user = null, m;
    if (/^\d{5,25}$/.test(s)) {
      id = s;
    } else {
      m = s.match(/(?:^|[\/.])(?:x|twitter|fxtwitter|vxtwitter|fixupx|fixvx|mobile\.twitter)\.com\/(?:i\/(?:web\/)?|([A-Za-z0-9_]{1,15})\/)status(?:es)?\/(\d{5,25})/i);
      if (!m) m = s.match(/\/(?:([A-Za-z0-9_]{1,15})|i(?:\/web)?)\/status(?:es)?\/(\d{5,25})/i);
      if (!m) return null;
      user = m[1] && m[1].toLowerCase() !== 'i' && m[1].toLowerCase() !== 'web' ? m[1] : null;
      id = m[2];
    }
    return { id: id, user: user, url: 'https://x.com/' + (user || 'i') + '/status/' + id + '?xas=' + id };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = parse;
  else root.XAS_parse = parse;
})(typeof window !== 'undefined' ? window : this);
