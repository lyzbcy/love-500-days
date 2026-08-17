// 构建前运行：读取 CHANGELOG.md 顶部小节，生成 public/version.json
// 版本号 = 日期 + git 短 hash，每次部署自动变化，用于客户端缓存检测。
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

let sha = 'nogit';
try { sha = execSync('git rev-parse --short HEAD').toString().trim(); } catch {}

const raw = readFileSync('CHANGELOG.md', 'utf-8');
// 取第一个 "## " 小节
const start = raw.indexOf('## ');
const end = raw.indexOf('\n## ', start + 1);
const section = (end > 0 ? raw.slice(start, end) : raw.slice(start)).trim();
const lines = section.split('\n');
const title = lines[0].replace(/^##\s*/, '');
const changelog = lines.slice(1).map(l => l.replace(/^-\s*/, '').trim()).filter(Boolean);
const date = (title.match(/\d{4}-\d{2}-\d{2}/) || [new Date().toISOString().slice(0, 10)])[0];

const info = { version: `${date}.${sha}`, date, title, changelog };
writeFileSync('public/version.json', JSON.stringify(info, null, 2) + '\n');
console.log('[update-version]', info.version);
