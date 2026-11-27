import { getApiKey, logError } from './store.js';

export const API_BASE = 'https://api2.warera.io/trpc/';
export const MAX_CONCURRENT_REQUESTS = 4;
export const MAX_REQUESTS_PER_MINUTE_WITHOUT_KEY = 100;
export const MAX_REQUESTS_PER_MINUTE_WITH_KEY = 500;
export const REQUEST_TIMEOUT_MS = 20_000;
export const RATE_LIMIT_RETRY_MS = 2_000;

const queue = [];
const requestTimes = [];
let activeRequests = 0;
let pumpScheduled = false;

function errorMessage(payload, status) {
  const message = payload?.error?.json?.message
    ?? payload?.error?.message
    ?? payload?.[0]?.error?.json?.message
    ?? payload?.[0]?.error?.message;
  if (typeof message === 'string' && message.trim()) return message;
  if (status === 429) return 'تجاوزت حد الطلبات مؤقتاً. ستتم إعادة المحاولة مرة واحدة.';
  if (status) return `تعذر جلب البيانات (HTTP ${status}).`;
  return 'تعذر قراءة رد واجهة اللعبة.';
}

function normalizeError(error) {
  if (error instanceof TypeError) {
    return new Error('تعذر الاتصال بواجهة اللعبة. تح��ق من الإنترنت أو إعدادات CORS.');
  }
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
    return new Error('انتهت مهلة الاتصال بعد 20 ثانية. حاول مجدداً.');
  }
  return error instanceof Error ? error : new Error(String(error ?? 'خطأ غير معروف'));
}

function urlFor(procedure, input) {
  const name = String(procedure ?? '').trim();
  if (!name || name.includes('..') || name.startsWith('/') || name.includes('?')) {
    throw new TypeError('اسم إجراء API غير صالح.');
  }
  const query = encodeURIComponent(JSON.stringify(input ?? {}));
  return `${API_BASE}${name}?input=${query}`;
}

function unwrap(payload) {
  const response = Array.isArray(payload) ? payload[0] : payload;
  if (response?.error || payload?.[0]?.error) {
    throw new Error(errorMessage(payload));
  }
  const result = response?.result?.data;
  if (result === undefined) throw new Error('رد واجهة اللعبة لا يحتوي على result.data.');
  // Some tRPC deployments wrap the value in a `json` field.
  return result && typeof result === 'object' && Object.hasOwn(result, 'json')
    ? result.json
    : result;
}

function currentRateLimit() {
  return getApiKey()
    ? MAX_REQUESTS_PER_MINUTE_WITH_KEY
    : MAX_REQUESTS_PER_MINUTE_WITHOUT_KEY;
}

function pruneRequestTimes(now = Date.now()) {
  while (requestTimes.length && now - requestTimes[0] >= 60_000) requestTimes.shift();
}

function schedulePump(delay = 0) {
  if (pumpScheduled) return;
  pumpScheduled = true;
  setTimeout(() => {
    pumpScheduled = false;
    pumpQueue();
  }, delay);
}

function pumpQueue() {
  pruneRequestTimes();
  while (activeRequests < MAX_CONCURRENT_REQUESTS && queue.length) {
    const task = queue[0];
    const limit = currentRateLimit();
    if (requestTimes.length >= limit) {
      const wait = Math.max(50, 60_000 - (Date.now() - requestTimes[0]));
      schedulePump(wait);
      return;
    }
    queue.shift();
    activeRequests += 1;
    requestTimes.push(Date.now());
    execute(task).finally(() => {
      activeRequests -= 1;
      schedulePump();
    });
  }
}

async function fetchOnce(procedure, input) {
  const headers = {};
  const apiKey = getApiKey();
  if (apiKey) headers['X-API-Key'] = apiKey;

  const response = await fetch(urlFor(procedure, input), {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`تعذر قراءة رد اللعبة (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    const error = new Error(errorMessage(payload, response.status));
    error.status = response.status;
    throw error;
  }
  return unwrap(payload);
}

async function execute(task) {
  try {
    let result;
    try {
      result = await fetchOnce(task.procedure, task.input);
    } catch (error) {
      if (error?.status !== 429) throw error;
      await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_RETRY_MS));
      result = await fetchOnce(task.procedure, task.input);
    }
    task.resolve(result);
  } catch (error) {
    const safeError = normalizeError(error);
    logError(task.procedure, safeError);
    task.reject(safeError);
  }
}

/**
 * Call a read-only War Era tRPC procedure. Requests are queued, limited to four
 * concurrent calls, and rate-limited per minute. A 429 response is retried once.
 */
export function call(procedure, input = {}) {
  return new Promise((resolve, reject) => {
    try {
      // Validate before enqueueing so malformed procedure names fail immediately.
      urlFor(procedure, input);
      queue.push({ procedure, input, resolve, reject });
      pumpQueue();
    } catch (error) {
      const safeError = normalizeError(error);
      logError(procedure, safeError);
      reject(safeError);
    }
  });
}

export function unwrapResponse(payload) {
  return unwrap(payload);
}

export function getQueueState() {
  return Object.freeze({ queued: queue.length, active: activeRequests });
}
