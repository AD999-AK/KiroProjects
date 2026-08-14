# server.ps1 - Local HTTP server for the Weather App
# Serves files from the script's own directory on http://localhost:8080/

$port = 8080
$prefix = "http://localhost:$port/"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# Map file extensions to Content-Type values
$contentTypes = @{
    ".html" = "text/html"
    ".css"  = "text/css"
    ".js"   = "application/javascript"
}

# Check if port is already in use before starting
$tcpClient = New-Object System.Net.Sockets.TcpClient
try {
    $tcpClient.Connect("localhost", $port)
    # If we get here the port is in use
    Write-Host "ERROR: Port $port is already in use. Stop the other process and try again." -ForegroundColor Red
    $tcpClient.Close()
    exit 1
} catch {
    # Port is free - continue
} finally {
    $tcpClient.Dispose()
}

# Start the HTTP listener
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)

try {
    $listener.Start()
} catch {
    Write-Host "ERROR: Could not start listener on $prefix - $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

Write-Host "Weather App server running at $prefix  (Press Ctrl+C to stop)" -ForegroundColor Green

try {
    while ($listener.IsListening) {
        $context  = $listener.GetContext()
        $request  = $context.Request
        $response = $context.Response

        # Resolve URL path to a file path
        $urlPath = $request.Url.AbsolutePath

        # Serve index.html for the root path
        if ($urlPath -eq "/") {
            $urlPath = "/index.html"
        }

        # Strip leading slash and combine with script directory
        $relativePath = $urlPath.TrimStart("/")
        $filePath = Join-Path $scriptDir $relativePath

        # ── Geocoding proxy (/geocode?q=...) ──────────────────────────────────────
        # Proxies Nominatim requests server-side to avoid browser CORS restrictions.
        if ($urlPath -eq "/geocode") {
            $query = $request.Url.Query  # e.g. ?q=Chicago%2C+IL
            $nominatimUrl = "https://nominatim.openstreetmap.org/search" + $query + "&format=json&limit=1&countrycodes=us"
            try {
                $wc = New-Object System.Net.WebClient
                $wc.Headers.Add("User-Agent", "WeatherApp/1.0")
                $wc.Headers.Add("Accept", "application/json")
                $jsonStr = $wc.DownloadString($nominatimUrl)
                $body = [System.Text.Encoding]::UTF8.GetBytes($jsonStr)
                $response.ContentType     = "application/json"
                $response.ContentLength64 = $body.Length
                $response.StatusCode      = 200
                $response.OutputStream.Write($body, 0, $body.Length)
            } catch {
                $errBody = [System.Text.Encoding]::UTF8.GetBytes('[]')
                $response.StatusCode      = 502
                $response.ContentType     = "application/json"
                $response.ContentLength64 = $errBody.Length
                $response.OutputStream.Write($errBody, 0, $errBody.Length)
            }
            $response.OutputStream.Close()
            continue
        }

        if (Test-Path $filePath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            $contentType = $contentTypes[$ext]
            if (-not $contentType) {
                $contentType = "application/octet-stream"
            }

            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            $response.ContentType     = $contentType
            $response.ContentLength64 = $bytes.Length
            $response.StatusCode      = 200
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            # File not found - return 404
            $body  = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $response.StatusCode      = 404
            $response.ContentType     = "text/plain"
            $response.ContentLength64 = $body.Length
            $response.OutputStream.Write($body, 0, $body.Length)
        }

        $response.OutputStream.Close()
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
