// app.js — Weather App core logic

// ── API constants ──────────────────────────────────────────────────────────────
const CENSUS_BASE = 'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress';
const NWS_BASE    = 'https://api.weather.gov';
const NWS_HEADERS = { 'User-Agent': 'WeatherApp/1.0' };

// ── geocodeCity ────────────────────────────────────────────────────────────────
// Calls the US Census Geocoding API.
// Returns { lat, lon, displayName } or throws an error with a user-facing message.
async function geocodeCity(cityName) {
  const url = `${CENSUS_BASE}?address=${encodeURIComponent(cityName)}&benchmark=Public_AR_Current&format=json`;

  let response;
  try {
    response = await fetch(url);
  } catch (_) {
    const err = new Error('Unable to reach the geocoding service. Please check your internet connection.');
    err.type = 'geocoder_network';
    throw err;
  }

  if (!response.ok) {
    const err = new Error('Unable to reach the geocoding service. Please check your internet connection.');
    err.type = 'geocoder_network';
    throw err;
  }

  const data = await response.json();
  const matches = data?.result?.addressMatches;

  if (!matches || matches.length === 0) {
    const err = new Error('City not found. Please check the spelling and try again.');
    err.type = 'city_not_found';
    throw err;
  }

  const match = matches[0];
  return {
    lat: match.coordinates.y,
    lon: match.coordinates.x,
    displayName: match.matchedAddress
  };
}

// ── fetchNWSPoints ─────────────────────────────────────────────────────────────
// Calls NWS /points/{lat},{lon}.
// Returns the forecast URL string or throws.
async function fetchNWSPoints(lat, lon) {
  const url = `${NWS_BASE}/points/${lat},${lon}`;

  let response;
  try {
    response = await fetch(url, { headers: NWS_HEADERS });
  } catch (_) {
    const err = new Error('Weather data is unavailable for this location.');
    err.type = 'nws_error';
    throw err;
  }

  if (!response.ok) {
    const err = new Error('Weather data is unavailable for this location.');
    err.type = 'nws_error';
    throw err;
  }

  const data = await response.json();
  const forecastUrl = data?.properties?.forecast;

  if (!forecastUrl) {
    const err = new Error('Weather data is unavailable for this location.');
    err.type = 'nws_error';
    throw err;
  }

  return forecastUrl;
}

// ── fetchForecast ──────────────────────────────────────────────────────────────
// Calls the NWS forecast endpoint.
// Returns the array of period objects or throws.
async function fetchForecast(forecastUrl) {
  let response;
  try {
    response = await fetch(forecastUrl, { headers: NWS_HEADERS });
  } catch (_) {
    const err = new Error('Weather data is unavailable for this location.');
    err.type = 'nws_error';
    throw err;
  }

  if (!response.ok) {
    const err = new Error('Weather data is unavailable for this location.');
    err.type = 'nws_error';
    throw err;
  }

  const data = await response.json();
  const periods = data?.properties?.periods;

  if (!periods || periods.length === 0) {
    const err = new Error('No forecast data is available for this location.');
    err.type = 'no_periods';
    throw err;
  }

  return periods;
}

// ── filterDaytimePeriods ───────────────────────────────────────────────────────
// Filters to daytime-only periods and returns the first 5.
function filterDaytimePeriods(periods) {
  return periods.filter(p => p.isDaytime === true).slice(0, 5);
}

// ── mapConditionIcon ───────────────────────────────────────────────────────────
// Maps an NWS shortForecast string to a weather emoji via case-insensitive substring match.
function mapConditionIcon(shortForecast) {
  const s = (shortForecast || '').toLowerCase();

  if (s.includes('sunny') || s.includes('clear'))     return '☀️';
  if (s.includes('partly'))                            return '⛅';
  if (s.includes('cloud') || s.includes('overcast'))  return '☁️';
  if (s.includes('rain') || s.includes('shower'))     return '🌧️';
  if (s.includes('snow') || s.includes('blizzard'))   return '❄️';
  if (s.includes('thunder') || s.includes('storm'))   return '⛈️';
  if (s.includes('fog') || s.includes('haze'))        return '🌫️';

  return '🌡️';
}

