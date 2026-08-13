# Requirements Document

## Introduction

A front-end-only weather application built with HTML and JavaScript that displays current weather conditions for a US city entered by the user. The application fetches data from the National Weather Service (NWS) public API (api.weather.gov) and is served locally via a PowerShell HTTP server on localhost:8080.

## Glossary

- **App**: The weather application — the HTML/JavaScript front-end running in the browser.
- **NWS_API**: The National Weather Service public REST API hosted at `https://api.weather.gov`.
- **City_Input**: The text field where the user types a US city name.
- **Weather_Display**: The section of the page that renders current weather conditions.
- **HTTP_Server**: The PowerShell-based local HTTP server that serves the application on `localhost:8080`.
- **Points_Endpoint**: The NWS `/points/{lat},{lon}` endpoint that returns metadata about a geographic location.
- **Forecast_Endpoint**: The NWS hourly or general forecast endpoint URL returned by the Points_Endpoint.
- **Geocoder**: The US Census Geocoding REST API used to resolve a city name to a latitude/longitude coordinate pair.

---

## Requirements

### Requirement 1: Local HTTP Server

**User Story:** As a developer, I want to start the application with a PowerShell script, so that I can serve the app locally without installing a back-end framework.

#### Acceptance Criteria

1. THE HTTP_Server SHALL serve all files and subdirectories in the application directory over HTTP on `localhost:8080`.
2. WHEN a browser requests `http://localhost:8080/`, THE HTTP_Server SHALL respond with the `index.html` file.
3. WHEN a browser requests a static asset, THE HTTP_Server SHALL respond with the correct file and a `Content-Type` header matching the file extension: `text/html` for `.html`, `text/css` for `.css`, `application/javascript` for `.js`, `application/json` for `.json`, `image/png` for `.png`, `image/jpeg` for `.jpg`/`.jpeg`, and `image/svg+xml` for `.svg`.
4. IF a requested file does not exist, THEN THE HTTP_Server SHALL respond with an HTTP 404 status code.
5. WHEN the PowerShell script is executed, THE HTTP_Server SHALL be ready to accept connections within 5 seconds.
6. IF port 8080 is already in use when the script is executed, THEN THE HTTP_Server SHALL NOT start and SHALL display an error message indicating the port conflict.

---

### Requirement 2: City Name Entry

**User Story:** As a user, I want to type a US city name into a text field and submit it, so that I can look up weather for any city I choose.

#### Acceptance Criteria

1. THE App SHALL display a text input field labeled "Enter a US city name" and a submit button labeled "Get Weather".
2. WHEN the user submits the form with a non-empty city name, THE App SHALL begin the weather lookup process.
3. IF the user submits the form with an empty city name or a city name consisting only of whitespace, THEN THE App SHALL display the message "Please enter a city name." and SHALL NOT initiate a network request.
4. WHEN a lookup is in progress, THE App SHALL display a loading indicator and SHALL disable the submit button to prevent duplicate submissions.
5. THE App SHALL allow form submission by pressing the Enter key while the City_Input field is focused, producing the same behavior as clicking the submit button.

---

### Requirement 3: City Name Geocoding

**User Story:** As a user, I want the app to find the geographic coordinates for my city, so that the correct NWS data can be retrieved.

#### Acceptance Criteria

1. WHEN a city name is submitted, THE App SHALL send a GET request to the US Census Geocoding REST API (`https://geocoding.geo.census.gov/geocoder/locations/onelineaddress`) with the city name as the search parameter and `benchmark=Public_AR_Current` and `format=json` as required query parameters.
2. WHEN the Geocoder returns one or more results, THE App SHALL use the latitude and longitude of the first result.
3. IF the Geocoder returns zero results for the submitted city name, THEN THE App SHALL display the message "City not found. Please check the spelling and try again." and SHALL NOT proceed to contact the NWS_API.
4. IF the Geocoder request fails with a network error or returns an HTTP 4xx/5xx response, THEN THE App SHALL display the message "Unable to reach the geocoding service. Please check your internet connection." and SHALL NOT proceed to contact the NWS_API.
5. IF the Geocoder request does not complete within 10 seconds, THEN THE App SHALL cancel the request, display the message "The geocoding service timed out. Please try again.", and SHALL NOT proceed to contact the NWS_API.

---

### Requirement 4: NWS Weather Data Retrieval

**User Story:** As a user, I want the app to retrieve current weather data from the National Weather Service, so that I receive accurate, government-sourced information.

#### Acceptance Criteria

1. WHEN valid coordinates (latitude between -90 and 90, longitude between -180 and 180) are available, THE App SHALL send a GET request to the NWS Points_Endpoint (`https://api.weather.gov/points/{lat},{lon}`) with the coordinates rounded to 4 decimal places.
2. WHEN the Points_Endpoint returns a successful response, THE App SHALL extract the `properties.forecast` URL and send a GET request to that Forecast_Endpoint.
3. IF the Points_Endpoint returns an HTTP 4xx or 5xx response, THEN THE App SHALL display the message "Weather data is unavailable for this location."
4. IF the Forecast_Endpoint returns an HTTP 4xx or 5xx response, THEN THE App SHALL display the message "Unable to retrieve the forecast. Please try again later."
5. IF either the Points_Endpoint or Forecast_Endpoint request does not receive a response within 10 seconds, THEN THE App SHALL cancel the request and display the message "Unable to reach the National Weather Service. Please try again later."
6. THE App SHALL include a `User-Agent` request header on all requests to the NWS_API with a value identifying the application name and contact information (e.g., `WeatherApp/1.0 (contact@example.com)`).

---

### Requirement 5: Weather Conditions Display

**User Story:** As a user, I want to see the current weather conditions for my city, so that I know what the weather is like right now.

#### Acceptance Criteria

1. WHEN forecast data is received, THE Weather_Display SHALL show the city name as entered by the user.
2. WHEN forecast data is received, THE Weather_Display SHALL show the short forecast description (e.g., "Partly Cloudy") from the first forecast period.
3. WHEN forecast data is received, THE Weather_Display SHALL show the temperature and unit (°F or °C) from the first forecast period.
4. WHEN forecast data is received, THE Weather_Display SHALL show the wind speed and direction from the first forecast period.
5. IF the first forecast period contains a `relativeHumidity` value, THEN THE Weather_Display SHALL show the relative humidity as a percentage.
6. WHEN a new city name is submitted, THE Weather_Display SHALL clear any previously displayed weather data before showing the loading indicator.
7. IF the Forecast_Endpoint response contains no forecast periods or the `properties.periods` array is empty, THEN THE App SHALL display the message "No forecast data is available for this location."

---

### Requirement 6: Error and State Handling

**User Story:** As a user, I want clear feedback when something goes wrong, so that I understand the problem and know how to proceed.

#### Acceptance Criteria

1. THE App SHALL display all error messages in a dedicated error region that is visually separated from the Weather_Display (e.g., rendered above or below it in the document flow) and styled to be visually distinct (e.g., contrasting background or border color).
2. WHEN a new city name is submitted, THE App SHALL clear any previously displayed error message before beginning the new lookup.
3. WHEN the weather lookup completes (successfully or with an error), THE App SHALL re-enable the submit button and remove the loading indicator.
4. IF any unhandled JavaScript exception occurs during a lookup, THEN THE App SHALL display the message "An unexpected error occurred. Please try again."
