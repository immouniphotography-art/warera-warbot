import "./styles.css";
import { fetchPlayerByUserId, getCompanyGameUrl, getPlayerGameUrl, parseUserId } from "./wareraClient.js";
import { fetchHistory, getStorageBadgeText, recordSnapshot } from "./storage.js";

const state = { player: null, timerId: null };
const app = document.getElementById("app");

app.innerHTML = `
  <div class="page-shell">
    <header class="surface-card top-nav">
      <div class="brand-lockup">
        <div class="avatar-ring">
          <img id="botLogo" src="/1795970383715.jpg" alt="شعار البوت - ANNABA23 PALESTINE" />
        </div>
        <div class="brand-copy">
          <h1>Warera_revo Bot — لوحة المتابعة والدخول المباشر</h1>
          <p>تصميم منسّق للهاتف والحاسوب • جاهز للرفع على Cloudflare Pages</p>
        </div>
      </div>

      <div class="chip-row">
        <button id="installAppChip" class="chip chip-amber" type="button" style="display:none;padding:6px 12px;">📲 تثبيت التطبيق</button>
        <a id="headerGameLink" class="chip chip-emerald" href="https://app.warera.io" target="_blank" rel="noopener noreferrer">🎮 دخول اللعبة</a>
        <span class="chip chip-amber">المطور: ANNABA23🇵🇸🇩🇿</span>
      </div>
    </header>

    <section class="surface-card input-bar">
      <div>
        <label class="field-label" for="userIdInput">معرّف اللاعب (userId — 24 خانة Hex)</label>
        <input id="userIdInput" type="text" value="6a747510448e9e05de38defa" placeholder="6a747510448e9e05de38defa" />
      </div>

      <div>
        <label class="field-label" for="scheduleSelect">التحديث الدوري</label>
        <select id="scheduleSelect">
          <option value="0" selected>يدوي عند الإدخال أو الضغط</option>
          <option value="60000">كل دقيقة (1m)</option>
          <option value="3600000">كل ساعة (1h)</option>
        </select>
      </div>

      <div class="btn-group">
        <button class="btn-amber" id="loadBtn" type="button">⚡ تحميل البيانات</button>
        <button class="btn-cyan" id="launchBtn" type="button">🚀 فتح اللعبة</button>
      </div>
    </section>

    <div class="main-columns">
      <section class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <strong style="color:var(--accent-amber-hover);font-size:1rem;">📊 بيانات اللاعب والروابط المباشرة</strong>
          <div class="chip-row">
            <span class="chip chip-cyan" id="storageChip">${getStorageBadgeText()}</span>
            <span class="chip chip-emerald" id="statusChip">جاهز</span>
          </div>
        </div>

        <div class="player-banner" id="playerBanner"></div>
        <div class="metrics-grid" id="metricsGrid"></div>

        <div style="font-weight:700;color:var(--accent-amber-hover);font-size:0.9rem;margin-bottom:8px;">🏭 الشركات المرتبطة والدخول السريع</div>
        <div class="assets-stack" id="companiesStack"></div>
      </section>

      <section class="surface-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong style="color:var(--accent-amber-hover);font-size:1rem;">🕒 سجل اللقطات</strong>
          <span class="chip chip-cyan" id="historyCountChip">0 سجل</span>
        </div>
        <div class="history-stack" id="historyStack"></div>
      </section>
    </div>

    <footer class="surface-card footer-note">
      <span>هندسة وتطوير: <strong style="color:var(--accent-amber-hover);">ANNABA23🇵🇸🇩🇿</strong></span>
      <span>Cloudflare Pages: <code>npm run build</code> → <code>dist</code></span>
    </footer>
  </div>
`;

const el = {
  headerGameLink: document.getElementById("headerGameLink"),
  userIdInput: document.getElementById("userIdInput"),
  scheduleSelect: document.getElementById("scheduleSelect"),
  loadBtn: document.getElementById("loadBtn"),
  launchBtn: document.getElementById("launchBtn"),
  statusChip: document.getElementById("statusChip"),
  playerBanner: document.getElementById("playerBanner"),
  metricsGrid: document.getElementById("metricsGrid"),
  companiesStack: document.getElementById("companiesStack"),
  historyCountChip: document.getElementById("historyCountChip"),
  historyStack: document.getElementById("historyStack"),
  installAppChip: document.getElementById("installAppChip")
};

function syncGameUrl() {
  try {
    const url = getPlayerGameUrl(parseUserId(el.userIdInput.value));
    el.headerGameLink.href = url;
    return url;
  } catch {
    el.headerGameLink.href = "https://app.warera.io";
    return "https://app.warera.io";
  }
}

