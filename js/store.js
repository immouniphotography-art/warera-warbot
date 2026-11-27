const STORAGE_KEYS = Object.freeze({
  apiKey: 'wb_key',
  player: 'wb_player',
  prices: 'wb_prices',
  log: 'wb_log',
});

const MAX_LOG_ENTRIES = 50;

/** Safely read and parse a value from localStorage. */
export function get(key, fallback = null) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Safely serialize and write a value to localStorage. */
export function set(key, value) {
  try {
    if (!globalThis.localStorage) return false;
    globalThis.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Safely remove a value from localStorage. */
export function remove(key) {
  try {
    globalThis.localStorage?.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function getApiKey() {
  const key = get(STORAGE_KEYS.apiKey, '');
  return typeof key === 'string' ? key : '';
}

export function setApiKey(value) {
  return set(STORAGE_KEYS.apiKey, typeof value === 'string' ? value.trim() : '');
}

export function getPlayer() {
  const player = get(STORAGE_KEYS.player, null);
  if (!player || typeof player !== 'object' || Array.isArray(player)) return null;
  return player;
}

export function setPlayer(player) {
  return set(STORAGE_KEYS.player, player);
}

export function getPrices() {
  const prices = get(STORAGE_KEYS.prices, {});
  return prices && typeof prices === 'object' && !Array.isArray(prices) ? prices : {};
}

export function setPrices(prices) {
  return set(STORAGE_KEYS.prices, prices);
}

export function getLog() {
  const entries = get(STORAGE_KEYS.log, []);
  return Array.isArray(entries) ? entries.slice(0, MAX_LOG_ENTRIES) : [];
}

/** Store a sanitized diagnostic entry; never include request headers or credentials. */
export function logError(where, error) {
  const message = error instanceof Error ? error.message : String(error ?? 'خطأ غير معروف');
  const entries = getLog();
  entries.unshift({
    at: new Date().toISOString(),
    where: String(where ?? 'غير معروف').slice(0, 120),
    message: message.slice(0, 1000),
  });
  set(STORAGE_KEYS.log, entries.slice(0, MAX_LOG_ENTRIES));
}

export function clearLog() {
  return set(STORAGE_KEYS.log, []);
}

export { STORAGE_KEYS, MAX_LOG_ENTRIES };
