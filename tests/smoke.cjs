// اختبار Playwright: بنية الصفحة، اختيار أكثر من لاعب، الروابط الخاصة بكل لاعب، والتوافق مع الهاتف والحاسوب.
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
const people = {
  '6a747510448e9e05de38defa': {
    _id: '6a747510448e9e05de38defa', username: 'PLAYER_ONE',
    country: '683ddd2c24b5a2e114af1600', mu: '698d14134f95a485950d054a',
  },
  '111111111111111111111111': {
    _id: '111111111111111111111111', username: 'PLAYER_TWO',
    country: '222222222222222222222222', mu: '333333333333333333333333',
  },
};

function readInput(url) {
  try {
    const input = JSON.parse(new URL(url).searchParams.get('input') || '{}');
    return input?.json ?? input;
  } catch {
    return {};
  }
}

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
      let result;
      if (url.includes('user.getUserLite')) {
        const id = readInput(url).userId;
        result = people[id] ?? { _id: id, username: 'UNKNOWN_PLAYER' };
      } else if (url.includes('search.searchAnything')) {
        result = { users: Object.keys(people) };
      } else {
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Unexpected test request' }) });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ result: { data: { json: result } } }),
      });
    });

    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#tabs [role="tab"]');
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    assert.equal(await page.locator('#tabs [role="tab"]').count(), 18);

    // البحث بالاسم يعرض نتائج متعددة، ثم اختيار لاعب يحدّث الروابط.
    await page.locator('#q').fill('PLAYER_ONE');
    await page.locator('#find button[type="submit"]').click();
    await page.waitForSelector('#results button');
    await page.getByRole('button', { name: /PLAYER_ONE/ }).click();
    await page.waitForFunction(() => document.querySelector('#current')?.textContent.includes('PLAYER_ONE'));
    assert.equal(await page.locator('#entity-links a').count(), 2);
    assert.equal(await page.locator('#entity-links a').nth(0).getAttribute('href'), 'https://app.warera.io/country/683ddd2c24b5a2e114af1600');
    assert.equal(await page.locator('#entity-links a').nth(1).getAttribute('href'), 'https://app.warera.io/party/698d14134f95a485950d054a');

    // جميع معرّفات التبويبات الحالية تعمل، بما فيها الأقسام التي تتطلب لاعبًا.
    for (const tab of await page.locator('#tabs [role="tab"]').all()) {
      const id = await tab.getAttribute('data-tab-id');
      const title = await tab.innerText();
      await tab.click();
      assert.equal(await page.locator('#tabs [role="tab"][aria-selected="true"]').getAttribute('data-tab-id'), id);
      assert.equal(await page.locator('#out h2').innerText(), title, `عنوان التبويب ${id} لا يطابق محتواه`);
    }

    // استبدال اللاعب بمعرّف آخر يحدّث جميع الروابط، ولا يبقي بيانات اللاعب السابق.
    await page.locator('#q').fill('111111111111111111111111');
    await page.locator('#find button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelector('#current')?.textContent.includes('PLAYER_TWO'));
    assert.equal(await page.locator('#entity-links a').nth(0).getAttribute('href'), 'https://app.warera.io/country/222222222222222222222222');
    assert.equal(await page.locator('#entity-links a').nth(1).getAttribute('href'), 'https://app.warera.io/party/333333333333333333333333');
    assert.ok((await page.locator('#player-links a').first().getAttribute('href')).includes('/user/111111111111111111111111/'));

    // مسح الاختيار يمحو اللاعب المحفوظ والروابط الخاصة به.
    await page.locator('#clear-player').click();
    assert.equal(await page.locator('#entity-links a').count(), 0);
    assert.equal(await page.locator('#player-links a').count(), 0);
    assert.equal(await page.locator('#current').innerText().then(text => text.includes('PLAYER_TWO')), false);

    // قياسات سطح المكتب واللوحي والهاتف الصغير؛ يجب ألا يحدث تجاوز أفقي للصفحة.
    for (const viewport of [
      { width: 1440, height: 900, label: 'desktop' },
      { width: 768, height: 1024, label: 'tablet' },
      { width: 390, height: 844, label: 'mobile' },
      { width: 320, height: 720, label: 'small mobile' },
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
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
    console.log('نجح اختبار البحث عن عدة لاعبين والروابط والتبويبات والاستجابة للشاشات.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
