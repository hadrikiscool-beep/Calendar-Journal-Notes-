// SkyMood engine ported from Skymood (Weather.kt + SkyAtmos.kt):
// Real solar position (NOAA), Rayleigh/Mie atmospheric scattering sky palette,
// Open-Meteo geocoding + live weather + air quality, plus optional mood/time preview.

import * as Store from './store.js';

const D2R = Math.PI / 180;
const REFRESH_MS = 30 * 60 * 1000;
const RETRY_MS = 5 * 60 * 1000;

export const CONDITIONS = {
  CLEAR: { id: 'CLEAR', label: 'Clear', icon: '☀️', nightIcon: '🌙' },
  PARTLY_CLOUDY: { id: 'PARTLY_CLOUDY', label: 'Partly cloudy', icon: '⛅', nightIcon: '☁️' },
  CLOUDY: { id: 'CLOUDY', label: 'Cloudy', icon: '☁️', nightIcon: '☁️' },
  FOG: { id: 'FOG', label: 'Misty fog', icon: '🌫️', nightIcon: '🌫️' },
  DRIZZLE: { id: 'DRIZZLE', label: 'Drizzle', icon: '🌦️', nightIcon: '🌧️' },
  RAIN: { id: 'RAIN', label: 'Rain', icon: '🌧️', nightIcon: '🌧️' },
  SNOW: { id: 'SNOW', label: 'Snow', icon: '❄️', nightIcon: '❄️' },
  STORM: { id: 'STORM', label: 'Thunderstorm', icon: '⛈️', nightIcon: '⛈️' },
};

export function conditionFromWmo(code) {
  const c = Number(code);
  if (c === 0) return 'CLEAR';
  if (c === 1 || c === 2) return 'PARTLY_CLOUDY';
  if (c === 3) return 'CLOUDY';
  if (c === 45 || c === 48) return 'FOG';
  if (c >= 51 && c <= 57) return 'DRIZZLE';
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return 'RAIN';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'SNOW';
  if (c >= 95 && c <= 99) return 'STORM';
  return 'CLOUDY';
}

/* ====================================================================== */
/* NOAA Solar Position (SunPos from SkyAtmos.kt)                          */
/* ====================================================================== */

export function sunPosAt(utcSec, lat, lon) {
  const jd = utcSec / 86400 + 2440587.5;
  const t = (jd - 2451545.0) / 36525.0;
  const l0 = (((280.46646 + t * (36000.76983 + t * 0.0003032)) % 360) + 360) % 360;
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const mr = m * D2R;
  const c = Math.sin(mr) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + Math.sin(2 * mr) * (0.019993 - 0.000101 * t)
    + Math.sin(3 * mr) * 0.000289;
  const omega = (125.04 - 1934.136 * t) * D2R;
  const lambda = (l0 + c - 0.00569 - 0.00478 * Math.sin(omega)) * D2R;
  const eps0 = 23.0 + (26.0 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60.0) / 60.0;
  const eps = (eps0 + 0.00256 * Math.cos(omega)) * D2R;
  const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const y = Math.tan(eps / 2) ** 2;
  const l0r = l0 * D2R;
  const eot = (4.0 / D2R) * (
    y * Math.sin(2 * l0r)
    - 2 * e * Math.sin(mr)
    + 4 * e * y * Math.sin(mr) * Math.cos(2 * l0r)
    - 0.5 * y * y * Math.sin(4 * l0r)
    - 1.25 * e * e * Math.sin(2 * mr)
  );
  const minutes = (((utcSec / 60) % 1440) + 1440) % 1440;
  const tst = (((minutes + eot + 4 * lon) % 1440) + 1440) % 1440;
  const ha = (tst / 4 - 180) * D2R;
  const la = lat * D2R;
  const cz = Math.max(-1, Math.min(1, Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(ha)));
  const zen = Math.acos(cz);
  let alt = 90 - zen / D2R;
  const te = Math.tan(alt * D2R);
  if (alt > 85) alt += 0;
  else if (alt > 5) alt += (58.1 / te - 0.07 / (te ** 3) + 0.000086 / (te ** 5)) / 3600;
  else if (alt > -0.575) alt += (1735 + alt * (-518.2 + alt * (103.4 + alt * (-12.79 + alt * 0.711)))) / 3600;
  else alt += (-20.774 / (te || -1e-4)) / 3600;
  const az = ((Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(la) - Math.tan(decl) * Math.cos(la)) / D2R) + 540) % 360;
  return { alt, az, declination: decl / D2R };
}

