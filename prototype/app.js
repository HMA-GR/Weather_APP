'use strict';

const glyphs = {
  pin: '<path d="M19 9c0 4-7 9-7 9s-7-5-7-9a7 7 0 1 1 14 0Z"/><circle cx="12" cy="9" r="2.3"/><path d="M6 16c-2 .5-3 1.6-3 2.5C3 20 7 21 12 21s9-1 9-2.5c0-.9-1-2-3-2.5"/>',
  trash: '<path d="M4 7h16m-10 0V4h4v3m-8 0 1 13h10l1-13M10 10v6m4-6v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  binoculars: '<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="m2.3 14.4 3.4-7.6a2.2 2.2 0 0 1 4.3.9V16m11.7-1.6-3.4-7.6a2.2 2.2 0 0 0-4.3.9V16m-4-5h4m-4 4h4"/>',
  sliders: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="var(--panel)"/><circle cx="15" cy="17" r="2.5" fill="var(--panel)"/>',
  forecast: '<path d="M3 17l5-6 4 3 7-8M16 6h3v3"/><path d="M3 21h18"/>',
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
const daysDialog = document.querySelector('#day-details');
const widget = document.querySelector('#widget');
const dialog = document.querySelector('#scenarios');
const scenarioOptions = document.querySelector('#scenario-options');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const formatNumber = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
const formatWhole = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0, useGrouping: false });
const whole = value => formatWhole.format(Math.abs(value) < .5 ? 0 : value);
const formatRain = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, useGrouping: false });
const formatDay = new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', weekday: 'long' });
const formatDate = new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'long' });
const hourLabel = row => row.time.slice(11, 16);
const dateLabel = row => row.time.slice(0, 10) === hours[0].time.slice(0, 10) ? 'Bugün' : 'Yarın';
const surfaceCode = row => weather[row.weather_code]?.[0] ?? 3;
const conditionTitle = row => weather[row.weather_code] ? conditions[surfaceCode(row)].title : 'Hava durumu bilinmiyor';
const mm = value => Number.isFinite(value) ? `${formatRain.format(value)} mm` : '—';
const degrees = value => Number.isFinite(value) ? `${whole(value)}°` : '—';
const feelsDegrees = value => Number.isFinite(value) ? `${whole(value)}°C` : '';
const percent = value => Number.isFinite(value) ? `%${formatWhole.format(value)}` : '—';

const windDirections = ['Kuzey', 'Kuzeydoğu', 'Doğu', 'Güneydoğu', 'Güney', 'Güneybatı', 'Batı', 'Kuzeybatı'];

function windLabel({ wind_speed_10m: speed, wind_direction_10m: direction }) {
  const readings = [];
  if (Number.isFinite(speed)) readings.push(`${formatWhole.format(speed)} km/sa`);
  if (speed !== 0 && Number.isFinite(direction)) {
    readings.push(windDirections[Math.round(direction / 45) % windDirections.length]);
  }
  return readings.join(' · ');
}

