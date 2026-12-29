'use strict';

const glyphs = {
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  sliders: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="var(--panel)"/><circle cx="15" cy="17" r="2.5" fill="var(--panel)"/>',
  forecast: '<path d="M3 17l5-6 4 3 7-8M16 6h3v3"/><path d="M3 21h18"/>',
  sparkles: '<path d="M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8L10 3ZM18 13l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z"/>',
  widget: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18m-11 0v10"/>',
  day: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  night: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

function glyph(name) {
  return `<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
}

const app = document.querySelector('#app');
const forecast = document.querySelector('#forecast');
const gallery = document.querySelector('#icons');
const widget = document.querySelector('#widget');
const dialog = document.querySelector('#scenarios');
const scenarioOptions = document.querySelector('#scenario-options');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const formatNumber = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
const formatDay = new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', weekday: 'long' });
const formatDate = new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'long' });
const hourLabel = row => row.time.slice(11, 16);
const dateLabel = row => row.time.slice(0, 10) === hours[0].time.slice(0, 10) ? 'Bugün' : 'Yarın';
const surfaceCode = row => weather[row.weather_code]?.[0] ?? 3;
const conditionTitle = row => weather[row.weather_code] ? conditions[surfaceCode(row)].title : 'Hava durumu bilinmiyor';
const mm = value => Number.isFinite(value) ? `${formatNumber.format(value)} mm` : '—';
const degrees = value => Number.isFinite(value) ? `${formatNumber.format(value)}°` : '—';
const percent = value => Number.isFinite(value) ? `%${value}` : '—';

const windDirections = ['Kuzey', 'Kuzeydoğu', 'Doğu', 'Güneydoğu', 'Güney', 'Güneybatı', 'Batı', 'Kuzeybatı'];

function windLabel({ wind_speed_10m: speed, wind_direction_10m: direction }) {
  const readings = [];
  if (Number.isFinite(speed)) readings.push(`${formatNumber.format(speed)} km/sa`);
  if (speed !== 0 && Number.isFinite(direction)) {
    readings.push(windDirections[Math.round(direction / 45) % windDirections.length]);
  }
  return readings.join(' · ');
}

let scenarioCode = 61;
let scenarioDay = true;
let galleryDay = true;
let selectedHour = 0;
let activeTab = 'forecast';
const liveMode = typeof LiveWeather !== 'undefined';
let liveForecast = null;
let livePlace = liveMode ? LiveWeather.initialPlace : null;
let hours = liveMode ? [] : demoHours(scenarioCode, scenarioDay);

function iconName(code, day) {
  return conditions[code].icon.replace('{phase}', day ? 'day' : 'night');
}

function icon(code, day, motion = true, className = '') {
  return meteoconsImage(iconName(code, day), motion, className);
}

function meteoconsImage(name, motion, className = '') {
  const mode = motion && !reducedMotion.matches ? 'animation' : 'static';
  const path = `icons/${mode}/${name}.svg`;
  const source = typeof embeddedIcons === 'undefined' ? path : embeddedIcons[path];
  return `<img class="weather-icon ${className}" src="${source}" alt="" width="128" height="128" draggable="false">`;
}

function applyPalette() {
  const row = hours[selectedHour];
  const day = Boolean(row.is_day);
  const name = iconName(surfaceCode(row), day);
  const colors = iconPalette(name, day);
  app.dataset.night = String(!day);
  app.dataset.weatherIcon = name;
  Object.entries(colors).forEach(([role, color]) => {
    document.documentElement.style.setProperty(`--${role}`, color);
  });
  document.querySelector('meta[name="theme-color"]').content = colors.bg;
}

function phasePicker(action, day) {
  return `<div class="phase-picker" role="group" aria-label="Günün bölümü">
    <button type="button" data-${action}="day" aria-pressed="${day}">${glyph('day')} Gündüz</button>
    <button type="button" data-${action}="night" aria-pressed="${!day}">${glyph('night')} Gece</button>
  </div>`;
}

function renderForecast() {
  if (!hours.length) {
    forecast.innerHTML = '<section class="forecast-panel"><h1>Hava tahmini</h1><p class="section-copy">Konumu seçebilir veya tahmini yeniden isteyebilirsin.</p></section>';
    return;
  }
  forecast.innerHTML = `
    <div class="hero" id="hour-hero" aria-live="polite" aria-atomic="true"></div>
    <div class="hour-section">
      <div class="section-head"><h2>Saatlik görünüm</h2><p>${liveMode ? 'Yerel saat' : 'İstanbul saati'}</p></div>
      <div class="hour-list" role="group" aria-label="Tahmin saati">
        ${hours.map((row, index) => `<button class="hour" type="button" data-hour="${index}"
          aria-label="${dateLabel(row)} ${hourLabel(row)}, ${conditionTitle(row)}, ${degrees(row.temperature_2m)}, yağış ihtimali ${percent(row.precipitation_probability)}, miktar ${mm(row.precipitation)}" aria-pressed="${index === selectedHour}">
          <span>${index === 0 ? 'Şimdi' : hourLabel(row)}</span>${icon(surfaceCode(row), row.is_day, false)}
          <strong>${degrees(row.temperature_2m)}</strong><small>${percent(row.precipitation_probability)}</small>
        </button>`).join('')}
      </div>
      <div class="chart-card">
        <div class="chart-key"><span><i></i>Yağış (mm)</span><span><i></i>Sıcaklık (°C)</span></div>
        <div id="hour-chart"></div>
        <p class="chart-caption" id="chart-rain-summary"></p>
      </div>
    </div>
    ${renderSky()}
    ${renderDaily()}
    <section class="forecast-panel visibility-panel" id="visibility" aria-labelledby="visibility-title" hidden>
      <div><h2 id="visibility-title">Görüş mesafesi</h2><p id="visibility-time"></p></div>
      <strong id="visibility-value"></strong>
    </section>
    <details class="details">
      <summary>Hava kodu ayrıntısı</summary>
      <p id="raw-code"></p>
    </details>`;
  updateHour();
  revealHour(false);
}

function renderSky() {
  const sky = liveMode ? liveForecast.sky : demoSky;
  const date = new Date((liveMode ? sky.date : demoToday) + 'T00:00:00Z');
  return `<section class="forecast-panel" id="sky-today" aria-label="Ay ve güneş bilgileri">
    <div class="sky-phase">
      ${sky.phaseIcon ? meteoconsImage(sky.phaseIcon, false) : ''}
      <strong>${sky.phase ?? 'Ay evresi bilinmiyor'}</strong>
      <p>${formatDate.format(date)}${liveMode ? '' : ' · Örnek'}</p>
    </div>
    <dl class="sky-times">
      <div><dt>${glyph('night')} Ay doğuşu</dt><dd><time>${sky.moonrise ?? '—'}</time></dd></div>
      <div><dt>${glyph('night')} Ay batışı</dt><dd><time>${sky.moonset ?? '—'}</time></dd></div>
      <div><dt>${glyph('day')} Gün doğumu</dt><dd><time>${sky.sunrise ?? '—'}</time></dd></div>
      <div><dt>${glyph('day')} Gün batımı</dt><dd><time>${sky.sunset ?? '—'}</time></dd></div>
    </dl>
  </section>`;
}

function renderDaily() {
  return `<section class="forecast-panel" id="daily-forecast" aria-label="Günlük tahmin">
    <p class="daily-key">En düşük / En yüksek</p>
    <ul class="daily-list">${(liveMode ? liveForecast.days : demoDays(scenarioCode)).map(row => {
      const code = surfaceCode(row);
      const date = new Date(row.date + 'T00:00:00Z');
      return `<li>
        <time datetime="${row.date}">${formatDay.format(date)}</time>
        <div class="daily-condition">${icon(code, true, false)}<span>${conditionTitle(row)}</span></div>
        <div class="daily-range"><span>${degrees(row.temperature_2m_min)}</span><strong>${degrees(row.temperature_2m_max)}</strong></div>
      </li>`;
    }).join('')}</ul>
  </section>`;
}

const chartLeft = 30;
const chartWidth = 260;
const chartStep = chartWidth / 24;

function chart() {
  const rainMax = Math.max(1, Math.ceil(Math.max(...hours.map(row => row.precipitation)) / 2) * 2);
  const temperatures = hours.map(row => row.temperature_2m).filter(Number.isFinite);
  const min = temperatures.length ? Math.floor(Math.min(...temperatures) / 2) * 2 - 2 : -2;
  const max = temperatures.length ? Math.ceil(Math.max(...temperatures) / 2) * 2 + 2 : 2;
  const x = index => chartLeft + (index + 0.5) * chartStep;
  const y = value => 102 - 89 * (value - min) / (max - min);
  const ticks = Array.from({ length: 5 }, (_, i) => {
    const step = i / 4;
    const height = 102 - step * 89;
    const right = min + (max - min) * step;
    return `<line x1="${chartLeft}" x2="${chartLeft + chartWidth}" y1="${height}" y2="${height}"/>
      <text x="25" y="${height + 3}" text-anchor="end">${formatNumber.format(rainMax * step)}</text>
      <text x="297" y="${height + 3}">${formatNumber.format(right)}</text>`;
  }).join('');
  const labels = [0, 4, 8, 12, 16, 20, 23].map(index =>
    `<text x="${x(index)}" y="119" text-anchor="middle">${hourLabel(hours[index]).slice(0, 2)}</text>`).join('');
  const columns = hours.map((row, index) => {
    if (row.is_current || !Number.isFinite(row.precipitation)) return '';
    const height = 89 * row.precipitation / rainMax;
    return `<rect class="column" x="${x(index) - 3.4}" y="${102 - height}" width="6.8" height="${height}" rx="2"/>`;
  }).join('');
  const line = hours.map((row, index) =>
    Number.isFinite(row.temperature_2m) ? `${Number.isFinite(hours[index - 1]?.temperature_2m) ? 'L' : 'M'}${x(index)} ${y(row.temperature_2m)}` : ''
  ).join(' ');
  const marker = x(selectedHour);
  const selectedTemperature = hours[selectedHour].temperature_2m;
  return `<svg class="chart" viewBox="0 0 322 123" role="img" aria-label="Saatlik tahmin grafiği. Sol eksen yağış miktarı, milimetre. Sağ eksen sıcaklık, santigrat derece. Aynı değerler saatlik düğmelerde bulunur.">
    <g class="grid">${ticks}</g>${columns}
    <line class="cursor" x1="${marker}" x2="${marker}" y1="9" y2="102"/>
    <path class="temperature" d="${line}"/>
    ${Number.isFinite(selectedTemperature) ? `<circle class="dot" cx="${marker}" cy="${y(selectedTemperature)}" r="3.8"/>` : ''}
    ${labels}</svg>`;
}

function updateHour() {
  const row = hours[selectedHour];
  const code = surfaceCode(row);
  const wind = windLabel(row);
  const rainAmount = !liveMode && row.precipitation_probability === 0 ? 0 : row.precipitation;
  applyPalette();
  document.querySelector('#hour-hero').innerHTML = `
    <div class="hero-summary">
      <div>
        <div class="temp">${Number.isFinite(row.temperature_2m) ? formatNumber.format(row.temperature_2m) : '—'}<span>°C</span></div>
        <h1 class="condition">${conditionTitle(row)}</h1>
      </div>
      ${icon(code, row.is_day, true, 'hero-icon')}
    </div>
    <div class="metrics">
      <p>Yağış <strong>${percent(row.precipitation_probability)} · ${mm(rainAmount)}</strong></p>
      ${wind ? `<p class="wind-summary">Rüzgar <strong>${wind}</strong></p>` : ''}
    </div>`;
  document.querySelector('#hour-chart').innerHTML = chart();
  document.querySelector('#chart-rain-summary').textContent =
    `Yağış ihtimali ${percent(row.precipitation_probability)}, beklenen yağış ${mm(rainAmount)}`;
  document.querySelector('#visibility').hidden = row.visibility === null;
  document.querySelector('#visibility-time').textContent = `${dateLabel(row)} · ${hourLabel(row)}`;
  document.querySelector('#visibility-value').textContent = row.visibility === null ? '' :
    row.visibility < 1000 ? `${formatNumber.format(row.visibility)} m` : `${formatNumber.format(row.visibility / 1000)} km`;
  document.querySelector('#raw-code').textContent = `Open-Meteo weather_code ${row.weather_code ?? '—'} · ${weather[row.weather_code]?.[1] ?? 'Veri yok'}`;
  forecast.querySelectorAll('[data-hour]').forEach(button => {
    button.setAttribute('aria-pressed', String(Number(button.dataset.hour) === selectedHour));
  });
}

function revealHour(smooth) {
  const list = forecast.querySelector('.hour-list');
  const button = list.querySelector('[aria-pressed="true"]');
  const listBounds = list.getBoundingClientRect();
  const buttonBounds = button.getBoundingClientRect();
  if (buttonBounds.left < listBounds.left || buttonBounds.right > listBounds.right) {
    const left = list.scrollLeft + buttonBounds.left - listBounds.left - (list.clientWidth - button.offsetWidth) / 2;
    list.scrollTo({ left, behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant' });
  }
}

function renderGallery() {
  gallery.innerHTML = `<h1 class="section-title">Hava ikonları</h1>
    <p class="section-copy">Meteocons Filled animasyonlarını gündüz ve gece önizle.</p>
    ${phasePicker('preview-phase', galleryDay)}
    <div class="gallery">${Object.entries(conditions).map(([code, condition]) => `
      <article class="gallery-card">
        ${icon(code, galleryDay)}
        <h3>${condition.title}</h3>
      </article>`).join('')}</div>`;
}

function renderWidget() {
  if (!hours.length) {
    widget.innerHTML = '<h1 class="section-title">Widget görünümü</h1><p class="section-copy">Tahmin alındığında widget görünümü burada açılır.</p>';
    return;
  }
  const current = hours[0];
  const code = surfaceCode(current);
  widget.innerHTML = `<h1 class="section-title">Ana ekran widget’ı</h1>
    <p class="section-copy">Android ana ekranı için iki boyutta, sabit ikonlu önizleme.</p>
    <div class="wallpaper">
      <h2 class="widget-label">Küçük · 2 × 2</h2>
      <div class="widget-box widget-small">
        <p class="widget-city">İstanbul</p>
        <div class="widget-current"><strong>${degrees(current.temperature_2m)}</strong>${icon(code, current.is_day, false)}</div>
        <p class="widget-condition">${conditionTitle(current)}</p>
      </div>
      <h2 class="widget-label">Geniş · 4 × 2</h2>
      <div class="widget-box">
        <p class="widget-city">İstanbul · Sonraki üç saat</p>
        <div class="widget-hours">${hours.slice(1, 4).map(row => `<div class="widget-hour">
          <time datetime="${row.time}">${hourLabel(row)}</time>
          ${icon(surfaceCode(row), row.is_day, false)}
          <strong>${degrees(row.temperature_2m)}</strong>
          <span aria-label="Yağış ihtimali ${percent(row.precipitation_probability)}">${percent(row.precipitation_probability)}</span>
          <span aria-label="Beklenen yağış ${mm(row.precipitation)}">${mm(row.precipitation)}</span>
        </div>`).join('')}</div>
        <p class="widget-key">% Yağış ihtimali · mm Yağış miktarı</p>
      </div>
    </div>`;
  if (liveMode) {
    const [small, wide] = widget.querySelectorAll('.widget-city');
    small.textContent = livePlace.name;
    wide.textContent = `${livePlace.name} · Sonraki üç saat`;
  }
}

function renderScenarios() {
  scenarioOptions.innerHTML = `${phasePicker('scenario-phase', scenarioDay)}
    <div class="scenario-list" role="group" aria-label="Hava koşulu">
      ${Object.entries(conditions).map(([code, condition]) => `<button class="scenario-option" type="button" data-scenario="${code}" aria-pressed="${Number(code) === scenarioCode}">
        ${icon(code, scenarioDay, false)}${condition.title}
      </button>`).join('')}
    </div>`;
}

function changeScenario() {
  selectedHour = 0;
  hours = demoHours(scenarioCode, scenarioDay);
  applyPalette();
  if (activeTab === 'forecast') renderForecast();
  if (activeTab === 'widget') renderWidget();
}

function showTab(tab) {
  activeTab = tab;
  [forecast, gallery, widget].forEach(panel => { panel.hidden = panel.id !== tab; });
  app.querySelectorAll('[data-tab]').forEach(button => {
    if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (tab === 'forecast') renderForecast();
  if (tab === 'icons') renderGallery();
  if (tab === 'widget') renderWidget();
  window.scrollTo(0, 0);
}

app.querySelectorAll('[data-glyph]').forEach(element => {
  element.innerHTML = glyph(element.dataset.glyph);
});
document.querySelector('#open-scenarios').addEventListener('click', () => {
  renderScenarios();
  dialog.showModal();
});
app.querySelector('.bottom-nav').addEventListener('click', event => {
  const button = event.target.closest('[data-tab]');
  if (button) showTab(button.dataset.tab);
});
scenarioOptions.addEventListener('click', event => {
  const phase = event.target.closest('[data-scenario-phase]');
  const option = event.target.closest('[data-scenario]');
  if (phase) {
    scenarioDay = phase.dataset.scenarioPhase === 'day';
    changeScenario();
    renderScenarios();
    scenarioOptions.querySelector('[aria-pressed="true"]').focus();
  }
  if (option) {
    scenarioCode = Number(option.dataset.scenario);
    changeScenario();
    dialog.close();
    window.scrollTo(0, 0);
  }
});
forecast.addEventListener('click', event => {
  const hour = event.target.closest('[data-hour]');
  const graph = event.target.closest('.chart');
  if (hour) selectedHour = Number(hour.dataset.hour);
  else if (graph) {
    const bounds = graph.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * 322 / bounds.width;
    selectedHour = Math.max(0, Math.min(hours.length - 1, Math.floor((x - chartLeft) / chartStep)));
  } else return;
  updateHour();
  revealHour(true);
});
gallery.addEventListener('click', event => {
  const phase = event.target.closest('[data-preview-phase]');
  if (!phase) return;
  galleryDay = phase.dataset.previewPhase === 'day';
  gallery.querySelectorAll('[data-preview-phase]').forEach(button => {
    button.setAttribute('aria-pressed', String(button === phase));
  });
  gallery.querySelectorAll('.gallery-card img').forEach((image, index) => {
    image.outerHTML = icon(Object.keys(conditions)[index], galleryDay);
  });
});
reducedMotion.addEventListener('change', () => {
  if (activeTab === 'forecast' && hours.length) updateHour();
  if (activeTab === 'icons') renderGallery();
});
function startLive() {
  const status = document.querySelector('#live-status');
  const refresh = document.querySelector('#refresh-live');
  const picker = document.querySelector('#location-picker');
  const search = document.querySelector('#location-search');
  const searchStatus = document.querySelector('#location-status');
  const results = document.querySelector('#location-results');
  const locationName = document.querySelector('#location-name');
  document.querySelector('#open-scenarios').hidden = true;
  document.querySelector('#demo-status').hidden = true;
  status.hidden = false;
  refresh.hidden = false;
  document.querySelector('#open-location').hidden = false;
  document.querySelector('#live-actions').hidden = false;
  document.querySelector('#live-attribution').hidden = false;

  function showForecast(place, data) {
    liveForecast = data;
    livePlace = place;
    hours = data.hours;
    selectedHour = 0;
    locationName.textContent = [place.name, place.country].filter(Boolean).join(', ');
    applyPalette();
    if (activeTab === 'forecast') renderForecast();
    if (activeTab === 'widget') renderWidget();
  }

  let cached = LiveWeather.readCache();
  const clock = value => new Intl.DateTimeFormat('tr-TR', {
    hour: '2-digit', minute: '2-digit', timeZone: cached?.forecast.timezone,
  }).format(value);
  if (cached) showForecast(cached.place, cached.forecast);
  else renderForecast();

  let forecastRequest = 0;
  async function refreshForecast(place) {
    const request = ++forecastRequest;
    status.textContent = `${place.name} · Tahmin alınıyor…`;
    refresh.disabled = true;
    try {
      const data = await LiveWeather.load(place);
      if (request !== forecastRequest) return;
      cached = { place, forecast: data, savedAt: Date.now() };
      LiveWeather.saveCache(cached);
      showForecast(place, data);
      status.textContent = `Son güncelleme ${clock(cached.savedAt)}`;
    } catch {
      if (request !== forecastRequest) return;
      status.textContent = cached ? `${place.name} güncellenemedi · Son kayıt ${clock(cached.savedAt)}` :
        'Tahmin alınamadı. Bağlantını kontrol edip yeniden dene.';
    } finally {
      if (request === forecastRequest) refresh.disabled = false;
    }
  }

  refresh.addEventListener('click', () => refreshForecast(livePlace));
  document.querySelector('#open-location').addEventListener('click', () => picker.showModal());
  let searchRequest;
  search.addEventListener('submit', async event => {
    event.preventDefault();
    searchRequest?.abort();
    const controller = new AbortController();
    searchRequest = controller;
    const query = new FormData(search).get('query').trim();
    results.replaceChildren();
    if (query.length < 2) return;
    searchStatus.textContent = 'Konum aranıyor…';
    try {
      const places = await LiveWeather.search(query, controller.signal);
      if (controller.signal.aborted) return;
      searchStatus.textContent = places.length ? '' : 'Konum bulunamadı.';
      for (const place of places) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = [...new Set([place.name, place.admin1, place.country].filter(Boolean))].join(' · ');
        button.addEventListener('click', () => {
          picker.close();
          refreshForecast(place);
        });
        results.append(button);
      }
    } catch {
      if (!controller.signal.aborted) searchStatus.textContent = 'Konum araması şu anda kullanılamıyor.';
    }
  });
  picker.addEventListener('close', () => searchRequest?.abort());
  refreshForecast(livePlace);
}

if (liveMode) startLive();
else renderForecast();