/* ====================================================================== */
/* Atmospheric Sky Model (ported from SkyModel in SkyAtmos.kt)            */
/* ====================================================================== */

const R_EARTH = 6_360_000;
const R_TOP = 6_440_000;
const H_RAY = 8_000;
const H_MIE = 1_200;
const RAY = [5.8e-6, 13.5e-6, 33.1e-6];
const OZONE = [0.65e-6, 1.881e-6, 0.085e-6];
const CAM_H = 100;
const SAT = 1.45;
const ELEV = [0, 2, 5, 10, 18, 30, 50, 90];
const AZ = [0, 45, 90, 135, 180];
const SHOWN = [-18, 0, -15, 0.02, -12, 0.06, -9, 0.15, -6, 0.32, -3, 0.52, 0, 0.68, 5, 0.84, 10, 0.93, 20, 1.0];
const LIGHT = [-12, 0.26, -9, 0.28, -6, 0.34, -3, 0.45, 0, 0.6, 4, 0.76, 10, 0.9, 25, 1.0];

const skyCache = new Map();
let noonWhite = null;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function curve(x, k) {
  if (x <= k[0]) return k[1];
  let i = 0;
  while (i + 3 < k.length && x > k[i + 2]) i += 2;
  if (i + 3 >= k.length) return k[k.length - 1];
  const f = clamp((x - k[i]) / (k[i + 2] - k[i]), 0, 1);
  const sm = f * f * (3 - 2 * f);
  return k[i + 1] + (k[i + 3] - k[i + 1]) * sm;
}

function density(h, out) {
  out[0] = Math.exp(-h / H_RAY);
  out[1] = Math.exp(-h / H_MIE);
  out[2] = Math.max(0, 1 - Math.abs(h - 25000) / 15000);
}

function sunTransmit(px, py, sx, sy, a, out) {
  const b = px * sx + py * sy;
  const c = px * px + py * py - R_EARTH * R_EARTH;
  if (b < 0 && b * b - c > 0) { out[0] = out[1] = out[2] = 0; return false; }
  const cTop = px * px + py * py - R_TOP * R_TOP;
  const len = -b + Math.sqrt(Math.max(0, b * b - cTop));
  const n = 8;
  let oR = 0, oM = 0, oO = 0;
  const d = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const s = len * (i + 0.5) / n;
    const x = px + sx * s, y = py + sy * s;
    density(Math.sqrt(x * x + y * y) - R_EARTH, d);
    oR += d[0]; oM += d[1]; oO += d[2];
  }
  const ds = len / n;
  for (let k = 0; k < 3; k++) {
    out[k] = Math.exp(-(RAY[k] * oR + a.mie * a.ang[k] * 1.06 * oM + OZONE[k] * oO) * ds);
  }
  return true;
}

