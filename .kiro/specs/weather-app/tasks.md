# Implementation Plan: Weather App

## Overview

Flat, 6-task implementation plan for a plain HTML/JS weather app served by a PowerShell HTTP server. Tasks build incrementally from server setup through core functionality, a prototype review, polish, and property-based tests.

## Tasks

- [ ] 1. Create project file structure and PowerShell HTTP server (`server.ps1`)
  - Create the project directory with `index.html`, `style.css`, `app.js`, and `server.ps1` as empty placeholder files
  - Implement `server.ps1`: bind `HttpListener` to `http://localhost:8080/`, map `.html`/`.css`/`.js` extensions to correct `Content-Type` values, serve files from the script directory, return 404 for missing files, and print a clear error message if port 8080 is already in use
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [ ] 2. Build HTML structure and CSS styling (`index.html`, `style.css`)
  - Write `index.html` with `#city-input`, `#search-btn`, `#loading` (hidden by default), `#error-msg` (hidden by default), `#city-heading`, and `#forecast-table`; link `style.css` and `app.js`
  - Write `style.css` with centered layout, readable font, `.error` class (contrasting background/border), `.loading` class, and forecast table styles (borders, padding, alternating row shading)
  - _Requirements: 2.1, 4.1, 5.1_

- [ ] 3. Implement core JavaScript: geocoding, NWS API fetch, and 5-day forecast table with emoji icons (`app.js`)
  - Implement all functions: `geocodeCity()`, `fetchNWSPoints()`, `fetchForecast()`, `filterDaytimePeriods()`, `mapConditionIcon()`, `buildForecastTable()`, `handleSearch()`, `setLoading()`, `showError()`, and `clearUI()`
  - `geocodeCity()` must call the Census Geocoding API with `benchmark=Public_AR_Current&format=json`; `fetchNWSPoints()` and `fetchForecast()` must include a `User-Agent` header on all NWS requests; `mapConditionIcon()` must return an emoji from the defined set (`☀️ ☁️ ⛅ 🌧️ ❄️ ⛈️ 🌫️ 🌡️`) via case-insensitive substring match
  - `buildForecastTable()` must render Date, Icon, Condition, Temperature (°F), Wind columns and a conditional Humidity (%) column; `handleSearch()` must call `clearUI()` then `setLoading(true)` before any network request and restore state in a `finally` block
  - _Requirements: 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [ ] 4. PROTOTYPE REVIEW — start the server and verify basic functionality in the browser
  - Run `.\server.ps1` in a terminal and open `http://localhost:8080` in a browser
  - Submit a known US city (e.g., "Chicago, IL") and confirm the 5-day forecast table renders with emoji icons
  - Report any visual or functional issues before proceeding to task 5
  - _Requirements: 1.1, 1.2, 2.2, 4.2, 4.3_

- [ ] 5. Add error handling, edge cases, and loading state polish
  - Validate that submitting an empty or whitespace-only city name shows "Please enter a city name." and makes no network request; clear the error region and forecast table at the start of every new lookup
  - Wire up all error messages: "City not found…" (zero geocoder results), "Unable to reach the geocoding service…" (geocoder network failure), "Weather data is unavailable for this location." (NWS 4xx/5xx), "No forecast data is available for this location." (no daytime periods), "An unexpected error occurred. Please try again." (unhandled exception via outer `try/catch`)
  - Ensure `setLoading(true)` disables `#search-btn` and shows `#loading`; `setLoading(false)` in the `finally` block re-enables the button and hides the indicator regardless of outcome
  - _Requirements: 2.3, 2.4, 3.2, 3.3, 3.5, 4.6, 5.1, 5.2, 5.3, 5.4_

- [ ]* 6. Write property-based tests using fast-check (Properties 1–6)
  - Install `fast-check` as a dev dependency and create `app.test.js` (or equivalent); each test must be tagged with a comment in the format `// Feature: weather-app, Property {N}: {property_text}`
  - **Property 1: Whitespace rejection** — generator: `fc.stringOf(fc.char().filter(c => /\s/.test(c)))`; assertion: error message shown, `fetch` not called — **Validates: Requirements 2.3**
  - **Property 2: URL construction** — generator: `fc.string()` for city, `fc.tuple(fc.float(), fc.float())` for lat/lon; assertion: Census URL contains encoded city + required params, NWS URL matches `https://api.weather.gov/points/{lat},{lon}` — **Validates: Requirements 3.1, 3.4**
  - **Property 3: User-Agent header** — generator: mocked valid geocoder results; assertion: every fetch call to `api.weather.gov` carries a non-empty `User-Agent` header — **Validates: Requirements 3.6**
  - **Property 4: Exactly 5 daytime table rows** — generator: arrays of ≥5 daytime + N nighttime periods; assertion: `#forecast-table` has exactly 5 `<tr>` data rows with all required columns — **Validates: Requirements 4.2**
  - **Property 5: Icon mapping always returns a valid emoji** — generator: `fc.string()` for arbitrary forecast strings; assertion: return value is a member of `{☀️, ☁️, ⛅, 🌧️, ❄️, ⛈️, 🌫️, 🌡️}`, never `null`/`undefined`/empty — **Validates: Requirements 4.3**
  - **Property 6: Error region cleared on every new submission** — generator: any non-empty error string previously set in `#error-msg`; assertion: after `handleSearch()` begins, `#error-msg` is empty before any network response — **Validates: Requirements 5.2**
  - _Requirements: 2.3, 3.1, 3.4, 3.6, 4.2, 4.3, 5.2_

## Notes

- Task 6 is marked optional (`*`) and can be skipped for a faster MVP
- Task 4 is a manual prototype review checkpoint — it should not be skipped; it gates tasks 5 and 6
- All tasks are flat (no sub-tasks) per project constraint
- Each task references specific requirements for traceability
- fast-check requires a minimum of 100 iterations per property (default behavior)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6"] }
  ]
}
```
