#!/bin/bash
# src/ -> dist/index.html (three.js from a CDN) . Usage: tools/build.sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p dist
cat src/*.html src/*.js > dist/index.html
# data/*.js (baked models and pictures, one global each) goes into its own script before the game
{ echo '<script>'; cat data/*.js 2>/dev/null || true; echo '</script>'; } > dist/data.part
python3 - <<'P'
import subprocess
s=open('dist/index.html').read()
js=s.rsplit('<script>',1)[1].split('</script>')[0]
subprocess.run(['node','--check','-'],input=js,text=True,check=True)
s=s.replace('<!--THREE-->','<script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js" onerror="document.getElementById(\'loadT\').textContent=\'The 3D engine did not load. Check your connection and reload.\'"></script>')
import os
d=open('dist/data.part').read();os.remove('dist/data.part')
i=s.rindex('<script>');s=s[:i]+(d if len(d)>30 else '')+s[i:]
open('dist/index.html','w').write(s)
print('built',len(s)//1024,'KB')
P