function radiance(elev, azFromSun, sunAlt, a, out, trans) {
  const e = elev * D2R, az = azFromSun * D2R, sa = sunAlt * D2R;
  const vx = Math.cos(e) * Math.cos(az), vy = Math.sin(e), vz = Math.cos(e) * Math.sin(az);
  const sx = Math.cos(sa), sy = Math.sin(sa);
  const mu = vx * sx + vy * sy;
  const pr = (3 / (16 * Math.PI)) * (1 + mu * mu);
  const g = a.g;
  const muM = Math.min(mu, 0.9703);
  const pm = (3 / (8 * Math.PI)) * ((1 - g * g) * (1 + muM * muM)) / ((2 + g * g) * ((1 + g * g - 2 * g * muM) ** 1.5));
  const oy = R_EARTH + CAM_H;
  const b = oy * vy;
  const cTop = oy * oy - R_TOP * R_TOP;
  let len = -b + Math.sqrt(Math.max(0, b * b - cTop));
  const cG = oy * oy - R_EARTH * R_EARTH;
  if (b < 0 && b * b - cG > 0) len = -b - Math.sqrt(Math.max(0, b * b - cG));
  const n = 24;
  let tR = 0, tM = 0, tO = 0, prev = 0;
  const acc = [0, 0, 0], d = [0, 0, 0], sun = [0, 0, 0];
  for (let i = 1; i <= n; i++) {
    const f = i / n;
    const s = len * f * f;
    const ds = s - prev;
    const sm = (s + prev) * 0.5;
    prev = s;
    const x = vx * sm, y = oy + vy * sm, z = vz * sm;
    const rr = Math.sqrt(x * x + y * y + z * z);
    const h = rr - R_EARTH;
    density(h, d);
    tR += d[0] * ds; tM += d[1] * ds; tO += d[2] * ds;
    const along = x * sx + y * sy;
    const perp = Math.sqrt(Math.max(0, rr * rr - along * along));
    if (!sunTransmit(along, perp, 1, 0, a, sun)) {
      if (perp < 1) continue;
      const rf = R_EARTH / perp;
      const hLit = rr * rf - R_EARTH;
      if (hLit > 70000) continue;
      sunTransmit(along * rf, R_EARTH + 1, 1, 0, a, sun);
      const fall = Math.exp(-(hLit - h) / 9000) * 0.045;
      for (let k = 0; k < 3; k++) {
        const tv = Math.exp(-(RAY[k] * tR + a.mie * a.ang[k] * 1.06 * tM + OZONE[k] * tO));
        acc[k] += tv * sun[k] * fall * (RAY[k] * d[0] + a.mie * a.ang[k] * d[1]) * ds;
      }
      continue;
    }
    for (let k = 0; k < 3; k++) {
      const tv = Math.exp(-(RAY[k] * tR + a.mie * a.ang[k] * 1.06 * tM + OZONE[k] * tO));
      acc[k] += tv * sun[k] * (RAY[k] * d[0] * (pr + 0.03) + a.mie * a.ang[k] * d[1] * (pm + 0.008)) * ds;
    }
  }
  out[0] = acc[0]; out[1] = acc[1]; out[2] = acc[2];
  if (trans) for (let k = 0; k < 3; k++) trans[k] = Math.exp(-(RAY[k] * tR + a.mie * a.ang[k] * 1.06 * tM + OZONE[k] * tO));
}

function makeAtm(air) {
  const haze = air.aod * (1 + 1.6 * (clamp((air.humidity - 55) / 45, 0, 1) ** 2));
  const wetK = clamp((air.humidity - 60) / 35, 0, 1);
  const alpha = 1.3 - 0.9 * wetK;
  const ang = [(680 / 550) ** -alpha, 1, (440 / 550) ** -alpha];
  return { mie: haze / H_MIE, g: 0.78 + 0.07 * (1 - Math.min(1, haze / 0.5)), ang };
}

function linToSrgb(v) {
  const c = clamp(v, 0, 1);
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * (c ** (1 / 2.4)) - 0.055;
  return Math.round(clamp(s * 255, 0, 255));
}

function rgbCss(r, g, b) {
  return `rgb(${linToSrgb(r)}, ${linToSrgb(g)}, ${linToSrgb(b)})`;
}