let scenarioCode = 61;
let scenarioDay = true;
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
  if (liveMode) LiveWeather.updateWidgetTheme(livePlace, weather[row.weather_code] ? row.weather_code : 3, day);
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
    <section class="hour-section" aria-label="Saatlik tahmin">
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
    </section>
    ${renderSky()}
    ${renderDaily()}
    <section class="forecast-panel visibility-panel" id="visibility" aria-label="Görüş mesafesi" hidden>
      <div class="visibility-label">${glyph('binoculars')}<p id="visibility-time"></p></div>
      <strong id="visibility-value"></strong>
    </section>`;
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

function dailyPhase(code, isDay) {
  const phase = isDay ? 'Gündüz' : 'Gece';
  const condition = weather[code];
  const label = `${phase}: ${condition ? conditions[condition[0]].title : 'Veri yok'}`;
  return `<span class="daily-phase" role="img" aria-label="${label}" title="${label}">
    ${condition ? icon(condition[0], isDay, false) : '—'}
  </span>`;
}

function dailyRows() {
  return liveMode ? liveForecast.days : demoDays(scenarioCode);
}

function renderDaily() {
  return `<section class="forecast-panel" id="daily-forecast" aria-label="Günlük tahmin">
    <ul class="daily-list">${dailyRows().map((row, index) => {
      const date = new Date(row.date + 'T00:00:00Z');
      const probability = percent(row.precipitation_probability);
      const low = degrees(row.temperature_2m_min);
      const high = degrees(row.temperature_2m_max);
      return `<li><button type="button" class="daily-row" data-day="${index}" aria-haspopup="dialog">
        <time datetime="${row.date}">${formatDay.format(date)}</time>
        <span class="daily-rain" role="img" aria-label="Yağış ihtimali ${probability}">${probability}</span>
        ${dailyPhase(row.day_code, true)}
        ${dailyPhase(row.night_code, false)}
        <span class="daily-range" role="img" aria-label="Minimum ${low}, maksimum ${high}"><span>${low}</span><strong>${high}</strong></span>
      </button></li>`;
    }).join('')}</ul>
  </section>`;
}

function showDayDetails(day) {
  const date = new Date(day.date + 'T00:00:00Z');
  document.querySelector('#day-details-title').textContent = `${formatDate.format(date)} · ${formatDay.format(date)}`;
  const forecastHours = day.hours ?? [];
  document.querySelector('#day-details-content').innerHTML = forecastHours.length ?
    `<table class="day-detail-table">
      <thead><tr><th scope="col">Saat</th><th scope="col">Sıcaklık</th><th scope="col">Hissedilen</th><th scope="col">Rüzgar hamlesi</th></tr></thead>
      <tbody>${forecastHours.map(row => `<tr>
        <th scope="row"><span class="detail-hour"><time datetime="${row.time}">${hourLabel(row)}</time>${dailyPhase(row.weather_code, row.is_day)}</span></th>
        <td>${degrees(row.temperature_2m)}</td>
        <td>${degrees(row.apparent_temperature)}</td>
        <td>${Number.isFinite(row.wind_gusts_10m) ? `${formatWhole.format(row.wind_gusts_10m)} km/sa` : '—'}</td>
      </tr>`).join('')}</tbody>
    </table>` : '<p class="section-copy">Bu gün için saatlik veri yok.</p>';
  daysDialog.scrollTop = 0;
  daysDialog.showModal();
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
  const feels = feelsDegrees(row.apparent_temperature);
  const rainAmount = !liveMode && row.precipitation_probability === 0 ? 0 : row.precipitation;
  applyPalette();
  document.querySelector('#hour-hero').innerHTML = `
    <div class="hero-summary">
      <div>
        <div class="temp">${Number.isFinite(row.temperature_2m) ? whole(row.temperature_2m) : '—'}<span>°C</span></div>
        <h1 class="condition"><span class="condition-name">${conditionTitle(row)}</span>${feels ?
          ` <span class="condition-feels"><span aria-hidden="true">· </span><span aria-label="Hissedilen sıcaklık ${feels}">${feels}</span></span>` : ''}</h1>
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
    row.visibility < 1000 ? `${formatWhole.format(row.visibility)} m` : `${formatWhole.format(row.visibility / 1000)} km`;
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

