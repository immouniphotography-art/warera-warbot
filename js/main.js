import { call } from './api.js';
import { getPlayer, setPlayer, logError } from './store.js';
import { el } from './ui.js';
import { appendEntityLinks, buildEntityLinks } from './entity-links.js';

const PLAYER_ID = /^[a-f\d]{24}$/i;
const tabs = [
  { id: 'overview', title: 'نظرة عامة', needsPlayer: false },
  { id: 'guide', title: 'دليل الموارد', needsPlayer: false },
  { id: 'countries', title: 'الدول', needsPlayer: false },
  { id: 'events', title: 'الأحداث', needsPlayer: false },
  { id: 'map', title: 'الخريطة', needsPlayer: false },
  { id: 'battles', title: 'المعارك', needsPlayer: false },
  { id: 'units', title: 'الوحدات العسكرية', needsPlayer: false },
  { id: 'companies', title: 'الشركات', needsPlayer: false },
  { id: 'mercenary-auctions', title: 'مزادات المرتزقة', needsPlayer: false },
  { id: 'articles', title: 'المقالات', needsPlayer: false },
  { id: 'government', title: 'حكومة الدولة', needsPlayer: true },
  { id: 'citizens', title: 'مواطنو الدولة', needsPlayer: true },
  { id: 'equipment', title: 'التجهيزات', needsPlayer: true },
  { id: 'explore', title: 'مستكشف البيانات', needsPlayer: false },
  { id: 'advise', title: 'تحليل الحساب', needsPlayer: true },
  { id: 'craft', title: 'ربح الإنتاج', needsPlayer: false },
  { id: 'spread', title: 'فروق السوق', needsPlayer: false },
  { id: 'settings', title: 'الإعدادات والسجل', needsPlayer: false },
];

const $ = id => document.getElementById(id);
let selectedTab = 'overview';
let searchGeneration = 0;
const cachedPlayer = getPlayer();
let selectedPlayer = cachedPlayer && PLAYER_ID.test(cachedPlayer.id) ? cachedPlayer : null;