// ── buildForecastTable ─────────────────────────────────────────────────────────
// Builds and inserts the forecast HTML table into the DOM.
// Adds a Humidity column only when relativeHumidity data is present in any period.
function buildForecastTable(periods, cityName) {
  const hasHumidity = periods.some(p => p.relativeHumidity && p.relativeHumidity.value != null);

  // Update the city heading
  const heading = document.getElementById('city-heading');
  heading.textContent = cityName;

  const table = document.getElementById('forecast-table');

  // Build a fresh thead (handles conditional humidity column)
  const existingThead = table.querySelector('thead');
  if (existingThead) {
    table.removeChild(existingThead);
  }

  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  const columns = ['Date', 'Icon', 'Condition', 'Temperature (°F)', 'Wind'];
  if (hasHumidity) columns.push('Humidity (%)');

  columns.forEach(col => {
    const th = document.createElement('th');
    th.textContent = col;
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);
  table.insertBefore(thead, table.querySelector('tbody'));

  // Populate tbody
  const tbody = table.querySelector('tbody');
  tbody.innerHTML = '';

  periods.forEach(period => {
    const row = document.createElement('tr');

    // Date — formatted from startTime
    const date = period.startTime
      ? new Date(period.startTime).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      : period.name || '';

    // Icon
    const icon = mapConditionIcon(period.shortForecast);

    // Wind — combine speed and direction if both present
    const wind = [period.windSpeed, period.windDirection].filter(Boolean).join(' ');

    const cells = [
      date,
      icon,
      period.shortForecast || '',
      `${period.temperature}`,
      wind
    ];

    if (hasHumidity) {
      const humidity = (period.relativeHumidity && period.relativeHumidity.value != null)
        ? period.relativeHumidity.value
        : '—';
      cells.push(humidity);
    }

    cells.forEach(value => {
      const td = document.createElement('td');
      td.textContent = value;
      row.appendChild(td);
    });

    tbody.appendChild(row);
  });

  table.hidden = false;
}

// ── setLoading ─────────────────────────────────────────────────────────────────
// Shows/hides the loading indicator and disables/enables the search button.
function setLoading(isLoading) {
  const loading = document.getElementById('loading');
  const btn     = document.getElementById('search-btn');

  loading.hidden = !isLoading;
  btn.disabled   = isLoading;
}

// ── showError ──────────────────────────────────────────────────────────────────
// Displays a message in the #error-msg region.
function showError(message) {
  const errorEl = document.getElementById('error-msg');
  errorEl.textContent = message;
  errorEl.hidden = false;
}

// ── clearUI ────────────────────────────────────────────────────────────────────
// Clears previous results and errors before a new lookup.
function clearUI() {
  const errorEl  = document.getElementById('error-msg');
  const table    = document.getElementById('forecast-table');
  const heading  = document.getElementById('city-heading');

  errorEl.textContent = '';
  errorEl.hidden = true;

  table.hidden = true;
  const tbody = table.querySelector('tbody');
  if (tbody) tbody.innerHTML = '';

  heading.textContent = '';
}

// ── handleSearch ───────────────────────────────────────────────────────────────
// Orchestrates the full lookup pipeline.
async function handleSearch(event) {
  if (event) event.preventDefault();

  const input    = document.getElementById('city-input');
  const cityName = input.value.trim();

  // Validate input before any network request
  if (!cityName) {
    showError('Please enter a city name.');
    return;
  }

  // Clear previous state and show loading BEFORE any network request
  clearUI();
  setLoading(true);

  try {
    const { lat, lon, displayName } = await geocodeCity(cityName);
    const forecastUrl = await fetchNWSPoints(lat, lon);
    const periods     = await fetchForecast(forecastUrl);

    const daytimePeriods = filterDaytimePeriods(periods);

    if (daytimePeriods.length === 0) {
      showError('No forecast data is available for this location.');
      return;
    }

    buildForecastTable(daytimePeriods, displayName);

  } catch (err) {
    // Known errors already have user-facing messages; unknown ones get the fallback
    const knownTypes = ['geocoder_network', 'city_not_found', 'nws_error', 'no_periods'];
    if (err.type && knownTypes.includes(err.type)) {
      showError(err.message);
    } else {
      showError('An unexpected error occurred. Please try again.');
    }
  } finally {
    setLoading(false);
  }
}

// ── Event wiring ───────────────────────────────────────────────────────────────
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    const btn   = document.getElementById('search-btn');
    const input = document.getElementById('city-input');

    btn.addEventListener('click', handleSearch);

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSearch(e);
    });
  });
}

// ── Exports (for testing only) ─────────────────────────────────────────────────
if (typeof module !== 'undefined') {
  module.exports = {
    mapConditionIcon,
    filterDaytimePeriods,
    buildForecastTable,
    handleSearch,
    geocodeCity,
    fetchNWSPoints,
    fetchForecast,
    setLoading,
    showError,
    clearUI,
    CENSUS_BASE,
    NWS_BASE,
    NWS_HEADERS
  };
}
