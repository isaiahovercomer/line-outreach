#!/bin/sh
# 把 build/ 裡的樣式和程式組成單一的 index.html
cd "$(dirname "$0")/.."
# 有 esbuild 就壓縮樣式和程式（讀取更快）；沒有就原樣放進去
ESB=$(command -v esbuild || ls /opt/npm-tools/node_modules/.bin/esbuild 2>/dev/null || ls node_modules/.bin/esbuild 2>/dev/null)
css() { if [ -n "$ESB" ]; then cat build/base.css build/extra.css | "$ESB" --loader=css --minify --charset=utf8 --log-level=error; else cat build/base.css build/extra.css; fi; }
# 版本號：改版時用 scripts/bump-version.sh 更新 VERSION，這裡讀進來顯示在頁面最下面
VER=$(sed -n 1p VERSION 2>/dev/null); VDATE=$(sed -n 2p VERSION 2>/dev/null)
js() { if [ -n "$ESB" ]; then cat build/js/*.js | "$ESB" --loader=js --minify --charset=utf8 --target=es2019 --legal-comments=none --log-level=error; else cat build/js/*.js; fi; }
{
cat <<'H'
<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#22483A">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="icon" href="icons/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png" sizes="180x180">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="開展隊">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<script>/* 安裝單一開展隊到手機桌面：換成這個開展隊自己的名字和起始頁 */(function(){var q=new URLSearchParams(location.search),t=q.get('t');if(!q.has('install')||!t)return;var n=(q.get('n')||'開展隊').slice(0,40);document.querySelector('link[rel=manifest]').href='app-manifest?t='+encodeURIComponent(t)+'&n='+encodeURIComponent(n);document.querySelector('meta[name=apple-mobile-web-app-title]').content=n.slice(0,12);document.title=n})()</script>
<title>開展隊記錄彙整代禱平台</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@600;900&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<link rel="preload" as="script" href="https://static.line-scdn.net/liff/edge/2/sdk.js">
<link rel="preconnect" href="https://script.google.com" crossorigin>
<link rel="preconnect" href="https://script.googleusercontent.com" crossorigin>
<link rel="preconnect" href="https://api.line.me">
<link rel="dns-prefetch" href="https://lh3.googleusercontent.com">
<style>
H
css
cat <<'H'
</style>
</head>
<body>
<button class="language-switch" id="language-switch" type="button" data-i18n-aria-label="language">中 / EN</button>
<main id="app"><div class="loading" role="status"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div></main>
H
echo "<footer class=\"app-ver\" id=\"app-ver\"><span data-i18n="app">開展隊記錄彙整代禱平台</span> $VER（$VDATE） · <a data-i18n=\"overview\" href=\"https://isaiah-hub.pages.dev/\" style=\"color:inherit;text-decoration:underline\">網頁總覽</a></footer>"
cat <<'H'
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<nav class="bottom-nav" id="bnav" hidden></nav>
<div class="notice" id="notice" role="status" hidden><span id="notice-text"></span><button type="button" id="notice-go"></button><button type="button" id="notice-x" aria-label="關閉" data-i18n-aria-label="close">×</button></div>
<script>
H
js
cat <<'H'
</script>
</body>
</html>
H
} > index.html
