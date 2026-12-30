'use strict';

// Raw WMO interpretations and the independent Meteocons presentation mapping.
const weather = {
  0: [0, 'Açık gökyüzü'],
  1: [1, 'Çoğunlukla açık'],
  2: [2, 'Parçalı bulutlu'],
  3: [3, 'Kapalı'],
  45: [45, 'Sis'],
  48: [45, 'Kırağı bırakan sis'],
  51: [61, 'Hafif çisenti'],
  53: [61, 'Orta şiddette çisenti'],
  55: [61, 'Yoğun çisenti'],
  56: [66, 'Hafif donan çisenti'],
  57: [66, 'Yoğun donan çisenti'],
  61: [61, 'Hafif yağmur'],
  63: [61, 'Orta şiddette yağmur'],
  65: [61, 'Kuvvetli yağmur'],
  66: [66, 'Hafif donan yağmur'],
  67: [66, 'Kuvvetli donan yağmur'],
  71: [71, 'Hafif kar yağışı'],
  73: [71, 'Orta şiddette kar yağışı'],
  75: [71, 'Yoğun kar yağışı'],
  77: [71, 'Kar taneleri'],
  80: [80, 'Hafif sağanak'],
  81: [80, 'Orta şiddette sağanak'],
  82: [80, 'Çok kuvvetli sağanak'],
  85: [85, 'Hafif kar sağanağı'],
  86: [85, 'Kuvvetli kar sağanağı'],
  95: [95, 'Hafif veya orta şiddette gök gürültülü fırtına'],
  96: [95, 'Hafif dolulu gök gürültülü fırtına'],
  99: [95, 'Kuvvetli dolulu gök gürültülü fırtına'],
};

const demoAmounts = { 51: 0.4, 53: 0.8, 55: 1.3, 56: 0.6, 57: 1.7, 61: 1.2, 63: 2.4, 65: 3.5,
  66: 1.6, 67: 2.2, 71: 1.4, 73: 2, 75: 2.7, 77: 0.6, 80: 3, 81: 5.2, 82: 6,
  85: 2.8, 86: 4, 95: 6.5, 96: 7.2, 99: 8 };

const conditions = {
  0: { title: 'Açık', icon: 'clear-{phase}', raw: [0, 1, 2], temp: 27, probability: 0 },
  1: { title: 'Çoğunlukla Açık', icon: 'mostly-clear-{phase}', raw: [1, 0, 2], temp: 25, probability: 4 },
  2: { title: 'Parçalı bulutlu', icon: 'partly-cloudy-{phase}', raw: [2, 1, 3], temp: 23, probability: 12 },
  3: { title: 'Kapalı', icon: 'cloudy', raw: [3, 2, 61], temp: 18, probability: 24 },
  45: { title: 'Sis', icon: 'mist', raw: [45, 48, 3], temp: 13, probability: 10 },
  61: { title: 'Yağmur', icon: 'drizzle', raw: [63, 65, 53, 61, 3, 80, 2], temp: 18, probability: 72 },
  66: { title: 'Donan yağmur', icon: 'mixed-grains', raw: [66, 57, 67, 71], temp: -1, probability: 75 },
  71: { title: 'Kar', icon: 'snow-single', raw: [71, 73, 75, 77, 3], temp: -3, probability: 69 },
  80: { title: 'Sağanak', icon: 'rain', raw: [81, 82, 80, 3, 63], temp: 15, probability: 88 },
  85: { title: 'Kar sağanağı', icon: 'snow-flurry', raw: [85, 86, 71, 3], temp: -5, probability: 89 },
  95: { title: 'Gök gürültülü fırtına', icon: 'thunderstorms-rain', raw: [95, 96, 99, 82, 3], temp: 16, probability: 95 },
};

// Meteocons Filled fills and strokes from icons/static, kept as exact sRGB values.
const pigment = {
  sun: '#F8AF18',
  moon: '#72B9D5',
  cloud: '#E6EFFC',
  mist: '#D6DFE9',
  drizzle: '#1475D9',
  rain: '#0A5AD4',
  snow: '#86C3DB',
  lightning: '#F6A823',
};
const paper = '#ffffff';
const charcoal = '#121315';

function mixColor(base, pigment, weight) {
  const channels = value => value.slice(1).match(/../g).map(pair => parseInt(pair, 16));
  const tint = channels(pigment);
  return '#' + channels(base).map((channel, index) =>
    Math.round(channel + (tint[index] - channel) * weight).toString(16).padStart(2, '0')
  ).join('');
}

// Use the dominant form first, with small contributions from secondary forms.
const iconPigment = {
  'clear-day': pigment.sun,
  'clear-night': pigment.moon,
  'mostly-clear-day': mixColor(pigment.sun, pigment.cloud, .25),
  'mostly-clear-night': mixColor(pigment.moon, pigment.cloud, .25),
  'partly-cloudy-day': mixColor(pigment.cloud, pigment.sun, .26),
  'partly-cloudy-night': mixColor(pigment.cloud, pigment.moon, .36),
  cloudy: pigment.cloud,
  mist: pigment.mist,
  drizzle: mixColor(pigment.cloud, pigment.drizzle, .60),
  rain: pigment.rain,
  'mixed-grains': mixColor(pigment.snow, pigment.rain, .32),
  'snow-single': mixColor(pigment.cloud, pigment.snow, .52),
  'snow-flurry': mixColor(pigment.cloud, pigment.snow, .82),
  'thunderstorms-rain': mixColor(pigment.cloud, pigment.rain, .75),
};

