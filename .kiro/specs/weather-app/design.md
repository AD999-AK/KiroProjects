# Design Document — Weather App

## Overview

A single-page weather application built with plain HTML and vanilla JavaScript. The user types a US city name, the app geocodes it via the US Census API, fetches a 5-day forecast from the National Weather Service (NWS) public API, and renders the results in a table with inline weather condition icons (emoji).

No frameworks, no build tools, no server-side logic. A PowerShell script serves the static files on `localhost:8080`.

### Key Design Decisions

- **No frameworks** — plain DOM manipulation keeps the codebase small and immediately runnable in any browser.
- **Emoji icons** — no external icon assets needed; emoji render inline in all modern browsers.
- **Two-step API chain** — Census Geocoding → NWS `/points` → NWS `/forecast`. Each step can fail independently, so errors are handled at each stage.
- **Single JS file** — all logic in `app.js` to keep the project flat and easy to follow.

---

## Architecture

```
Browser
  └── index.html          (markup + links to app.js / style.css)
  └── app.js              (all client-side logic)
  └── style.css           (minimal styling)

PowerShell HTTP Server (localhost:8080)
  └── Serves the three files above

External APIs (browser fetches directly)
  ├── US Census Geocoding API
  │     https://geocoding.geo.census.gov/geocoder/locations/onelineaddress
  └── NWS API
        https://api.weather.gov/points/{lat},{lon}
        https://api.weather.gov/gridpoints/{office}/{x},{y}/forecast
```

### Request Flow

```
User submits city name
       │
       ▼
Census Geocoder  ──(lat, lon)──▶  NWS /points  ──(forecastUrl)──▶  NWS /forecast
       │                               │                                   │
   not found                      NWS error                          NWS error
   show error                     show error                         show error
                                                                           │
                                                                  render table
```

---

## Components and Interfaces

### `index.html`

Defines the static page structure:

- `#city-input` — text input for city name
- `#search-btn` — "Get Weather" button
- `#loading` — loading indicator (hidden by default)
- `#error-msg` — error region (hidden by default; styled distinctly)
- `#city-heading` — heading displaying the resolved city name
- `#forecast-table` — the forecast results table (hidden until data arrives)

### `style.css`

Minimal styles:

- Center content, readable font
- `.error` — contrasting background/border for error messages
- `.loading` — simple spinner or animated text
- Forecast table: borders, padding, alternating row shading

### `app.js`

All logic is in one file, structured as small, focused functions:

| Function | Responsibility |
|---|---|
| `geocodeCity(cityName)` | Calls Census Geocoding API; returns `{lat, lon, displayName}` or throws |
| `fetchNWSPoints(lat, lon)` | Calls NWS `/points`; returns `forecastUrl` or throws |
| `fetchForecast(forecastUrl)` | Calls NWS forecast endpoint; returns array of period objects or throws |
| `filterDaytimePeriods(periods)` | Filters to daytime-only periods, takes first 5 |
| `mapConditionIcon(shortForecast)` | Maps NWS condition text to an emoji icon |
| `buildForecastTable(periods, cityName)` | Builds and inserts the HTML table into the DOM |
| `handleSearch(event)` | Orchestrates the full lookup; handles all error cases |
| `setLoading(isLoading)` | Toggles loading state (indicator + button disabled) |
| `showError(message)` | Displays a message in the error region |
| `clearUI()` | Clears previous results and errors before a new lookup |

### PowerShell Server (`server.ps1`)

A short script (~30 lines) that:

1. Binds `HttpListener` to `http://localhost:8080/`
2. Maps file extensions to `Content-Type` values
3. Serves files from the script's directory
4. Returns 404 for missing files
5. Checks if the port is already in use before starting and prints a clear error if so

---

## Data Models

### Census Geocoding Response (relevant fields)

```js
// GET https://geocoding.geo.census.gov/geocoder/locations/onelineaddress
//     ?address={city}&benchmark=Public_AR_Current&format=json
{
  result: {
    addressMatches: [
      {
        matchedAddress: "CHICAGO, IL",   // used as display name
        coordinates: {
          x: -87.6298,   // longitude
          y: 41.8781     // latitude
        }
      }
    ]
  }
}
```

### NWS Points Response (relevant fields)

```js
// GET https://api.weather.gov/points/{lat},{lon}
{
  properties: {
    forecast: "https://api.weather.gov/gridpoints/LOT/65,78/forecast"
  }
}
```

### NWS Forecast Period (relevant fields)

```js
// One element of properties.periods[]
{
  name: "Thursday",
  startTime: "2025-01-23T06:00:00-06:00",
  isDaytime: true,
  temperature: 34,
  temperatureUnit: "F",
  windSpeed: "10 mph",
  windDirection: "NW",
  shortForecast: "Partly Cloudy",
  relativeHumidity: { value: 65 }   // may be null/absent
}
```

### Internal Forecast Row Model

```js
{
  date: "Thu Jan 23",        // formatted from startTime
  icon: "⛅",               // from mapConditionIcon()
  condition: "Partly Cloudy",
  tempF: 34,
  wind: "10 mph NW",
  humidity: 65               // null if not present
}
```

### Icon Mapping