function toneRgb(r, g, b) {
  const y = Math.max(1e-9, 0.2126 * r + 0.7152 * g + 0.0722 * b);
  let y2 = 0.88 * (1 - Math.exp(-y * 1.3));
  const yMax = y / Math.max(1e-9, Math.max(r, g, b));
  if (y2 > yMax) y2 = yMax + (y2 - yMax) * 0.25;
  const k = y2 / y;
  let rr = r * k, gg = g * k, bb = b * k;
  const m = Math.max(rr, gg, bb);
  if (m > 1) {
    const w = clamp((m - 1) / m, 0, 1);
    rr = rr / m + (1 - rr / m) * w;
    gg = gg / m + (1 - gg / m) * w;
    bb = bb / m + (1 - bb / m) * w;
  }
  return [clamp(rr, 0, 1), clamp(gg, 0, 1), clamp(bb, 0, 1)];
}

export function computeSkyLook(sunAlt, air) {
  const q = Math.floor(sunAlt * 2) / 2;
  const key = `${q}|${Math.round(air.aod * 20)}|${Math.round(air.humidity / 10)}|${Math.round(air.low * 10)}`;
  if (skyCache.has(key)) return skyCache.get(key);
  if (skyCache.size > 128) skyCache.clear();

  const a = makeAtm(air);
  const ne = ELEV.length;
  const raw = [];
  const tv = [];
  for (let j = 0; j < AZ.length; j++) {
    for (let i = 0; i < ne; i++) {
      const r = [0, 0, 0], t = [0, 0, 0];
      radiance(Math.max(0.3, ELEV[i]), AZ[j], q, a, r, t);
      raw.push(r);
      tv.push(t);
    }
  }
  const avg = [0, 0, 0];
  for (const v of raw) for (let k = 0; k < 3; k++) avg[k] += v[k] / raw.length;
  const tintK = 0.6 + 0.9 * clamp((-q - 2) / 8, 0, 1);
  const tint = [0, 1, 2].map(k => (RAY[k] / RAY[1]) ** tintK);
  const tl = 0.2126 * tint[0] + 0.7152 * tint[1] + 0.0722 * tint[2];
  for (let idx = 0; idx < raw.length; idx++) {
    for (let k = 0; k < 3; k++) raw[idx][k] += (1 - tv[idx][k]) * avg[k] * tint[k] / tl * 0.45;
  }
  const lumOf = v => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  const away = raw.slice(ne * 2).map(lumOf).sort((x, y) => x - y);
  const top = Math.max(...raw.map(lumOf));
  const capK = clamp((-q - 1) / 3, 0, 1);
  const capRatio = 8 - 5.5 * clamp((-q - 4) / 12, 0, 1);
  const mid = Math.max(1e-14, Math.max(away[Math.floor(away.length / 2)], (top / capRatio) * capK));
  const shown = curve(q, SHOWN);
  const exposure = (0.27 * shown) / mid;
  const n0 = clamp(1 - shown / 0.2, 0, 1);
  const nightRGB = [0.004, 0.0055, 0.015];
  const toned = raw.map(v => {
    const y = lumOf(v);
    const cr = Math.max(0, y + (v[0] - y) * SAT) * exposure + nightRGB[0] * n0;
    const cg = Math.max(0, y + (v[1] - y) * SAT) * exposure + nightRGB[1] * n0;
    const cb = Math.max(0, y + (v[2] - y) * SAT) * exposure + nightRGB[2] * n0;
    return toneRgb(cr, cg, cb);
  });

  // Sample zenith, upper, mid, lower, horizon facing slightly toward sun (az=45 deg, j=1)
  const pick = (j, eIdx) => toned[j * ne + eIdx];
  const zenith = pick(2, 7);   // 90 deg
  const upper = pick(1, 5);    // 30 deg
  const middle = pick(1, 3);   // 10 deg
  const lower = pick(0, 2);    // 5 deg toward sun
  const horizon = pick(0, 1);  // 2 deg toward sun

  const day = clamp((q + 6) / 16, 0, 1);
  const stars = clamp(1 - (q + 13) / 7, 0, 1);
  const hr = horizon[0], hb = horizon[2];
  const warm = clamp(((hr - hb) / Math.max(0.05, hr + hb)) * 1.6, 0, 1);
  const glow = warm * clamp((12 - q) / 8, 0, 1) * clamp((q + 14) / 6, 0, 1) * (1 - air.low * 0.6);

  // Average luminance of sky for adaptive text contrast
  const avgSkyLum = (lumOf(zenith) + lumOf(upper) + lumOf(middle)) / 3;

  const res = {
    sunAlt: q,
    day,
    stars,
    glow,
    avgSkyLum,
    zenith,
    upper,
    middle,
    lower,
    horizon,
    css: {
      zenith: rgbCss(...zenith),
      upper: rgbCss(...upper),
      middle: rgbCss(...middle),
      lower: rgbCss(...lower),
      horizon: rgbCss(...horizon),
    },
  };
  skyCache.set(key, res);
  return res;
}