function renderWidget() {
  const canPin = liveMode && LiveWeather.isAndroid;
  const pinButton = (size, label) => canPin ?
    `<button class="scenario-trigger widget-pin" type="button" data-pin-widget="${size}">${label} ekle</button>` : '';
  const current = hours[0];
  const feels = feelsDegrees(current?.apparent_temperature);
  const location = current && liveMode ? livePlace.name : 'İstanbul';
  widget.innerHTML = `<h1 class="section-title">Ana ekran widget’ları</h1>
    <p class="section-copy">${canPin ? 'Boyutu seçip Android ana ekranına ekle.' : 'Android ana ekranı için iki boyutta önizleme.'}</p>
    <div class="wallpaper">
      <div class="widget-heading"><h2 class="widget-label">Küçük · 2 × 1</h2>${pinButton('small', 'Küçük widget')}</div>
      <div class="widget-box widget-small">
        <div class="widget-stat"><p class="widget-city"></p>
          <strong class="widget-current">${degrees(current?.temperature_2m)}</strong>
          <p class="widget-condition"><span class="widget-condition-name">${current ? conditionTitle(current) : 'Tahmin bekleniyor'}</span>${feels ?
            ` <span class="widget-feels"><span aria-hidden="true">· </span><span aria-label="Hissedilen sıcaklık ${feels}">${feels}</span></span>` : ''}</p></div>
        ${current ? icon(surfaceCode(current), current.is_day, false) : ''}
      </div>
      <div class="widget-heading"><h2 class="widget-label">Geniş · 4 × 2</h2>${pinButton('wide', 'Geniş widget')}</div>
      <div class="widget-box">
        <p class="widget-city"></p>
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
  const [small, wide] = widget.querySelectorAll('.widget-city');
  small.textContent = location;
  wide.textContent = `${location} · Sonraki üç saat`;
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
  [forecast, widget].forEach(panel => { panel.hidden = panel.id !== tab; });
  app.querySelectorAll('[data-tab]').forEach(button => {
    if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (tab === 'forecast') renderForecast();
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
  const day = event.target.closest('[data-day]');
  if (day) {
    showDayDetails(dailyRows()[Number(day.dataset.day)]);
    return;
  }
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
widget.addEventListener('click', event => {
  const button = event.target.closest('[data-pin-widget]');
  if (liveMode && button) LiveWeather.pinWidget(button.dataset.pinWidget);
});
reducedMotion.addEventListener('change', () => {
  if (activeTab === 'forecast' && hours.length) updateHour();
});
function startLive() {
  const status = document.querySelector('#live-status');
  const picker = document.querySelector('#location-picker');
  const add = document.querySelector('#add-location');
  const search = document.querySelector('#location-search');
  const searchStatus = document.querySelector('#location-status');
  const results = document.querySelector('#location-results');
  const savedList = document.querySelector('#saved-locations');
  const locationName = document.querySelector('#location-name');
  const locationLine = locationName.parentElement;
  const scrollingName = locationLine.querySelector('.location-scroll');
  document.querySelector('#open-scenarios').hidden = true;
  document.querySelector('#demo-status').hidden = true;
  status.hidden = false;
  document.querySelector('#live-actions').hidden = false;
  document.querySelector('#live-attribution').hidden = false;

  const settings = LiveWeather.readLocations();
  const previous = LiveWeather.readCache();
  const places = new Map();
  const placeKey = LiveWeather.placeKey;
  const defaultKey = placeKey(LiveWeather.initialPlace);
  for (const place of settings?.places ?? []) places.set(placeKey(place), place);
  if (!settings && previous && !previous.place.device && placeKey(previous.place) !== defaultKey) {
    places.set(placeKey(previous.place), previous.place);
  }
  let activeKey = settings?.activeKey ?? 'device';
  let displayed = null;
  let forecastRequest = 0;
  let searchRequest;
  const refreshInterval = 5 * 60 * 1000;
  let forecastBusy = false;
  let lastAttempt = 0;
  let refreshTimer;

  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    if (forecastBusy || document.hidden) return;
    refreshTimer = setTimeout(() => {
      if (!document.hidden && !forecastBusy) refreshForecast(livePlace, '', activeKey, true);
    }, Math.max(0, refreshInterval - (Date.now() - lastAttempt)));
  }

  function measureLocation() {
    const overflow = locationName.scrollWidth - locationLine.clientWidth;
    locationLine.classList.toggle('is-overflowing', overflow > 2);
    locationLine.style.setProperty('--location-shift', `-${overflow}px`);
    locationLine.style.setProperty('--location-duration', `${Math.max(7, overflow / 22 + 4)}s`);
  }

  new ResizeObserver(measureLocation).observe(locationLine);

  function showPlace(place, cached, preserveHour = false) {
    const priorTime = preserveHour && selectedHour > 0 ? hours[selectedHour]?.time : null;
    livePlace = place;
    displayed = cached;
    liveForecast = cached?.forecast ?? null;
    hours = liveForecast?.hours ?? [];
    selectedHour = priorTime ? Math.max(0, hours.findIndex(row => row.time === priorTime)) : 0;
    const name = [place.name, place.country].filter(Boolean).join(', ');
    locationName.textContent = name;
    scrollingName.textContent = name;
    measureLocation();
    if (hours.length) applyPalette();
    if (activeTab === 'forecast') renderForecast();
    if (activeTab === 'widget') renderWidget();
  }

  function clock(cached) {
    return new Intl.DateTimeFormat('tr-TR', {
      hour: '2-digit', minute: '2-digit', timeZone: cached.forecast.timezone,
    }).format(cached.savedAt);
  }

  function saveSelection() {
    LiveWeather.saveLocations({ places: [...places.values()], activeKey });
  }

  async function refreshForecast(place, note = '', selectionKey = placeKey(place), automatic = false) {
    const request = ++forecastRequest;
    forecastBusy = true;
    lastAttempt = Date.now();
    clearTimeout(refreshTimer);
    const key = placeKey(place);
    LiveWeather.selectWidgetPlace(place);
    activeKey = selectionKey;
    saveSelection();
    const prior = LiveWeather.readCache(place) ??
      (displayed && placeKey(displayed.place) === key && !place.device ? displayed : null);
    if (!automatic || !prior) showPlace(place, prior);
    status.textContent = `${note}${prior ? 'Son kayıt ' + clock(prior) + ' · Yenileniyor…' : 'Tahmin alınıyor…'}`;
    try {
      const data = await LiveWeather.load(place);
      if (request !== forecastRequest) return;
      const cached = { place, forecast: data, savedAt: Date.now() };
      LiveWeather.saveCache(cached);
      showPlace(place, cached, automatic);
      status.textContent = `${note}Son güncelleme ${clock(cached)}`;
    } catch {
      if (request !== forecastRequest) return;
      status.textContent = prior ? `${note}Güncellenemedi · Son kayıt ${clock(prior)}` :
        `${note}Tahmin alınamadı. Bağlantını kontrol et.`;
    } finally {
      if (request === forecastRequest) {
        forecastBusy = false;
        scheduleRefresh();
      }
    }
  }

  async function useDevice() {
    const request = ++forecastRequest;
    status.textContent = 'Telefon konumu alınıyor…';
    forecastBusy = true;
    clearTimeout(refreshTimer);
    try {
      const place = await LiveWeather.locate();
      if (request === forecastRequest) refreshForecast(place);
    } catch (error) {
      if (request !== forecastRequest) return;
      const messages = {
        permission: 'Konum izni verilmedi',
        disabled: 'Telefonda konum kapalı',
        unavailable: 'Telefon konumu henüz bulunamadı',
      };
      const note = `${messages[error.message] ?? messages.unavailable} · `;
      if (displayed && !displayed.place.device) {
        refreshForecast(displayed.place, note, activeKey);
      } else if (displayed?.place.device) {
        status.textContent = `${note}Son kayıt ${clock(displayed)}`;
        forecastBusy = false;
        lastAttempt = Date.now();
        scheduleRefresh();
      } else {
        // Keep trying the phone on future launches until a saved location is explicitly selected.
        refreshForecast(LiveWeather.initialPlace, note, 'device');
      }
    }
  }

  function placeButton(label, key, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(key === activeKey));
    button.addEventListener('click', () => {
      picker.close();
      action();
    });
    return button;
  }

  function showSavedPlaces() {
    savedList.replaceChildren(placeButton('Cihaz konumu', 'device', useDevice));
    for (const [key, place] of places) {
      const label = [...new Set([place.name, place.admin1, place.country].filter(Boolean))].join(' · ');
      const row = document.createElement('div');
      row.className = 'saved-location-row';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-location';
      remove.setAttribute('aria-label', `${place.name} konumunu sil`);
      remove.innerHTML = glyph('trash');
      remove.addEventListener('click', () => {
        places.delete(key);
        LiveWeather.forgetPlace(place);
        if (activeKey === key) {
          const replacement = places.values().next().value;
          if (replacement) refreshForecast(replacement);
          else {
            activeKey = 'device';
            saveSelection();
            showPlace(LiveWeather.initialPlace, LiveWeather.readCache(LiveWeather.initialPlace));
            useDevice();
          }
        } else saveSelection();
        showSavedPlaces();
        savedList.firstElementChild?.focus();
      });
      row.append(placeButton(label, key, () => refreshForecast(place)), remove);
      savedList.append(row);
    }
  }

  function openPicker() {
    search.hidden = true;
    search.reset();
    add.setAttribute('aria-expanded', 'false');
    searchStatus.textContent = '';
    results.replaceChildren();
    showSavedPlaces();
    picker.showModal();
  }

  document.addEventListener('visibilitychange', scheduleRefresh);
  document.querySelector('#open-location').addEventListener('click', openPicker);
  add.addEventListener('click', () => {
    search.hidden = !search.hidden;
    add.setAttribute('aria-expanded', String(!search.hidden));
    if (!search.hidden) search.elements.query.focus();
    else {
      searchRequest?.abort();
      searchStatus.textContent = '';
      results.replaceChildren();
    }
  });

  search.addEventListener('submit', async event => {
    event.preventDefault();
    searchRequest?.abort();
    const controller = new AbortController();
    searchRequest = controller;
    const query = new FormData(search).get('query').trim();
    results.replaceChildren();
    searchStatus.textContent = query.length < 2 ? 'En az iki karakter yaz.' : 'Konum aranıyor…';
    if (query.length < 2) return;
    try {
      const matches = await LiveWeather.search(query, controller.signal);
      if (controller.signal.aborted) return;
      searchStatus.textContent = matches.length ? '' : 'Konum bulunamadı.';
      for (const place of matches) {
        const key = placeKey(place);
        const label = [...new Set([place.name, place.admin1, place.country].filter(Boolean))].join(' · ');
        results.append(placeButton(label, key, () => {
          places.set(key, place);
          refreshForecast(place);
        }));
      }
    } catch {
      if (!controller.signal.aborted) searchStatus.textContent = 'Konum araması şu anda kullanılamıyor.';
    }
  });
  picker.addEventListener('close', () => searchRequest?.abort());

  const startingPlace = places.get(activeKey) ??
    (activeKey === 'device' ? previous?.place : null) ?? LiveWeather.initialPlace;
  const startingCache = LiveWeather.readCache(startingPlace) ??
    (previous && placeKey(previous.place) === placeKey(startingPlace) ? previous : null);
  showPlace(startingPlace, startingCache);
  if (activeKey === 'device') useDevice();
  else refreshForecast(startingPlace);
}

if (liveMode) startLive();
else if (location.hash === '#widget') {
  applyPalette();
  showTab('widget');
} else renderForecast();