```js
// mapConditionIcon(shortForecast) — case-insensitive substring match
"sunny"        | "clear"        → "☀️"
"cloud"        | "overcast"     → "☁️"
"partly"                        → "⛅"
"rain"         | "shower"       → "🌧️"
"snow"         | "blizzard"     → "❄️"
"thunder"      | "storm"        → "⛈️"
"fog"          | "haze"         → "🌫️"
(default)                       → "🌡️"
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Whitespace-only input is always rejected

*For any* string composed entirely of whitespace characters (space, tab, newline, etc.), submitting it as a city name should result in the validation error message being displayed and no network request being initiated.

**Validates: Requirements 2.3**

---

### Property 2: API request URLs are correctly constructed for any input

*For any* city name string, the Census Geocoding fetch URL must contain the URL-encoded city name, `benchmark=Public_AR_Current`, and `format=json`. *For any* valid lat/lon coordinate pair returned by the geocoder, the NWS points fetch URL must be exactly `https://api.weather.gov/points/{lat},{lon}`.

**Validates: Requirements 3.1, 3.4**

---

### Property 3: NWS requests always include User-Agent header

*For any* city name that produces a valid geocoding result, every fetch call made to the NWS API (`api.weather.gov`) must include a `User-Agent` request header with a non-empty value.

**Validates: Requirements 3.6**

---

### Property 4: Forecast table always shows exactly 5 daytime rows

*For any* NWS forecast response that contains at least 5 daytime periods, the rendered `Forecast_Table` must have exactly 5 data rows, each containing Date, Icon, Condition, Temperature, and Wind columns.

**Validates: Requirements 4.2**

---

### Property 5: Icon mapping always returns a valid emoji for any condition string

*For any* `shortForecast` string, `mapConditionIcon()` must return a non-empty string that is a member of the defined emoji set (`☀️`, `☁️`, `⛅`, `🌧️`, `❄️`, `⛈️`, `🌫️`, `🌡️`). The function must never return `undefined`, `null`, or an empty string.

**Validates: Requirements 4.3**

---

### Property 6: Error region is cleared on every new submission

*For any* error message previously displayed in the error region, submitting a new non-empty city name must result in the error region being empty (or hidden) before any new network request is initiated.

**Validates: Requirements 5.2**

---

## Error Handling

Each stage of the pipeline has its own error path:

| Stage | Error Condition | User Message |
|---|---|---|
| Input validation | Empty / whitespace-only city | "Please enter a city name." |
| Census Geocoder | Zero results | "City not found. Please check the spelling and try again." |
| Census Geocoder | Network failure | "Unable to reach the geocoding service. Please check your internet connection." |
| NWS `/points` | 4xx / 5xx / network error | "Weather data is unavailable for this location." |
| NWS `/forecast` | 4xx / 5xx / network error | "Weather data is unavailable for this location." |
| Forecast parsing | No daytime periods | "No forecast data is available for this location." |
| Unhandled exception | Any uncaught JS error | "An unexpected error occurred. Please try again." |

All error messages appear in the `#error-msg` region, which has a distinct background/border. The region is cleared at the start of every new lookup. The submit button and loading indicator are always restored on completion (success or failure) via a `finally` block.

The `handleSearch` function wraps the entire async pipeline in a `try/catch` to ensure unhandled exceptions surface the fallback message rather than silently failing.

---

## Testing Strategy

### Unit Tests

Unit tests cover specific functions and branches with concrete inputs:

- `mapConditionIcon()` — one example per icon bucket ("Sunny", "Cloudy", "Rain", "Snow", "Thunder", "Fog") plus the default fallback
- `filterDaytimePeriods()` — mixed daytime/nighttime arrays; verify exactly 5 daytime rows returned
- `buildForecastTable()` — assert table structure, column headers, row count, humidity column presence/absence
- `geocodeCity()` — mock fetch; assert correct URL constructed, correct error thrown on zero results
- `fetchNWSPoints()` — mock fetch; assert forecast URL extracted correctly
- `handleSearch()` — assert loading state set/unset, error paths triggered, UI cleared between searches
- Server content-type mapping — one assertion per file extension (`.html`, `.css`, `.js`)

### Property-Based Tests

Using [fast-check](https://github.com/dubzzz/fast-check) (JavaScript) with a minimum of 100 iterations per property:

| Property | Generator | Assertion |
|---|---|---|
| **P1** Whitespace rejection | `fc.stringOf(fc.char().filter(c => /\s/.test(c)))` | Error shown; `fetch` not called |
| **P2** URL construction | `fc.string()` for city; `fc.tuple(fc.float(), fc.float())` for lat/lon | URL contains encoded city + params; NWS URL matches pattern |
| **P3** User-Agent header | Valid city names producing geocoder results (mocked) | All NWS `fetch` calls have non-empty `User-Agent` |
| **P4** 5-row table | Arrays of ≥5 daytime + N nighttime periods (arbitrary mix) | Table has exactly 5 rows with required columns |
| **P5** Icon mapping | `fc.string()` — arbitrary forecast strings | Return value is in the defined emoji set; never null/undefined |
| **P6** Error cleared on submit | Any error string previously set in `#error-msg` | After `handleSearch()` starts, `#error-msg` is empty |

Each test is tagged with a comment in the format:
`// Feature: weather-app, Property {N}: {property_text}`

### Integration / Smoke Tests

- **Smoke**: PowerShell server starts and port 8080 responds (manual or scripted)
- **Integration**: Full end-to-end lookup with a known US city (e.g., "Chicago, IL") — verifies the API chain works live
- **Edge cases**: Submit a city with only nighttime periods in NWS response; verify no-data message shown

### Early Prototype Step

Once `index.html`, `app.js`, `style.css`, and `server.ps1` exist and basic city lookup works, open `http://localhost:8080` in the browser for manual user testing before completing remaining features. Run the server with:

```powershell
.\server.ps1
```