/* ====================================================================== */
/* Open-Meteo API (WeatherApi from Weather.kt)                            */
/* ====================================================================== */

export async function searchPlaces(query) {
  const q = (query || '').trim();
  if (!q) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&format=json&name=${encodeURIComponent(q)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return (data.results || []).map(o => ({
    name: o.name,
    admin: o.admin1 || '',
    country: o.country || '',
    lat: o.latitude,
    lon: o.longitude,
    timezone: o.timezone || '',
    display: [o.name, o.admin1, o.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', '),
  }));
}

export async function fetchWeatherFor(lat, lon) {
  const fUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,weather_code,is_day,relative_humidity_2m,cloud_cover_low,cloud_cover_mid,cloud_cover_high&timezone=auto`;
  const res = await fetch(fUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const c = data.current || {};
  let aod = NaN;
  try {
    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=aerosol_optical_depth&timezone=auto`;
    const aqRes = await fetch(aqUrl);
    if (aqRes.ok) {
      const aq = await aqRes.json();
      aod = Number(aq.current && aq.current.aerosol_optical_depth);
    }
  } catch { /* optional */ }
  return {
    code: Number(c.weather_code ?? 2),
    isDay: Number(c.is_day ?? 1) === 1,
    tempC: Number(c.temperature_2m ?? 20),
    humidity: Number.isFinite(c.relative_humidity_2m) ? Number(c.relative_humidity_2m) : 55,
    cloudLow: Number.isFinite(c.cloud_cover_low) ? Number(c.cloud_cover_low) : 0,
    cloudMid: Number.isFinite(c.cloud_cover_mid) ? Number(c.cloud_cover_mid) : 20,
    cloudHigh: Number.isFinite(c.cloud_cover_high) ? Number(c.cloud_cover_high) : 15,
    aod: Number.isFinite(aod) ? aod : 0.12,
    utcOffsetSec: Number.isFinite(data.utc_offset_seconds) ? Number(data.utc_offset_seconds) : null,
    timezone: data.timezone || '',
    fetchedAt: Date.now(),
  };
}

/* ====================================================================== */
/* Persisted Settings & Live Refresh State                                */
/* ====================================================================== */

const DEFAULT_CFG = {
  enabled: false,         // master optional toggle for SkyMood live weather & time
  place: null,            // { name, admin, country, lat, lon, display, timezone }
  weather: null,          // latest WeatherNow from Open-Meteo
  previewTime: 'auto',    // 'auto' | 'dawn' | 'morning' | 'noon' | 'golden' | 'dusk' | 'night'
  previewCond: 'auto',    // 'auto' | 'CLEAR' | 'PARTLY_CLOUDY' | 'CLOUDY' | 'FOG' | 'DRIZZLE' | 'RAIN' | 'SNOW' | 'STORM'
};

const listeners = new Set();
let inFlight = false;
let lastFailure = 0;
let tickTimer = 0;

export function getConfig() {
  return { ...DEFAULT_CFG, ...(Store.getKv('skymood', {}) || {}) };
}

export async function setConfig(patch) {
  const next = { ...getConfig(), ...patch };
  await Store.setKv('skymood', next);
  notify();
  return next;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  for (const fn of listeners) {
    try { fn(getSkyState()); } catch { /* ignore */ }
  }
}

export async function setPlace(place) {
  const cfg = await setConfig({ place, enabled: true });
  await refreshWeather(true);
  return cfg;
}

