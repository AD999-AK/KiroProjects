# Tech Stack

## Core

- **HTML5** — static markup (`index.html`)
- **Vanilla JavaScript (ES6+)** — no frameworks, no build tools (`app.js`)
- **CSS3** — plain stylesheet (`style.css`)
- **PowerShell** — local HTTP server (`server.ps1`) using `System.Net.HttpListener`

## External APIs

- **US Census Geocoding API** — resolves city name to lat/lon
  - `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address={city}&benchmark=Public_AR_Current&format=json`
- **National Weather Service (NWS) API** — no API key required
  - Points: `https://api.weather.gov/points/{lat},{lon}`
  - Forecast: URL returned by the points endpoint
  - All NWS requests must include a `User-Agent` header (e.g., `WeatherApp/1.0`)

## Testing

- **[fast-check](https://github.com/dubzzz/fast-check)** — property-based testing (dev dependency)
- Test file: `app.test.js`
- Minimum 100 iterations per property

## Common Commands

### Start the local server
```powershell
.\server.ps1
```
Then open `http://localhost:8080` in a browser.

### Run tests
```powershell
# Install fast-check if not already installed
npm install --save-dev fast-check

# Run tests (single pass, no watch mode)
npx jest --testPathPattern=app.test.js
```

> No transpilation, bundling, or build step required. Files are served as-is.
