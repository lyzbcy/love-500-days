/**
 * love-500-days SEO plugin
 *
 * 原 portfolio-itom 的 Sanity CMS 动态 SEO 注入已移除。
 * 现在只做三件事（全部使用本地固定中文内容）：
 *   1. 确保 <title> / meta description / og / twitter 与新品牌一致
 *   2. 用简洁的中文 SEO fallback 替换 index.html 中的静态占位块
 *   3. 在开发与构建时提供 /llms.txt（固定中文内容）
 */

const SITE_TITLE = '我们的 500 天';
const SITE_DESCRIPTION = '记录我们恋爱 500 天的点滴 —— 游戏之门 · 旅行之门 · 告白之门';

const LLMS_TXT = `# 我们的 500 天
> ${SITE_DESCRIPTION}

一个用 React Three Fiber 与 Three.js 打造的 3D 恋爱纪念网站。

## 房间 / 门
- 游戏之门 —— 我们一起玩过的游戏
- 旅行之门 —— 我们一起去过的地方
- 告白之门 —— 想对你说的话

## 技术栈
- React, React Three Fiber (R3F), Three.js, GSAP, Vite

## 致谢
- 基于 https://github.com/ITomPoland/portfolio-itom (MIT) 改造
`;

// 简单的中性 JSON-LD：只声明这是一个 WebSite，不做个人/作品集 schema
function buildJsonLd() {
    return {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite',
                name: SITE_TITLE,
                description: SITE_DESCRIPTION,
                inLanguage: 'zh-CN'
            }
        ]
    };
}

// 构建简洁的中文 SEO fallback HTML（替换 index.html 中的静态占位块）
function buildSeoHtml() {
    return `
<div id="seo-content" class="sr-only-seo">
  <header>
    <h1>${SITE_TITLE}</h1>
    <p>${SITE_DESCRIPTION}</p>
  </header>
  <nav aria-label="主导航">
    <ul>
      <li><a href="./">首页（3D 走廊）</a></li>
      <li><a href="./gallery">旅行之门 · 时光照片墙</a></li>
      <li><a href="./studio">游戏之门 · 回忆长廊</a></li>
      <li><a href="./about">关于我们 · 大事记</a></li>
      <li><a href="./contact">告白之门 · 写给你的信</a></li>
      <li><a href="./chat">聊天之门 · 我们的聊天报告</a></li>
    </ul>
  </nav>
  <main>
    <article id="home-corridor">
      <h2>一条为纪念恋爱 500 天而建的 3D 走廊</h2>
      <p>
        走进手绘风格的 3D 走廊，三扇门分别通向我们一起玩过的游戏、一起去过的旅行，
        以及一封写给彼此的告白信。
      </p>
    </article>
  </main>
</div>
`;
}

export function generateSeoHtml() {
    return {
        name: 'love-500-days-seo-plugin',

        // 开发模式下提供 /llms.txt
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                if (req.url === '/llms.txt') {
                    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
                    res.end(LLMS_TXT);
                } else {
                    next();
                }
            });
        },

        async transformIndexHtml(html) {
            const jsonLdScript = `  <script type="application/ld+json">\n${JSON.stringify(buildJsonLd(), null, 2)}\n  </script>\n`;

            let transformedHtml = html
                // title / description / og / twitter 与新品牌保持一致
                .replace(/<title>(.*?)<\/title>/, `<title>${SITE_TITLE}</title>`)
                .replace(
                    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
                    `<meta name="description" content="${SITE_DESCRIPTION}" />`
                )
                .replace(
                    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
                    `<meta property="og:title" content="${SITE_TITLE}" />`
                )
                .replace(
                    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
                    `<meta property="og:description" content="${SITE_DESCRIPTION}" />`
                )
                .replace(
                    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
                    `<meta name="twitter:title" content="${SITE_TITLE}" />`
                )
                .replace(
                    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
                    `<meta name="twitter:description" content="${SITE_DESCRIPTION}" />`
                );

            // 注入 JSON-LD
            transformedHtml = transformedHtml.replace('</head>', `${jsonLdScript}</head>`);

            // 用固定中文内容替换 index.html 中的静态 SEO 占位块（避免重复 h1）
            if (transformedHtml.includes('id="seo-content"')) {
                transformedHtml = transformedHtml.replace(
                    /<div id="seo-content" class="sr-only-seo">[\s\S]*?<\/div>/,
                    buildSeoHtml()
                );
            } else {
                transformedHtml = transformedHtml.replace('</body>', `${buildSeoHtml()}</body>`);
            }

            return transformedHtml;
        },

        // 构建时输出 llms.txt
        async generateBundle() {
            this.emitFile({
                type: 'asset',
                fileName: 'llms.txt',
                source: LLMS_TXT
            });
        }
    };
}
