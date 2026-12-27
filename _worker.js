// Cloudflare Pages 進階模式：處理 /app-manifest（每個開展隊自己的「安裝到手機桌面」設定），其他網址照常給靜態檔案
// 和 functions/app-manifest.js 同一段邏輯（網頁上傳部署不會編譯 functions 資料夾，所以改用 _worker.js）
function manifest(request) {
  const u = new URL(request.url);
  const t = (u.searchParams.get('t') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  const n = (u.searchParams.get('n') || '開展隊').replace(/[\u0000-\u001f]/g, '').slice(0, 40) || '開展隊';
  const m = {
    id: t ? `./?t=${t}` : './', name: n, short_name: n.slice(0, 12), description: `${n}：開展紀錄、記名名單、代禱牆`, lang: 'zh-Hant',
    start_url: t ? `./?t=${t}&pwa=1` : './?pwa=1', scope: './', display: 'standalone', background_color: '#F7F4EC', theme_color: '#22483A',
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(m), { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
export default {
  async fetch(request, env) {
    const u = new URL(request.url);
    if (u.pathname === '/app-manifest' && request.method === 'GET') return manifest(request);
    return env.ASSETS.fetch(request);
  },
};
