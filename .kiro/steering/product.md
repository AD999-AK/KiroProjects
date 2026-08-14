# Product Overview

A single-page weather application that lets a user type a US city name and see a 5-day weather forecast in a table with emoji weather icons.

## Key Behaviors

- User enters a city name and submits — the app geocodes it, fetches forecast data, and renders results
- All data comes from two public, no-auth APIs: US Census Geocoding and National Weather Service (NWS)
- Errors at each pipeline stage (geocoding, NWS points, NWS forecast) surface a specific, user-friendly message
- A PowerShell script (`server.ps1`) serves the static files locally on `localhost:8080`

## Target User

Developers and students running the app locally — no deployment, no authentication, no back-end.
