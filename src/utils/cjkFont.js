// CJK-capable handwriting-style font for troika <Text>.
// CabinSketch/RubikScribble only cover Latin glyphs; troika has no automatic
// glyph fallback, so any Chinese text rendered with them becomes tofu.
// LXGW WenKai (OFL) covers CJK + Latin in a handwriting style.
// NOTE: 使用的是按当前站点字符集子集化的版本（scripts/subset-font.sh 生成）。
//       更新 content.ts 新增文字后需重跑该脚本，否则新字符会缺字。
export const CJK_FONT_URL = './fonts/LXGWWenKai-Subset.ttf';
