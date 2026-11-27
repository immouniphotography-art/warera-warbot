// اختبار واجهة حقيقي عبر Playwright: تحقق من البنية والتبويبات والبحث وتجاوب الهاتف والحاسوب.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};
const playerId = '6a747510448e9e05de38defa';
const player = {
  _id: playerId,
  username: 'TEST_PLAYER',
  country: '683ddd2c24b5a2e114af1600',
  mu: '698d14134f95a485950d054a',
};

const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = path.resolve(root, requested);
  if (!file.startsWith(`${root}${path.sep}`) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }
  response.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
  response.end(fs.readFileSync(file));
});

(async () => {
  let browser;
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.route('https://api2.warera.io/**', async route => {
      const url = route.request().url();
      if (!url.includes('user.getUserLite')) {
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Unexpected test request' }) });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ result: { data: player } }),
      });
    });

    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#tabs [role="tab"]');
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    assert.equal(await page.locator('#tabs [role="tab"]').count(), 18, 'يجب عرض جميع التبويبات المعرفة في main.js');
    assert.equal(await page.locator('#out h2').innerText(), 'نظرة عامة');

    // التبويبات الحالية تعرض واجهة التبويب ورسالة الإتاحة؛ هذا الاختبار لا يدّعي اختبار وحدات API غير الموصولة.
    for (const tab of await page.locator('#tabs [role="tab"]').all()) {
      const id = await tab.getAttribute('data-tab-id');
      const title = await tab.innerText();
      await tab.click();
      assert.equal(await page.locator('#tabs [role="tab"][aria-selected="true"]').getAttribute('data-tab-id'), id);
      assert.equal(await page.locator('#out h2').innerText(), title, `عنوان التبويب ${id} لا يطابق محتواه`);
    }

    // البحث بمعرّف اللاعب يستعمل الإجراء الفعلي الذي تستدعيه main.js.
    await page.locator('#q').fill(playerId);
    await page.locator('#find button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelector('#current')?.textContent.includes('TEST_PLAYER'));
    assert.equal(await page.locator('#current').innerText().then(text => text.includes('TEST_PLAYER')), true);

    // تحقق من عدم خروج الصفحة أفقيًا ومن بقاء عناصر التحكم قابلة للاستخدام على الشاشات المختلفة.
    for (const viewport of [
      { width: 1440, height: 900, label: 'desktop' },
      { width: 768, height: 1024, label: 'tablet' },
      { width: 390, height: 844, label: 'mobile' },
      { width: 320, height: 720, label: 'small mobile' },
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(80);
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        search: document.querySelector('#q').getBoundingClientRect().width,
        tabs: document.querySelector('#tabs').getBoundingClientRect().width,
      }));
      assert.ok(dimensions.document <= dimensions.viewport + 1,
        `${viewport.label}: تمرير أفقي للصفحة (${dimensions.document}px > ${dimensions.viewport}px)`);
      assert.ok(dimensions.search > 0 && dimensions.tabs > 0, `${viewport.label}: عناصر التحكم غير ظاهرة`);
      console.log(`ok responsive ${viewport.label} ${viewport.width}px`);
    }

    assert.deepEqual(pageErrors, [], `أخطاء JavaScript في المتصفح: ${pageErrors.join('; ')}`);
    console.log('نجح اختبار البنية والتبويبات والبحث والاستجابة للشاشات.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
