'use strict';

const LiveWeather = (() => {
  const initialPlace = { name: 'İstanbul', country: 'Türkiye', latitude: 41.0082, longitude: 28.9784 };
  const cacheKey = 'weather-app-live-v1';
  const hourlyFields = [
    'temperature_2m', 'precipitation_probability', 'precipitation', 'weather_code', 'is_day',
    'visibility', 'wind_speed_10m', 'wind_direction_10m', 'apparent_temperature', 'wind_gusts_10m',
  ];
  const dailyFields = [
    'precipitation_probability_max', 'temperature_2m_min', 'temperature_2m_max', 'sunrise', 'sunset',
  ];
  const currentFields = ['temperature_2m', 'apparent_temperature', 'weather_code', 'is_day', 'wind_speed_10m', 'wind_direction_10m'];
  const lunarPhases = [
    ['Yeni ay', 'new'], ['Büyüyen hilal', 'waxing-crescent'], ['İlk dördün', 'first-quarter'],
    ['Büyüyen şişkin ay', 'waxing-gibbous'], ['Dolunay', 'full'], ['Küçülen şişkin ay', 'waning-gibbous'],
    ['Son dördün', 'last-quarter'], ['Küçülen hilal', 'waning-crescent'],
  ];

  function forecastUrl(place) {
    const query = new URLSearchParams({
      latitude: place.latitude, longitude: place.longitude, timezone: 'auto', timeformat: 'unixtime',
      forecast_days: '7', current: currentFields.join(','), hourly: hourlyFields.join(','), daily: dailyFields.join(','),
    });
    return `https://api.open-meteo.com/v1/forecast?${query}`;
  }

  async function fetchJson(url, signal, timeoutMs = 12000) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (signal?.aborted) cancel();
    else signal?.addEventListener('abort', cancel, { once: true });
    const timeout = setTimeout(cancel, timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', cancel);
    }
  }

  function prevailingWeather(hourly, start, end, isDay) {
    const counts = new Map();
    hourly.time.forEach((stamp, index) => {
      const code = hourly.weather_code?.[index];
      if (stamp >= start && stamp < end && hourly.is_day?.[index] === isDay &&
          Number.isFinite(code) && weather[code]) {
        counts.set(code, (counts.get(code) ?? 0) + 1);
      }
    });
    let code = null;
    let most = 0;
    for (const [candidate, count] of counts) {
      if (count > most) {
        code = candidate;
        most = count;
      }
    }
    return code;
  }

  function normaliseForecast(data) {
    const { current, hourly, daily, timezone } = data;
    const time = new Intl.DateTimeFormat('sv-SE', {
      timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    });
    const localTime = stamp => time.format(new Date(stamp * 1000)).replace(' ', 'T');
    const localHour = stamp => Number.isFinite(stamp) ? localTime(stamp).slice(11, 16) : null;
    const number = (object, field, index) => {
      const value = index === undefined ? object?.[field] : object?.[field]?.[index];
      return Number.isFinite(value) ? value : null;
    };
    if (!current || !Number.isFinite(current.time) || !Array.isArray(hourly?.time) || !Array.isArray(daily?.time)) {
      throw new Error('Tahmin verisi eksik');
    }
    const start = hourly.time.findIndex(stamp => stamp > current.time);
    if (start < 0 || start + 23 > hourly.time.length) throw new Error('Saatlik tahmin verisi eksik');
    const hours = hourly.time.slice(start, start + 23).map((stamp, offset) => ({
      time: localTime(stamp),
      ...Object.fromEntries(hourlyFields.map(field => [field, number(hourly, field, start + offset)])),
    }));
    // The first item is current conditions; its rain metrics describe the upcoming hourly interval.
    hours.unshift({ ...hours[0], is_current: true, time: localTime(current.time),
      ...Object.fromEntries(currentFields.map(field => [field, number(current, field) ?? (field === 'apparent_temperature' ? null : hours[0][field])])) });
    const today = hours[0].time.slice(0, 10);
    const todayIndex = daily.time.findIndex(stamp => localTime(stamp).startsWith(today));
    if (todayIndex < 0) throw new Error('Günlük tahmin verisi eksik');
    const days = daily.time.slice(todayIndex + 1, todayIndex + 6).map((stamp, offset) => {
      const index = todayIndex + 1 + offset;
      const nextDay = daily.time[index + 1] ?? stamp + 86400;
      const sunset = number(daily, 'sunset', index);
      const nextSunrise = number(daily, 'sunrise', index + 1);
      // The night after this day's sunset extends to sunrise the following morning.
      const nightStart = sunset !== null && sunset >= stamp && sunset < nextDay ? sunset : stamp;
      const nightEnd = nightStart !== stamp && nextSunrise !== null && nextSunrise > nightStart ? nextSunrise : nextDay;
      return {
        date: localTime(stamp).slice(0, 10),
        precipitation_probability: number(daily, 'precipitation_probability_max', index),
        night_code: prevailingWeather(hourly, nightStart, nightEnd, 0),
        day_code: prevailingWeather(hourly, stamp, nextDay, 1),
        temperature_2m_min: number(daily, 'temperature_2m_min', index),
        temperature_2m_max: number(daily, 'temperature_2m_max', index),
        hours: hourly.time.flatMap((time, hour) => time >= stamp && time < nextDay ? [{
          time: localTime(time),
          temperature_2m: number(hourly, 'temperature_2m', hour),
          apparent_temperature: number(hourly, 'apparent_temperature', hour),
          wind_gusts_10m: number(hourly, 'wind_gusts_10m', hour),
          weather_code: number(hourly, 'weather_code', hour),
          is_day: number(hourly, 'is_day', hour),
        }] : []),
      };
    });
    const sunset = localHour(daily.sunset?.[todayIndex]);
    const sunrise = localHour(daily.sunrise?.[todayIndex]);
    const dayStart = daily.time[todayIndex];
    const dayEnd = daily.time[todayIndex + 1] ?? dayStart + 86400;
    const sky = { date: today, sunrise, sunset, moonrise: null, moonset: null };
    if (typeof Astronomy !== 'undefined' && Number.isFinite(data.latitude) && Number.isFinite(data.longitude)) {
      const observer = new Astronomy.Observer(data.latitude, data.longitude, 0);
      const startTime = new Date(dayStart * 1000);
      const phaseAngle = Astronomy.MoonPhase(new Date(current.time * 1000));
      const [phase, icon] = lunarPhases[Math.round(phaseAngle / 45) % lunarPhases.length];
      const duration = (dayEnd - dayStart) / 86400;
      const findMoon = direction => {
        const event = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, direction, startTime, duration);
        if (!event) return null;
        const stamp = event.date.getTime() / 1000;
        return stamp < dayEnd ? localHour(stamp) : null;
      };
      Object.assign(sky, { phase, phaseIcon: `moon-${icon}`, moonrise: findMoon(1), moonset: findMoon(-1) });
    }
    return { hours, days, sky, timezone };
  }

  function placeKey(place) {
    if (place.device) return 'device';
    return `${place.latitude.toFixed(4)},${place.longitude.toFixed(4)}`;
  }

  function readStorage(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  }

  function writeStorage(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { /* Volatile app state still works if storage is unavailable. */ }
  }

  function readCache(place) {
    const cached = readStorage(place ? `${cacheKey}:${placeKey(place)}` : cacheKey);
    if (cached?.forecast?.hours?.length !== 24 || !cached.place) return null;
    if (place?.device && (Math.abs(place.latitude - cached.place.latitude) > .02 ||
        Math.abs(place.longitude - cached.place.longitude) > .02)) return null;
    return cached;
  }

  function saveCache(value) {
    writeStorage(cacheKey, value);
    writeStorage(`${cacheKey}:${placeKey(value.place)}`, value);
    sendWidgetMessage({
      action: 'widget-forecast', place: value.place, savedAt: value.savedAt, timezone: value.forecast.timezone,
      hours: value.forecast.hours.slice(0, 4).map(row => ({ ...row, time: row.time.slice(11, 16) })),
    });
  }

  function readLocations() { return readStorage('weather-app-locations-v1'); }
  function saveLocations(value) { writeStorage('weather-app-locations-v1', value); }

  function forgetPlace(place) {
    try {
      localStorage.removeItem(`${cacheKey}:${placeKey(place)}`);
      const last = readCache();
      if (last && placeKey(last.place) === placeKey(place)) localStorage.removeItem(cacheKey);
    } catch { /* Storage may be disabled. */ }
  }

  const nativeLocation = navigator.userAgent.includes('WeatherAPP/Android');
  const nativePort = nativeLocation ? new Promise(resolve => {
    function receivePort(event) {
      if (event.data !== 'weather-app-location' || !event.ports[0]) return;
      window.removeEventListener('message', receivePort);
      resolve(event.ports[0]);
    }
    window.addEventListener('message', receivePort);
  }) : null;
  let nativeRequest;

  function sendWidgetMessage(message) {
    nativePort?.then(port => port.postMessage(typeof message === 'string' ? message : JSON.stringify(message)));
  }

  function selectWidgetPlace(place) { sendWidgetMessage({ action: 'widget-place', place }); }
  function updateWidgetTheme(place, code, isDay) {
    sendWidgetMessage({ action: 'widget-theme', place, weather_code: code, is_day: Number(isDay) });
  }
  function pinWidget(size) { sendWidgetMessage(size === 'wide' ? 'pin-wide-widget' : 'pin-small-widget'); }

  function nativeFix() {
    if (nativeRequest) return nativeRequest;
    nativeRequest = new Promise((resolve, reject) => {
      let expired = false;
      const handshake = setTimeout(() => {
        expired = true;
        reject(new Error('unavailable'));
      }, 8000);
      nativePort.then(port => {
        if (expired) return;
        clearTimeout(handshake);
        port.onmessage = event => {
          port.onmessage = null;
          try {
            const result = JSON.parse(event.data);
            if (!Number.isFinite(result.latitude) || !Number.isFinite(result.longitude)) {
              reject(new Error(result.error || 'unavailable'));
            } else {
              resolve(result);
            }
          } catch {
            reject(new Error('unavailable'));
          }
        };
        port.postMessage('locate');
      });
    }).finally(() => { nativeRequest = null; });
    return nativeRequest;
  }

  function browserFix() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('unavailable'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => resolve(coords),
        error => reject(new Error(error.code === 1 ? 'permission' : 'unavailable')),
        { enableHighAccuracy: false, maximumAge: 60000, timeout: 9000 },
      );
    });
  }

  async function locate() {
    const coords = await (nativeLocation ? nativeFix() : browserFix());
    const place = {
      device: true, name: 'Cihaz konumu',
      latitude: Number(coords.latitude.toFixed(4)), longitude: Number(coords.longitude.toFixed(4)),
    };
    if (location.origin === 'https://appassets.androidplatform.net') {
      try {
        const query = new URLSearchParams({ latitude: place.latitude, longitude: place.longitude });
        const local = await fetchJson(`/device-place?${query}`, undefined, 2200);
        if (typeof local.name === 'string' && local.name.trim()) {
          place.name = local.name;
          place.country = typeof local.country === 'string' ? local.country : '';
        }
      } catch { /* Reverse lookup is optional when coordinates are already available. */ }
    }
    return place;
  }

  function coordinatePlace(query) {
    const pair = query.match(/^(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)$/);
    if (!pair) return null;
    const latitude = Number(pair[1]);
    const longitude = Number(pair[2]);
    return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ?
      { name: `${latitude}, ${longitude}`, latitude, longitude } : null;
  }

  async function search(query, signal) {
    const coordinate = coordinatePlace(query);
    if (coordinate) return [coordinate];
    const params = new URLSearchParams({ name: query, count: '8', language: 'tr', format: 'json' });
    const data = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`, signal);
    return (data.results ?? []).filter(place => typeof place.name === 'string' &&
      Number.isFinite(place.latitude) && Number.isFinite(place.longitude));
  }

  async function load(place) {
    return normaliseForecast(await fetchJson(forecastUrl(place)));
  }

  return { initialPlace, load, search, readCache, saveCache, placeKey, readLocations, saveLocations, forgetPlace, locate, isAndroid: nativeLocation, selectWidgetPlace, updateWidgetTheme, pinWidget };
})();
