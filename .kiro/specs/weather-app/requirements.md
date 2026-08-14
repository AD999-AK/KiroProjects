# Requirements Document

## Introduction

A simple front-end weather application built with HTML and JavaScript. The user enters a US city name and the app displays a 5-day weather forecast in a table with weather condition icons. Data is sourced from the Nominatim geocoding API (OpenStreetMap) for city coordinates and the National Weather Service (NWS) public API (api.weather.gov) for forecast data. The app is served locally via a PowerShell HTTP server on localhost:8080.

## Glossary

- **App**: The weather application — the HTML/JavaScript front-end running in the browser.
- **NWS_API**: The National Weather Service public REST API at `https://api.weather.gov`.
- **Geocoder**: The US Census Geocoding REST API used to resolve a city name to lat/lon coordinates.
- **Points_Endpoint**: The NWS `/points/{lat},{lon}` endpoint returning forecast metadata.
- **Forecast_Endpoint**: The NWS forecast URL returned by the Points_Endpoint.
- **HTTP_Server**: The PowerShell-based local HTTP server on `localhost:8080`.
- **Forecast_Table**: The HTML table displaying the 5-day forecast results.

---

## Requirements

### Requirement 1: Local HTTP Server

**User Story:** As a developer, I want to start the app with a PowerShell script, so that I can serve it locally without installing a back-end framework.

#### Acceptance Criteria

1. THE HTTP_Server SHALL serve all files in the application directory over HTTP on `localhost:8080`.
2. WHEN a browser requests `http://localhost:8080/`, THE HTTP_Server SHALL respond with `index.html`.
3. WHEN a browser requests a static asset, THE HTTP_Server SHALL respond with the correct file and appropriate `Content-Type` header (`.html` → `text/html`, `.css` → `text/css`, `.js` → `application/javascript`).
4. IF a requested file does not exist, THEN THE HTTP_Server SHALL respond with an HTTP 404 status code.
5. IF port 8080 is already in use, THEN THE HTTP_Server SHALL NOT start and SHALL display a port conflict error message.

---

### Requirement 2: City Name Entry

**User Story:** As a user, I want to type a US city name and submit it, so that I can look up the weather for any city.

#### Acceptance Criteria

1. THE App SHALL display a text input field and a "Get Weather" submit button.
2. WHEN the user submits a non-empty city name (via button click or Enter key), THE App SHALL begin the weather lookup process.
3. IF the user submits an empty or whitespace-only city name, THEN THE App SHALL display "Please enter a city name." and SHALL NOT make any network request.
4. WHEN a lookup is in progress, THE App SHALL show a loading indicator and disable the submit button.

---

### Requirement 3: City Geocoding and NWS Data Retrieval

**User Story:** As a user, I want the app to find my city's coordinates and fetch weather data from a government source, so that I receive accurate information.

#### Acceptance Criteria

1. WHEN a city name is submitted, THE App SHALL request coordinates from the US Census Geocoding API (`https://geocoding.geo.census.gov/geocoder/locations/onelineaddress`) with `benchmark=Public_AR_Current` and `format=json`.
2. IF the Geocoder returns zero results, THEN THE App SHALL display "City not found. Please check the spelling and try again." and SHALL NOT contact the NWS_API.
3. IF the Geocoder request fails or returns an error, THEN THE App SHALL display "Unable to reach the geocoding service. Please check your internet connection."
4. WHEN valid coordinates are returned, THE App SHALL call the NWS Points_Endpoint (`https://api.weather.gov/points/{lat},{lon}`), extract the `properties.forecast` URL, and then fetch that Forecast_Endpoint.
5. IF either NWS request fails or returns a 4xx/5xx response, THEN THE App SHALL display "Weather data is unavailable for this location."
6. THE App SHALL include a `User-Agent` header on all NWS_API requests (e.g., `WeatherApp/1.0`).

---

### Requirement 4: 5-Day Forecast Table with Icons

**User Story:** As a user, I want to see a 5-day weather forecast in a table with weather icons, so that I can quickly understand upcoming conditions.

#### Acceptance Criteria

1. WHEN forecast data is received, THE App SHALL display the city name above the Forecast_Table.
2. THE Forecast_Table SHALL have one row per forecast day for the next 5 days (daytime periods only), with columns for: Date, Icon, Condition, Temperature (°F), Wind Speed & Direction.
3. EACH row in the Forecast_Table SHALL display an inline weather icon appropriate to the condition (e.g., sun for clear/sunny, cloud for cloudy, rain drops for rain, snowflake for snow, lightning bolt for thunderstorms).
4. IF the `relativeHumidity` value is present in a forecast period, THEN the Forecast_Table SHALL include a Humidity (%) column.
5. WHEN a new city is submitted, THE Forecast_Table SHALL be cleared before the loading indicator is shown.
6. IF the forecast response contains no daytime periods, THEN THE App SHALL display "No forecast data is available for this location."

---

### Requirement 5: Error and State Handling

**User Story:** As a user, I want clear feedback when something goes wrong, so that I understand the problem and know how to proceed.

#### Acceptance Criteria

1. THE App SHALL display all error messages in a dedicated, visually distinct error region styled with a contrasting background or border.
2. WHEN a new city name is submitted, THE App SHALL clear any previously displayed error message before beginning the lookup.
3. WHEN the weather lookup completes (successfully or with an error), THE App SHALL re-enable the submit button and remove the loading indicator.
4. IF any unhandled JavaScript exception occurs during a lookup, THEN THE App SHALL display "An unexpected error occurred. Please try again."
