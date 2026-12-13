#!/bin/sh
# Regenerates bookmarklet.txt and x-anchor-scroll-extension.zip from extension/. Needs node (npx esbuild) and python3.
set -e
cd "$(dirname "$0")"
npx --yes esbuild extension/core.js --minify --legal-comments=none > /tmp/core.min.js
printf 'javascript:' > bookmarklet.txt
node -e "const s=require('fs').readFileSync('/tmp/core.min.js','utf8').trim();process.stdout.write(encodeURIComponent('window.__xasNow=1;'+s))" >> bookmarklet.txt
python3 - <<'PY'
import zipfile
with zipfile.ZipFile('x-anchor-scroll-extension.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in ['manifest.json','core.js']:
        z.write('extension/'+f,'x-anchor-scroll/'+f)
    z.write('LICENSE','x-anchor-scroll/LICENSE')
PY
