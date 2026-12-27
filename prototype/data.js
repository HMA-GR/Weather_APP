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
  0: { title: 'Açık', icons: ['clear-{phase}'], raw: [0, 1, 2], temp: 27, probability: 0,
    day: ['#ffefd1', '#ffd697', '#51300e', '#91400c'], night: ['#1a2349', '#364678', '#f7f2ff', '#d4c7ff'] },
  1: { title: 'Çoğunlukla açık', icons: ['partly-cloudy-{phase}', 'clear-{phase}'], variants: ['Küçük bulutlu', 'Yalın gökyüzü'], raw: [1, 0, 2], temp: 25, probability: 4,
    day: ['#fff2db', '#f9d49e', '#4b3216', '#8c420b'], night: ['#222846', '#4a4c76', '#faf4ff', '#e0c7ff'] },
  2: { title: 'Parçalı bulutlu', icons: ['partly-cloudy-{phase}'], raw: [2, 1, 3], temp: 23, probability: 12,
    day: ['#e3f7ff', '#a7dcf0', '#173c55', '#075c84'], night: ['#20314e', '#3b5c7b', '#f0f8ff', '#aacfff'] },
  3: { title: 'Kapalı', icons: ['cloudy'], raw: [3, 2, 61], temp: 18, probability: 24,
    day: ['#edf1f6', '#c8d5e4', '#263952', '#395884'], night: ['#293344', '#516078', '#f0f5ff', '#c8d7f8'] },
  45: { title: 'Sis', icons: ['mist'], raw: [45, 48, 3], temp: 13, probability: 10,
    day: ['#f1f2e5', '#d6d9c4', '#3b4031', '#506129'], night: ['#2b342e', '#505e51', '#f4f6eb', '#dbe9aa'] },
  61: { title: 'Yağmur', icons: ['drizzle'], raw: [63, 65, 53, 61, 3, 80, 2], temp: 18, probability: 72,
    day: ['#eeebff', '#d3c8fc', '#2d204c', '#5832a4'], night: ['#2a224d', '#4c3978', '#f8f3ff', '#d8c1ff'] },
  66: { title: 'Donan yağmur', icons: ['ice-drop', 'mixed-grains'], variants: ['Damla ve buz', 'Karışık taneler'], raw: [66, 57, 67, 71], temp: -1, probability: 75,
    day: ['#edf0ff', '#c7cef5', '#293361', '#384e9f'], night: ['#252e50', '#414e7f', '#f1f4ff', '#c5cfff'] },
  71: { title: 'Kar', icons: ['snow-single'], raw: [71, 73, 75, 77, 3], temp: -3, probability: 69,
    day: ['#e6f9ff', '#bbecf4', '#17414e', '#006272'], night: ['#163640', '#2d5964', '#ecfcff', '#a1edf1'] },
  80: { title: 'Sağanak', icons: ['rain'], raw: [81, 82, 80, 3, 63], temp: 15, probability: 88,
    day: ['#e8eeff', '#b4c5f5', '#232f59', '#304b99'], night: ['#202a50', '#384872', '#f1f5ff', '#becbff'] },
  85: { title: 'Kar sağanağı', icons: ['snow-flurry', 'snow-flurry-{phase}'], variants: ['Açık renkli bulut', 'Güneş veya hilal eşliğinde'], raw: [85, 86, 71, 3], temp: -5, probability: 89,
    day: ['#e7f8f7', '#ace6e2', '#153d40', '#00675e'], night: ['#153b3d', '#2d6163', '#effffc', '#a0f4df'] },
  95: { title: 'Gök gürültülü fırtına', icons: ['thunderstorms-rain'], raw: [95, 96, 99, 82, 3], temp: 16, probability: 95,
    day: ['#f4e9ff', '#d3b7eb', '#432653', '#6b3388'], night: ['#382646', '#614075', '#fff3ff', '#f1c7ff'] },
};

// Mock hourly fixtures mirror Open-Meteo fields. is_day applies to each hour.
// The first record represents the current hour for the selected scenario.
function demoHours(code, day) {
  const condition = conditions[code];
  const start = day ? 14 : 21;
  const rainShape = [1, 1.55, 0.85, 0.48, 0, 1.2, 0, 0.14, 0, 0, 0.1, 0];
  const tempShape = [0, 1, 1, 0, -1, -2, -3, -3, -4, -4, -3, -3, -2, -2, -2, -1, 0, 1, 2, 3, 3, 2, 1, 0];
  return Array.from({ length: 24 }, (_, index) => {
    const hour = (start + index) % 24;
    const weather_code = condition.raw[index % condition.raw.length];
    const moisture = demoAmounts[weather_code] ?? 0;
    const probability = condition.probability + (index ? (index * 13) % 31 - 12 : 0);
    return {
      time: `2026-12-${start + index < 24 ? 26 : 27}T${String(hour).padStart(2, '0')}:00`,
      weather_code,
      is_day: Number(hour >= 7 && hour < 18),
      temperature_2m: condition.temp + tempShape[index] - (day ? 0 : 4),
      precipitation_probability: Math.max(0, Math.min(moisture ? 100 : 30, probability)),
      precipitation: Number((moisture * rainShape[index % rainShape.length]).toFixed(1)),
    };
  });
}
