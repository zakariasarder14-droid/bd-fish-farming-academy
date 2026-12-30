# Local web server for Windows without Python. Started by start-windows.bat.
# Listens on this computer only and serves the app folder, nothing else.
param([int]$Port = 8080, [switch]$NoBrowser)
$root = [IO.Path]::GetFullPath((Join-Path (Split-Path -Parent $PSScriptRoot) 'app')) + [IO.Path]::DirectorySeparatorChar
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.webmanifest' = 'application/manifest+json; charset=utf-8' }
$url = "http://localhost:$Port/"
$server = New-Object Net.HttpListener
$server.Prefixes.Add($url)
try { $server.Start() } catch {
  # The port is taken. That is normally this app, already running in another window.
  Write-Host "Port $Port is already in use. Opening $url"
  if (-not $NoBrowser) { Start-Process $url }
  exit 1
}
Write-Host "Bangladesh Fish Farming Academy: $url"
Write-Host 'Keep this window open while you use the app. Close it to stop.'
if (-not $NoBrowser) { Start-Process $url }
while ($server.IsListening) {
  $c = $server.GetContext()
  try {
    $path = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
    $file = [IO.Path]::GetFullPath((Join-Path $root $path))
    if ([IO.Directory]::Exists($file)) { $file = Join-Path $file 'index.html' }
    $c.Response.Headers.Add('Cache-Control', 'no-cache')
    if (-not $c.Request.IsLocal) { $c.Response.StatusCode = 403 }
    elseif ($file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and [IO.File]::Exists($file)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $type = $types[[IO.Path]::GetExtension($file).ToLower()]
      $c.Response.ContentType = $(if ($type) { $type } else { 'application/octet-stream' })
      $c.Response.ContentLength64 = $bytes.Length
      if ($c.Request.HttpMethod -ne 'HEAD') { $c.Response.OutputStream.Write($bytes, 0, $bytes.Length) }
    } else { $c.Response.StatusCode = 404 }
  } catch { try { $c.Response.StatusCode = 400 } catch { } } finally { try { $c.Response.Close() } catch { } }
}
