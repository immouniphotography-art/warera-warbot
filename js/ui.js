import { el } from './ui.js';

/** Create a DOM element and assign user/game text through textContent. */
export function el(tagName, text, className = '') {
  const node = document.createElement(tagName);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (className) node.className = className;
  return node;
}

/** Build a table from primitive values or existing DOM nodes. */
export function table(rows = [], headings = []) {
  const result = el('table');
  if (headings.length) {
    const thead = result.createTHead();
    const row = thead.insertRow();
    for (const heading of headings) {
      const cell = el('th', heading);
      cell.scope = 'col';
      row.append(cell);
    }
  }
  const body = result.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) {
      const cell = row.insertCell();
      if (value instanceof Node) cell.append(value);
      else cell.textContent = value === null || value === undefined ? 'غير متوفر' : String(value);
    }
  }
  return result;
}

/** Flatten nested API objects into key/value rows, with bounded recursion. */
export function flat(value, prefix = '', rows = [], depth = 0) {
  if (depth >= 8) {
    rows.push([prefix || 'القيمة', 'تم بلوغ حد التداخل']);
    return rows;
  }
  if (value === null || value === undefined) {
    rows.push([prefix || 'القيمة', 'غير متوفر']);
  } else if (Array.isArray(value)) {
    if (!value.length) rows.push([prefix || 'القيمة', '[]']);
    else value.forEach((item, index) => flat(item, `${prefix}[${index}]`, rows, depth + 1));
  } else if (typeof value === 'object') {
    const entries = Object.entries(value);
    if (!entries.length) rows.push([prefix || 'القيمة', '{}']);
    entries.forEach(([key, item]) => {
      flat(item, prefix ? `${prefix} › ${key}` : key, rows, depth + 1);
    });
  } else {
    rows.push([prefix || 'القيمة', String(value)]);
  }
  return rows;
}

/** Add a text-only search field that filters table rows without rebuilding them. */
export function filterable(tableElement, options = {}) {
  const wrapper = el('div', undefined, 'filterable');
  const search = el('input');
  search.type = 'search';
  search.autocomplete = 'off';
  search.setAttribute('aria-label', options.label ?? 'ابحث في الجدول');
  search.placeholder = options.placeholder ?? 'ابحث في الجدول…';
  search.addEventListener('input', () => {
    const query = search.value.trim().toLocaleLowerCase();
    const rows = [...tableElement.querySelectorAll('tbody tr')];
    for (const row of rows) {
      row.hidden = query !== '' && !row.textContent.toLocaleLowerCase().includes(query);
    }
  });
  wrapper.append(search, tableElement);
  return wrapper;
}

/** Render object records as a searchable table, including an empty-state row. */
export function listTable(items = [], options = {}) {
  const list = Array.isArray(items) ? items : [];
  const headings = options.headings ?? discoverHeadings(list);
  const rows = list.map(item => headings.map(key => {
    const value = item && typeof item === 'object' ? item[key] : item;
    if (value === null || value === undefined || value === '') return 'غير متوفر';
    if (typeof value === 'object') {
      try { return JSON.stringify(value); } catch { return 'غير متوفر'; }
    }
    return String(value);
  }));
  if (!rows.length) rows.push([options.emptyMessage ?? 'لا توجد بيانات متاحة']);
  const effectiveHeadings = rows[0].length === 1 && !headings.length
    ? [options.emptyHeading ?? 'البيانات']
    : headings;
  return filterable(table(rows, effectiveHeadings), options);
}

function discoverHeadings(items) {
  const keys = [];
  for (const item of items) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    for (const [key, value] of Object.entries(item)) {
      if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) {
        if (!keys.includes(key)) keys.push(key);
      }
      if (keys.length >= 8) return keys;
    }
  }
  return keys;
}
