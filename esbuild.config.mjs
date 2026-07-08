import * as esbuild from 'esbuild';

const userscriptBanner = `// ==UserScript==
// @name         Inside a Site AI Summarizer
// @namespace    http://insideasite.com
// @version      0.1.0
// @description  AI-powered text processing for any website
// @author       insideasite
// @match        *://*/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM.xmlHttpRequest
// @connect      generativelanguage.googleapis.com
// @connect      api.deepseek.com
// @connect      dashscope.aliyuncs.com
// @license      MIT
// ==/UserScript==

`;

const watch = process.argv.includes('--watch');

const ctx = await esbuild.context({
  entryPoints: ['src/main.user.ts'],
  outfile: 'dist/inside-a-site-ai-summarizer.user.js',
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  banner: { js: userscriptBanner },
  tsconfig: 'tsconfig.json',
});

if (watch) {
  await ctx.watch();
  console.log('Watching for changes...');
} else {
  await ctx.rebuild();
  ctx.dispose();
  console.log('Build complete → dist/inside-a-site-ai-summarizer.user.js');
}