export async function refreshWeather(force = false) {
  const cfg = getConfig();
  if (!cfg.place || !Number.isFinite(cfg.place.lat)) return null;
  const now = Date.now();
  const fetchedAt = (cfg.weather && cfg.weather.fetchedAt) || 0;
  if (!force && (now - fetchedAt < REFRESH_MS || now - lastFailure < RETRY_MS)) return cfg.weather;
  if (inFlight) return cfg.weather;
  inFlight = true;
  try {
    const w = await fetchWeatherFor(cfg.place.lat, cfg.place.lon);
    await setConfig({ weather: w });
    return w;
  } catch (err) {
    lastFailure = Date.now();
    return cfg.weather;
  } finally {
    inFlight = false;
  }
}

export function startAutoUpdates() {
  if (tickTimer) return;
  const cfg = getConfig();
  if (cfg.enabled && cfg.place) refreshWeather(false);
  // Update sun position every 2 minutes and refresh weather every 30 minutes
  tickTimer = setInterval(() => {
    const c = getConfig();
    if (!c.enabled) return;
    if (c.place) refreshWeather(false);
    notify();
  }, 120_000);
}

/* ====================================================================== */
/* Current Computed Sky & Weather State                                   */
/* ====================================================================== */

const PREVIEW_ALT = {
  dawn: 1.5,
  morning: 22,
  noon: 58,
  golden: 6,
  dusk: -4.5,
  night: -22,
};

function mixRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function overcastTint(rgb, overcast, day) {
  const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const grey = day > 0.2 ? [lum * 0.88, lum * 0.92, lum * 0.98] : [lum * 0.55, lum * 0.62, lum * 0.75];
  return mixRgb(rgb, grey, overcast * 0.68);
}