function iconPalette(name, isDay) {
  const tint = iconPigment[name];
  const base = isDay ? paper : charcoal;
  // Cloud and fog need a slightly deeper neutral field to show their pale edges.
  const paleSky = name === 'cloudy' || name === 'mist';
  return {
    bg: mixColor(base, tint, isDay ? .16 : .14),
    hero: isDay && paleSky ? mixColor(tint, charcoal, .09) : mixColor(base, tint, isDay ? .43 : .29),
    ink: mixColor(isDay ? charcoal : paper, tint, isDay ? .12 : .08),
    accent: mixColor(isDay ? charcoal : paper, tint, isDay ? .37 : .43),
    glow: name === 'thunderstorms-rain' ? pigment.lightning : tint,
  };
}

// Dates follow Istanbul's calendar; the weather and astronomical values are fixtures.
const istanbulDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit',
});
const demoToday = istanbulDate.format(new Date());
const demoSky = { phase: 'İlk dördün', phaseIcon: 'moon-first-quarter', moonrise: '12:46', moonset: '23:58', sunrise: '07:00', sunset: '18:00' };
const demoVisibility = {
  0: 25000, 1: 22000, 2: 20000, 3: 16000, 45: 900, 48: 400, 53: 10000,
  61: 10000, 63: 7500, 65: 4000, 66: 3200, 71: 2400, 81: 3500, 85: 1100, 95: 2500,
};

const demoWindSpeed = { 0: 8, 1: 10, 2: 12, 3: 11, 45: 5, 61: 14, 66: 17, 71: 10, 80: 24, 85: 20, 95: 37 };

function demoDate(offset) {
  const date = new Date(demoToday + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function demoDays(code) {
  const condition = conditions[code];
  return [0, 2, -1, 1, 3].map((change, index) => {
    const date = demoDate(index + 1);
    return {
      date,
      precipitation_probability: Math.min(100, Math.max(0, condition.probability + [0, -18, 8, -10, 5][index])),
      night_code: condition.raw[(index + 2) % condition.raw.length],
      day_code: condition.raw[(index + 1) % condition.raw.length],
      temperature_2m_min: condition.temp + change - 6,
      temperature_2m_max: condition.temp + change + 2,
      hours: Array.from({ length: 24 }, (_, hour) => {
        const is_day = Number(hour >= 7 && hour < 18);
        const temperature = condition.temp + change + Math.round(4 * Math.cos((hour - 14) * Math.PI / 12)) - 2;
        return {
          time: `${date}T${String(hour).padStart(2, '0')}:00`,
          weather_code: condition.raw[(index + (is_day ? 1 : 2)) % condition.raw.length],
          is_day, temperature_2m: temperature, apparent_temperature: temperature - 2,
          wind_gusts_10m: demoWindSpeed[code] + 5 + (hour * 3) % 9,
        };
      }),
    };
  });
}

// Mock hourly fixtures mirror Open-Meteo fields. is_day applies to each hour.
// The first record represents the current hour for the selected scenario.
function demoHours(code, day) {
  const condition = conditions[code];
  const start = day ? 14 : 21;
  const dates = [demoToday, demoDate(1)];
  const rainShape = [1, 1.55, 0.85, 0.48, 0, 1.2, 0, 0.14, 0, 0, 0.1, 0];
  const tempShape = [0, 1, 1, 0, -1, -2, -3, -3, -4, -4, -3, -3, -2, -2, -2, -1, 0, 1, 2, 3, 3, 2, 1, 0];
  return Array.from({ length: 24 }, (_, index) => {
    const hour = (start + index) % 24;
    const weather_code = condition.raw[index % condition.raw.length];
    const moisture = demoAmounts[weather_code] ?? 0;
    const probability = condition.probability + (index ? (index * 13) % 31 - 12 : 0);
    return {
      time: `${dates[Math.floor((start + index) / 24)]}T${String(hour).padStart(2, '0')}:00`,
      weather_code,
      is_day: Number(hour >= 7 && hour < 18),
      temperature_2m: condition.temp + tempShape[index] - (day ? 0 : 4),
      apparent_temperature: condition.temp + tempShape[index] - (day ? 2 : 7),
      precipitation_probability: Math.max(0, Math.min(moisture ? 100 : 30, probability)),
      precipitation: Number((moisture * rainShape[index % rainShape.length]).toFixed(1)),
      visibility: demoVisibility[weather_code] ?? null,
      wind_speed_10m: demoWindSpeed[code] + (index * 3) % 8,
      wind_direction_10m: ((day ? 45 : 90) + index * 23) % 360,
    };
  });
}