function renderPlayer(player) {
  el.headerGameLink.href = player.gameUrl;
  el.playerBanner.innerHTML = `
    <div>
      <h2 style="font-size:1.15rem;color:var(--text-primary);">${player.playerName} <span class="chip chip-amber">Lv.${player.level}</span></h2>
      <div style="font-size:0.83rem;color:var(--text-secondary);margin-top:4px;">الدولة: <strong>${player.countryName}</strong> • الصفة: <strong>${player.roleTitle}</strong></div>
      <div class="mono-code" style="margin-top:4px;">userId: ${player.userId}</div>
    </div>
    <div><a class="play-link" href="${player.gameUrl}" target="_blank" rel="noopener noreferrer">فتح صفحة اللاعب في اللعبة ↗</a></div>
  `;
  el.metricsGrid.innerHTML = "";
  [
    { label: "الصحة (HP)", value: `${player.hp} / ${player.maxHp}`, meta: "الحالة الحيوية" },
    { label: "الطاقة (Energy)", value: `${player.energy} / ${player.maxEnergy}`, meta: "جاهزية العمل والقتال" },
    { label: "الهجوم (Attack)", value: `${player.attack}`, meta: `دقة ${player.precision}% • كريت ${player.critChance}%` },
    { label: "المصدر", value: player.source, meta: "متوافق مع Cloudflare Pages" }
  ].forEach((t) => {
    const div = document.createElement("div");
    div.className = "metric-tile";
    div.innerHTML = `<div class="metric-label">${t.label}</div><div class="metric-value">${t.value}</div><div class="metric-meta">${t.meta}</div>`;
    el.metricsGrid.appendChild(div);
  });
  el.companiesStack.innerHTML = "";
  if (!player.companies || !player.companies.length) {
    el.companiesStack.innerHTML = `<div class="asset-row">لا توجد شركات مرتبطة معروضة لهذا الحساب.</div>`;
  } else {
    player.companies.forEach((c) => {
      const row = document.createElement("div");
      row.className = "asset-row";
      row.innerHTML = `
        <div>
          <strong>${c.name}</strong>
          <div style="font-size:0.78rem;color:var(--text-secondary);">المنطقة: ${c.region} • المخزون: ${c.stock}</div>
          <div class="mono-code">${c.id}</div>
        </div>
        <a class="play-link" href="${getCompanyGameUrl(c.id)}" target="_blank" rel="noopener noreferrer">دخول الشركة ↗</a>
      `;
      el.companiesStack.appendChild(row);
    });
  }
}

function renderHistory(rows) {
  el.historyCountChip.textContent = `${rows.length} سجل`;
  el.historyStack.innerHTML = "";
  if (!rows.length) {
    el.historyStack.innerHTML = `<div class="history-card">لا توجد لقطات مسجلة بعد.</div>`;
    return;
  }
  rows.forEach((r) => {
    const card = document.createElement("div");
    card.className = "history-card";
    const dt = new Date(r.recorded_at || Date.now()).toLocaleString("ar-EG");
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;color:var(--text-secondary);font-size:0.75rem;margin-bottom:4px;">
        <span><strong style="color:var(--text-primary);">${r.player_name}</strong> • ${r.country_name || "WarEra"}</span>
        <span>${dt}</span>
      </div>
      <div class="mono-code">${r.user_id}</div>
      <div style="margin-top:4px;"><a class="play-link" href="${r.game_url}" target="_blank" rel="noopener noreferrer">الدخول باللعبة بهذا الـ userId ↗</a></div>
    `;
    el.historyStack.appendChild(card);
  });
}

async function runLoad() {
  try {
    el.statusChip.textContent = "جاري التحميل...";
    el.statusChip.className = "chip chip-cyan";
    const player = await fetchPlayerByUserId(el.userIdInput.value);
    state.player = player;
    renderPlayer(player);
    await recordSnapshot(player);
    renderHistory(await fetchHistory(player.userId, 25));
    el.statusChip.textContent = "محدّث";
    el.statusChip.className = "chip chip-emerald";
  } catch (err) {
    el.statusChip.textContent = "خطأ إدخال";
    el.statusChip.className = "chip chip-rose";
    el.historyStack.insertAdjacentHTML("afterbegin", `<div class="history-card" style="border-right-color:var(--accent-rose);">${err.message}</div>`);
  }
}

function configureSchedule() {
  if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
  const ms = Number(el.scheduleSelect.value || 0);
  if (ms > 0) state.timerId = setInterval(runLoad, ms);
}

el.userIdInput.addEventListener("input", syncGameUrl);
el.loadBtn.addEventListener("click", runLoad);
el.launchBtn.addEventListener("click", () => window.open(syncGameUrl(), "_blank", "noopener,noreferrer"));
el.scheduleSelect.addEventListener("change", configureSchedule);

let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (el.installAppChip) el.installAppChip.style.display = "inline-flex";
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}

if (el.installAppChip) {
  el.installAppChip.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    el.installAppChip.style.display = "none";
  });
}

(async function init() {
  syncGameUrl();
  await runLoad();
})();