export function formatPlaceTime(cfg) {
  const now = Date.now();
  const off = cfg.weather && Number.isFinite(cfg.weather.utcOffsetSec) ? cfg.weather.utcOffsetSec : null;
  if (off !== null) {
    const d = new Date(now + off * 1000);
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
  const d = new Date(now);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function getSkyState(overrideCfg) {
  const cfg = overrideCfg || getConfig();
  const hasPlace = !!(cfg.place && Number.isFinite(cfg.place.lat));
  const lat = hasPlace ? cfg.place.lat : 14.6;
  const lon = hasPlace ? cfg.place.lon : (-(new Date().getTimezoneOffset() / 60) * 15);
  const w = cfg.weather;

  let sunAlt;
  if (cfg.previewTime && cfg.previewTime !== 'auto' && cfg.previewTime in PREVIEW_ALT) {
    sunAlt = PREVIEW_ALT[cfg.previewTime];
  } else {
    sunAlt = sunPosAt(Date.now() / 1000, lat, lon).alt;
  }

  let cond = 'PARTLY_CLOUDY';
  if (cfg.previewCond && cfg.previewCond !== 'auto' && CONDITIONS[cfg.previewCond]) {
    cond = cfg.previewCond;
  } else if (w && Number.isFinite(w.code)) {
    cond = conditionFromWmo(w.code);
  }

  const overcastMap = { CLEAR: 0, PARTLY_CLOUDY: 0.22, CLOUDY: 0.62, FOG: 0.72, DRIZZLE: 0.7, RAIN: 0.82, SNOW: 0.72, STORM: 0.92 };
  const overcast = overcastMap[cond] ?? 0.25;

  const air = {
    aod: (w && Number.isFinite(w.aod) ? clamp(w.aod, 0.03, 1.5) : 0.14) + (cond === 'FOG' ? 0.5 : 0),
    humidity: w && Number.isFinite(w.humidity) ? w.humidity : (cond === 'FOG' || cond === 'RAIN' ? 88 : 58),
    low: cond === 'CLEAR' ? 0 : Math.max((w && Number.isFinite(w.cloudLow) ? w.cloudLow / 100 : 0), overcast * 0.7),
    mid: cond === 'CLEAR' ? 0 : Math.max((w && Number.isFinite(w.cloudMid) ? w.cloudMid / 100 : 0.2), overcast * 0.5),
    high: cond === 'CLEAR' ? 0.05 : (w && Number.isFinite(w.cloudHigh) ? w.cloudHigh / 100 : 0.2),
  };

  const look = computeSkyLook(sunAlt, air);
  const z = overcastTint(look.zenith, overcast, look.day);
  const u = overcastTint(look.upper, overcast, look.day);
  const m = overcastTint(look.middle, overcast, look.day);
  const lo = overcastTint(look.lower, overcast, look.day);
  const h = overcastTint(look.horizon, overcast, look.day);

  const stormDark = cond === 'STORM' ? 0.52 : cond === 'RAIN' ? 0.76 : 1;
  const darkScale = c => c.map(v => v * stormDark);
  const stops = [z, u, m, lo, h].map(darkScale).map(c => rgbCss(...c));
  const gradient = `linear-gradient(180deg, ${stops[0]} 0%, ${stops[1]} 26%, ${stops[2]} 54%, ${stops[3]} 78%, ${stops[4]} 100%)`;

  const isNight = look.day < 0.35;
  const isDusk = look.glow > 0.22 && look.day >= 0.15 && look.day <= 0.82;
  const ui = (look.avgSkyLum * stormDark > 0.23 && !isNight && cond !== 'STORM') ? 'light' : 'dark';
  const condDef = CONDITIONS[cond] || CONDITIONS.PARTLY_CLOUDY;

  const phaseLabel = sunAlt < -10 ? 'Night'
    : sunAlt < -1 ? 'Twilight'
    : sunAlt < 9 ? 'Golden hour'
    : sunAlt < 26 ? 'Morning / Afternoon'
    : 'Daylight';

  return {
    enabled: !!cfg.enabled,
    hasPlace,
    place: cfg.place,
    tempC: w && Number.isFinite(w.tempC) ? Math.round(w.tempC) : null,
    timeStr: formatPlaceTime(cfg),
    cond,
    condLabel: condDef.label,
    condIcon: isNight ? condDef.nightIcon : condDef.icon,
    phaseLabel,
    sunAlt,
    day: look.day,
    stars: look.stars * (1 - overcast * 0.85),
    glow: look.glow,
    overcast,
    isNight,
    isDusk,
    ui,
    stops,
    gradient,
    previewActive: cfg.previewTime !== 'auto' || cfg.previewCond !== 'auto',
  };
}

/* ====================================================================== */
/* Weather & Celestial HTML Overlay Builder (shared by Menu + Note themes)*/
/* ====================================================================== */

function seeded(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const f2 = n => Math.round(n * 100) / 100;

export function buildWeatherOverlayHtml(state, { dense = true } = {}) {
  const parts = [];
  const r = seeded(7717);

  // Stars at night / twilight
  if (state.stars > 0.08) {
    const count = Math.round((dense ? 52 : 24) * state.stars);
    let starsHtml = '';
    for (let i = 0; i < count; i++) {
      const sz = f2(0.18 + r() * 0.48);
      const op = f2((0.35 + r() * 0.65) * state.stars);
      const tw = r() < 0.6 ? ' tw' : '';
      starsHtml += `<span class="pt${tw}" style="left:${f2(r() * 100)}%;top:${f2(r() * 58)}%;width:${sz}cqmin;height:${sz}cqmin;background:#fff8e6;opacity:${op};--d:${f2(1.8 + r() * 3.2)}s;--dl:-${f2(r() * 4)}s"></span>`;
    }
    parts.push(`<div class="sm-stars">${starsHtml}</div>`);
  }

  // Sun or Moon orb
  if (!state.isNight && state.overcast < 0.82) {
    const topPct = f2(clamp(58 - state.sunAlt * 0.9, 8, 66));
    const glowOp = f2(clamp(1 - state.overcast * 0.9, 0.15, 0.95));
    const col = state.sunAlt < 12 ? '#ffbe6b' : '#fff7dc';
    parts.push(`<span class="sm-orb sm-sun" style="top:${topPct}%;opacity:${glowOp};--orb:${col}"></span>`);
  } else if (state.isNight && state.overcast < 0.78) {
    const op = f2(clamp((1 - state.overcast) * (1 - state.day * 2), 0.25, 0.95));
    parts.push(`<span class="sm-orb sm-moon" style="top:14%;opacity:${op}"></span>`);
  }

  // Clouds
  if (state.cond !== 'CLEAR') {
    const nClouds = state.cond === 'PARTLY_CLOUDY' ? 3 : 6;
    const cloudCol = state.isNight
      ? 'rgba(130, 152, 190, 0.24)'
      : state.isDusk
        ? 'rgba(255, 196, 178, 0.44)'
        : state.cond === 'STORM'
          ? 'rgba(54, 62, 82, 0.58)'
          : 'rgba(255, 255, 255, 0.46)';
    let ch = '';
    for (let i = 0; i < nClouds; i++) {
      const top = f2(6 + (i / nClouds) * 34 + r() * 8);
      const w = f2(38 + r() * 34);
      const dur = f2(28 + r() * 24);
      const dl = f2(-r() * dur);
      ch += `<span class="sm-cloud" style="top:${top}%;width:${w}%;--cc:${cloudCol};--cd:${dur}s;--cdl:${dl}s"></span>`;
    }
    parts.push(`<div class="sm-clouds">${ch}</div>`);
  }

  // Fog / Mist
  if (state.cond === 'FOG') {
    parts.push('<div class="sm-fog"></div>');
  }

  // Drizzle / Rain / Storm
  if (state.cond === 'DRIZZLE' || state.cond === 'RAIN' || state.cond === 'STORM') {
    const nDrops = dense
      ? (state.cond === 'DRIZZLE' ? 28 : state.cond === 'STORM' ? 68 : 48)
      : (state.cond === 'DRIZZLE' ? 14 : 26);
    const speed = state.cond === 'DRIZZLE' ? [1.2, 1.9] : state.cond === 'STORM' ? [0.45, 0.85] : [0.65, 1.15];
    const dropCol = state.isNight ? 'rgba(195,220,255,.55)' : 'rgba(225,238,255,.65)';
    let rh = '';
    for (let i = 0; i < nDrops; i++) {
      const d = f2(speed[0] + r() * (speed[1] - speed[0]));
      const h = f2(state.cond === 'DRIZZLE' ? 2.5 : 4.2);
      rh += `<div class="fall" style="left:${f2(r() * 100)}%;font-size:${f2(1 + r() * 0.8)}cqmin;--d:${d}s;--dl:-${f2(r() * d)}s"><div class="sy" style="--sx:0;--sd:3s;--r0:10deg;--r1:10deg"><i style="width:.12em;height:${h}em;background:linear-gradient(transparent,${dropCol})"></i></div></div>`;
    }
    parts.push(`<div class="sm-rain">${rh}</div>`);
    if (state.cond === 'STORM') {
      parts.push('<div class="sm-lightning"></div>');
    }
  }

  // Snow
  if (state.cond === 'SNOW') {
    const nFlakes = dense ? 46 : 22;
    let sh = '';
    for (let i = 0; i < nFlakes; i++) {
      const d = f2(8 + r() * 10);
      const sz = f2(0.55 + r() * 0.95);
      sh += `<div class="fall" style="left:${f2(r() * 100)}%;font-size:${sz}cqmin;--d:${d}s;--dl:-${f2(r() * d)}s"><div class="sy" style="--sx:${f2(1.8 * (r() < 0.5 ? -1 : 1))};--sd:${f2(2.4 + r() * 3)}s;--r0:0deg;--r1:0deg"><i style="width:1em;height:1em;border-radius:50%;background:#fff;opacity:${f2(0.55 + r() * 0.45)}"></i></div></div>`;
    }
    parts.push(`<div class="sm-snow">${sh}</div>`);
  }

  return parts.join('');
}