function getPlayerId(query) {
  const value = query.trim();
  if (PLAYER_ID.test(value)) return value;
  if (!/^https?:\/\//i.test(value)) return null;

  try {
    const url = new URL(value);
    if (url.hostname !== 'app.warera.io') return null;
    const profileId = url.pathname.match(/^\/user\/([a-f\d]{24})(?:\/|$)/i)?.[1];
    if (profileId) return profileId;
    // رابط الإحالة يعرّف صاحب الإحالة، وليس اللاعب الذي أحاله.
    const referrerId = url.searchParams.get('referrerId');
    return referrerId && PLAYER_ID.test(referrerId) ? referrerId : null;
  } catch {
    return null;
  }
}

function playerRecord(user) {
  const id = user?._id ?? user?.id ?? user?.userId;
  if (typeof id !== 'string' || !PLAYER_ID.test(id)) {
    throw new Error('لم يتضمن رد اللعبة معرّف لاعب صالحاً.');
  }
  const entityLinks = buildEntityLinks(user);
  return {
    id,
    name: typeof user.username === 'string' ? user.username : id,
    country: user.country ?? null,
    mu: user.mu ?? user.party ?? null,
    countryId: entityLinks.countryId,
    partyId: entityLinks.partyId,
  };
}

function updateEntityLinks() {
  const container = $('entity-links');
  if (!container) return;
  container.replaceChildren();
  const links = buildEntityLinks({
    country: selectedPlayer?.countryId ?? selectedPlayer?.country,
    party: selectedPlayer?.partyId ?? selectedPlayer?.mu,
  });
  appendEntityLinks(container, links);
  if (!container.childElementCount) {
    container.append(el('span', selectedPlayer
      ? 'لا تتوفر معرّفات صالحة للدولة أو الحزب في بيانات هذا اللاعب.'
      : 'اختر لاعبًا أولًا لعرض روابطه.', 'entity-empty'));
  }

  const playerLinks = $('player-links');
  if (!playerLinks) return;
  playerLinks.replaceChildren();
  if (!selectedPlayer) {
    playerLinks.append(el('span', 'اختر لاعبًا أولًا.', 'entity-empty'));
    return;
  }
  for (const [label, path] of [
    ['المهارات', 'skills'], ['المهام', 'missions'], ['الإنجازات', 'milestones'],
    ['الدوري', 'league'], ['المعاملات', 'transactions'], ['الشركات', 'companies'],
    ['المقالات', 'articles'], ['الإعدادات', 'settings'],
  ]) {
    const link = el('a', label, 'side-link');
    link.href = `https://app.warera.io/user/${encodeURIComponent(selectedPlayer.id)}/${path}`;
    link.target = '_blank';
    link.rel = 'noopener';
    playerLinks.append(link);
  }
}

function updateCurrent(message = '') {
  const status = $('current');
  status.textContent = selectedPlayer
    ? `اللاعب المختار: ${selectedPlayer.name || selectedPlayer.id}${message ? ` — ${message}` : ''}`
    : message || 'ابحث عن لاعب لعرض الأقسام المرتبطة بحسابه.';
}

function showTab(tabId) {
  const tab = tabs.find(item => item.id === tabId);
  if (!tab) return;
  selectedTab = tabId;
  for (const button of $('tabs').querySelectorAll('[role="tab"]')) {
    const active = button.dataset.tabId === tabId;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  }
  const out = $('out');
  out.replaceChildren();
  if (tab.needsPlayer && !selectedPlayer) {
    out.append(el('p', 'ابحث عن لاعب أولًا لعرض هذا القسم.'));
    return;
  }
  out.append(el('h2', tab.title));
  out.append(el('p', 'سيظهر محتوى هذا القسم بعد إضافة وحدة التبويب. لا تُعرض بيانات افتراضية أو مختلقة.'));
}

function renderTabs() {
  const nav = $('tabs');
  nav.replaceChildren();
  for (const tab of tabs) {
    const button = el('button', tab.title, 'tab-button');
    button.type = 'button';
    button.id = `tab-${tab.id}`;
    button.dataset.tabId = tab.id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', 'out');
    button.setAttribute('aria-selected', String(tab.id === selectedTab));
    button.tabIndex = tab.id === selectedTab ? 0 : -1;
    button.addEventListener('click', () => showTab(tab.id));
    nav.append(button);
  }
}

function getSearchIds(result) {
  if (Array.isArray(result)) return result;
  for (const key of ['userIds', 'users', 'results', 'items']) {
    if (Array.isArray(result?.[key])) {
      return result[key].map(item => typeof item === 'string' ? item : item?._id ?? item?.id ?? item?.userId);
    }
  }
  return null;
}

async function lookupById(id) {
  return playerRecord(await call('user.getUserLite', { userId: id }));
}

async function findPlayer(query) {
  const generation = ++searchGeneration;
  $('results').replaceChildren();
  $('msg').textContent = 'جارٍ البحث عن اللاعب…';
  try {
    const id = getPlayerId(query);
    if (id) {
      const player = await lookupById(id);
      if (generation === searchGeneration) choosePlayer(player);
      return;
    }
    if (/https?:\/\/|warera\.io/i.test(query)) {
      throw new Error('الرابط غير صالح. استخدم رابط ملف app.warera.io/user/… أو أدخل المعرّف العام.');
    }
    if (query.trim().length < 2) throw new Error('اكتب حرفين على الأقل للبحث بالاسم.');

    const result = await call('search.searchAnything', { searchText: query.trim() });
    const ids = getSearchIds(result);
    if (!ids) throw new Error('صيغة نتيجة البحث غير معروفة. جرّب معرّف اللاعب أو رابط ملفه.');
    const candidates = [...new Set(ids.filter(value => typeof value === 'string' && PLAYER_ID.test(value)))].slice(0, 8);
    if (!candidates.length) throw new Error('لم يعثر البحث على لاعبين بهذا الاسم.');

    const settled = await Promise.allSettled(candidates.map(lookupById));
    if (generation !== searchGeneration) return;
    const players = settled.filter(item => item.status === 'fulfilled').map(item => item.value);
    if (!players.length) throw settled.find(item => item.status === 'rejected')?.reason ?? new Error('تعذر جلب بيانات اللاعبين.');

    const exact = players.find(player => player.name.toLocaleLowerCase() === query.trim().toLocaleLowerCase());
    if (exact) {
      choosePlayer(exact);
      return;
    }
    $('msg').textContent = 'اختر اللاعب الصحيح من النتائج:';
    for (const player of players) {
      const button = el('button', `${player.name} (${player.id})`, 'button');
      button.type = 'button';
      button.addEventListener('click', () => choosePlayer(player));
      $('results').append(button);
    }
  } catch (error) {
    if (generation !== searchGeneration) return;
    const message = error instanceof Error ? error.message : 'تعذر البحث عن اللاعب.';
    $('msg').textContent = message;
    updateCurrent(message);
    logError('البحث عن لاعب', message);
  }
}

function choosePlayer(player) {
  selectedPlayer = player;
  setPlayer(player);
  $('msg').textContent = '';
  $('results').replaceChildren();
  $('q').value = player.name;
  updateCurrent();
  updateEntityLinks();
  showTab(selectedTab);
}

$('find').addEventListener('submit', event => {
  event.preventDefault();
  const query = $('q').value.trim();
  if (query) void findPlayer(query);
});

$('clear-player')?.addEventListener('click', () => {
  searchGeneration += 1;
  selectedPlayer = null;
  setPlayer(null);
  $('q').value = '';
  $('msg').textContent = '';
  $('results').replaceChildren();
  updateCurrent();
  updateEntityLinks();
  showTab(selectedTab);
  $('q').focus();
});

renderTabs();
updateCurrent();
updateEntityLinks();
showTab(selectedTab);
