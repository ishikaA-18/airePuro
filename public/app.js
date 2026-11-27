'use strict';

const MODES = ['car', 'two_wheeler', 'auto', 'bus', 'metro', 'cycle', 'walk'];

const I18N = {
  en: {
    toggle: 'हिन्दी', toggleLabel: 'Switch language to Hindi', skip: 'Skip to form',
    headline: 'What is in the air your family breathes today?',
    sub: 'Tell us where you live and how your day runs. You get a plan for today with the effect of each choice spelled out.',
    formTitle: 'Your details', city: 'City', cityHint: 'Just the city name.', who: 'Who lives with you?',
    children: 'Children', elderly: 'Older adults', respiratory: 'Someone with asthma or breathing problems',
    homeLegend: 'Your home', homeType: 'Home type', apartment: 'Apartment', house: 'House',
    cooking: 'Cooking fuel', induction: 'Induction / electric', biomass: 'Wood / biomass',
    heating: 'Winter heating', noHeat: 'None', electric: 'Electric heater', gasHeat: 'Gas heater', woodCoal: 'Wood / coal',
    commuteLegend: 'Your regular trip', mode: 'How you travel now', altMode: 'Option to compare',
    distance: 'One-way distance (km)', days: 'Days per week', notes: 'Anything else we should know? (optional)',
    submit: 'Get my plan', loading: 'Checking the air and building your plan…',
    footer: 'Air data from Open-Meteo (US AQI). CO2 figures are estimates. This is general guidance, not medical advice.',
    cityRequired: 'Enter your city.', fallbackNote: 'Showing a standard plan (AI assistant unavailable right now).',
    updated: 'Updated', impactLabel: 'Impact: ', pm25: 'PM2.5', pm10: 'PM10', aqiLabel: 'AQI',
    networkError: 'Could not reach the server. Check your connection and try again.',
    modes: { car: 'Car', two_wheeler: 'Two-wheeler', auto: 'Auto-rickshaw', bus: 'Bus', metro: 'Metro / train', cycle: 'Cycling', walk: 'Walking' },
  },
  hi: {
    toggle: 'English', toggleLabel: 'भाषा अंग्रेज़ी में बदलें', skip: 'फ़ॉर्म पर जाएँ',
    headline: 'आज आपके परिवार की हवा कैसी है?',
    sub: 'बताइए आप कहाँ रहते हैं और आपका दिन कैसा चलता है। आपको आज की योजना मिलेगी, हर फ़ैसले के असर के साथ।',
    formTitle: 'आपकी जानकारी', city: 'शहर', cityHint: 'सिर्फ़ शहर का नाम।', who: 'आपके साथ कौन रहता है?',
    children: 'बच्चे', elderly: 'बुज़ुर्ग', respiratory: 'दमा या साँस की समस्या वाला कोई सदस्य',
    homeLegend: 'आपका घर', homeType: 'घर का प्रकार', apartment: 'अपार्टमेंट', house: 'मकान',
    cooking: 'खाना पकाने का ईंधन', induction: 'इंडक्शन / बिजली', biomass: 'लकड़ी / बायोमास',
    heating: 'सर्दी में हीटिंग', noHeat: 'कोई नहीं', electric: 'इलेक्ट्रिक हीटर', gasHeat: 'गैस हीटर', woodCoal: 'लकड़ी / कोयला',
    commuteLegend: 'आपकी रोज़ की यात्रा', mode: 'अभी कैसे जाते हैं', altMode: 'तुलना का विकल्प',
    distance: 'एक तरफ़ की दूरी (किमी)', days: 'हफ़्ते में दिन', notes: 'और कुछ बताना चाहें? (वैकल्पिक)',
    submit: 'मेरी योजना दिखाएँ', loading: 'हवा की जाँच हो रही है और योजना बन रही है…',
    footer: 'वायु डेटा Open-Meteo (US AQI) से। CO2 आँकड़े अनुमान हैं। यह सामान्य सलाह है, चिकित्सकीय सलाह नहीं।',
    cityRequired: 'अपना शहर लिखिए।', fallbackNote: 'सामान्य योजना दिखाई जा रही है (AI सहायक अभी उपलब्ध नहीं)।',
    updated: 'अपडेट', impactLabel: 'असर: ', pm25: 'PM2.5', pm10: 'PM10', aqiLabel: 'AQI',
    networkError: 'सर्वर से संपर्क नहीं हो सका। कनेक्शन जाँचकर फिर कोशिश करें।',
    modes: { car: 'कार', two_wheeler: 'दोपहिया', auto: 'ऑटो', bus: 'बस', metro: 'मेट्रो / ट्रेन', cycle: 'साइकिल', walk: 'पैदल' },
  },
};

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
  } catch (_err) {
    setError(t.networkError);
  } finally {
    $('submit').disabled = false;
    $('status').textContent = '';
  }
}

$('plan-form').addEventListener('submit', submit);
$('lang-toggle').addEventListener('click', () => applyLang(lang === 'en' ? 'hi' : 'en'));
applyLang('en');
