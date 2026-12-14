// Cloudflare Pages Function：每個開展隊自己的「安裝到手機桌面」設定（名字是開展隊名稱，點圖示直接打開這個開展隊）
// 網址：/app-manifest?t=<開展隊ID>&n=<開展隊名稱>
export function onRequestGet({ request }) {
  const u = new URL(request.url);
  const t = (u.searchParams.get('t') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  const n = (u.searchParams.get('n') || '開展隊').replace(/[\u0000-\u001f]/g, '').slice(0, 40) || '開展隊';
  const m = {
    id: t ? `./?t=${t}` : './',
    name: n,
    short_name: n.slice(0, 12),
    description: `${n}：開展紀錄、記名名單、代禱牆`,
    lang: 'zh-Hant',
    start_url: t ? `./?t=${t}&pwa=1` : './?pwa=1',
    scope: './',
    display: 'standalone',
    background_color: '#F7F4EC',
    theme_color: '#22483A',
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(m), { headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}
