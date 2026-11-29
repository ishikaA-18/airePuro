import { MODES, I18N } from './i18n.js';

let lang = 'en';
const $ = (id) => document.getElementById(id);

function fillModes() {
  for (const id of ['mode', 'altMode']) {
    const select = $(id);
    const current = select.value || (id === 'mode' ? 'car' : 'metro');
    select.replaceChildren(...MODES.map((m) => {
      const o = document.createElement('option');
      o.value = m;
      o.textContent = I18N[lang].modes[m];
      return o;
    }));
    select.value = current;
  }
}

function applyLang(next) {
  lang = next;
  document.documentElement.lang = next;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const v = I18N[next][el.dataset.i18n];
    if (v) el.textContent = v;
  });
  $('lang-toggle').textContent = I18N[next].toggle;
  $('lang-toggle').setAttribute('aria-label', I18N[next].toggleLabel);
  fillModes();
}

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text; // textContent only: model output is never parsed as HTML
  if (cls) n.className = cls;
  return n;
}

function render(data) {
  const t = I18N[lang];
  const box = $('results');
  box.replaceChildren();

  const air = el('div', null, 'air');
  air.dataset.level = data.category.level;
  air.append(el('p', [data.air.city, data.air.region].filter(Boolean).join(', '), 'air-place'));
  const num = el('div', null, 'air-num');
  num.append(el('span', String(data.air.aqi), 'aqi'));
  const badge = el('span', data.category.label, 'badge');
  badge.dataset.level = data.category.level;
  num.append(badge);
  air.append(num);
  const bits = [`${t.aqiLabel} (US)`];
  if (data.air.pm25 != null) bits.push(`${t.pm25}: ${data.air.pm25} µg/m³`);
  if (data.air.pm10 != null) bits.push(`${t.pm10}: ${data.air.pm10} µg/m³`);
  if (data.air.updated) bits.push(`${t.updated}: ${data.air.updated}`);
  air.append(el('p', bits.join(' | '), 'meta'));
  box.append(air);

  if (data.plan.summary) box.append(el('p', data.plan.summary, 'summary'));

  for (const section of data.plan.sections) {
    box.append(el('h3', section.title));
    const ul = el('ul', null, 'actions');
    for (const a of section.actions) {
      const li = el('li');
      li.append(el('p', a.action, 'act'));
      if (a.why) li.append(el('p', a.why, 'why'));
      const imp = el('p', null, 'impact');
      imp.append(el('b', t.impactLabel), document.createTextNode(a.impact));
      li.append(imp);
      ul.append(li);
    }
    box.append(ul);
  }

  const notes = [data.plan.safetyNote];
  if (data.source === 'fallback') notes.push(t.fallbackNote);
  box.append(el('p', notes.filter(Boolean).join(' '), 'note'));

  box.hidden = false;
  box.focus();
}

function setError(message) {
  const e = $('form-error');
  e.textContent = message || '';
  e.hidden = !message;
}

async function submit(event) {
  event.preventDefault();
  const t = I18N[lang];
  setError('');
  $('city-error').hidden = true;
  $('city').removeAttribute('aria-invalid');

  const city = $('city').value.trim();
  if (city.length < 2) {
    $('city-error').textContent = t.cityRequired;
    $('city-error').hidden = false;
    $('city').setAttribute('aria-invalid', 'true');
    $('city').focus();
    return;
  }

  const body = {
    city,
    language: lang,
    household: { children: $('children').checked, elderly: $('elderly').checked, respiratory: $('respiratory').checked },
    home: { type: $('homeType').value, cooking: $('cooking').value, heating: $('heating').value },
    commute: { mode: $('mode').value, altMode: $('altMode').value, distanceKm: Number($('distance').value), daysPerWeek: Number($('days').value) },
    notes: $('notes').value,
  };

  $('submit').disabled = true;
  $('status').textContent = t.loading;
  try {
    const res = await fetch('/api/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) {
      setError([data.error, ...(data.details || [])].filter(Boolean).join(' '));
    } else {
      render(data);
    }
  } catch {
    setError(t.networkError);
  } finally {
    $('submit').disabled = false;
    $('status').textContent = '';
  }
}

$('plan-form').addEventListener('submit', submit);
$('lang-toggle').addEventListener('click', () => applyLang(lang === 'en' ? 'hi' : 'en'));
applyLang('en');
