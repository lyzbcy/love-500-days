#!/bin/bash
# 重新生成中文字体子集（更新 content.ts 后运行，防止新增文字缺字）
# 依赖: python3 + fonttools (pip3 install fonttools)；完整字体在 /tmp/font-full.ttf
set -e
cd "$(dirname "$0")/.."
python3 - <<'PY'
import glob
chars = set()
for f in glob.glob('src/**/*.*', recursive=True) + ['index.html']:
    try: chars |= set(open(f, encoding='utf-8').read())
    except Exception: pass
chars |= set('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .,:;!?()[]{}<>/\\-_"+=%$#@&*~`|^·—…♥❤☆★♪♡。？！，、；：「」『』（）《》')
open('/tmp/subset_chars.txt','w',encoding='utf-8').write(''.join(sorted(c for c in chars if ord(c) >= 0x20)))
PY
SRC="${1:-/tmp/font-full.ttf}"
python3 -m fontTools.subset "$SRC" --text-file=/tmp/subset_chars.txt \
  --output-file=public/fonts/LXGWWenKai-Subset.ttf --no-hinting --desubroutinize
ls -lh public/fonts/LXGWWenKai-Subset.ttf
