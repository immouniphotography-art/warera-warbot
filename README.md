# Warera_revo Bot — جاهز للرفع على Cloudflare

كل الملفات في جذر المستودع (بدون مجلدات `src` أو `public`)، والشعار هو `1795970383715.jpg` (يجب أن يبقى في الجذر).

الإعداد في **Cloudflare** (Workers Builds):
- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy` (يقرأ `wrangler.toml` ويرفع مجلد `dist`)

الملف `vite.config.js` ينسخ `sw.js` و `manifest.webmanifest` والشعار إلى `dist` أثناء البناء.

محلياً:
```bash
npm install
npm run build
```
