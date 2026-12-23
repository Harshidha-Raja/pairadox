// Google share links redirect across origins. Resolve only Google Maps tokens,
// never arbitrary user URLs, and never follow a redirect on the server.
export default async function mapsLink(req, res) {
  const params = new URL(req.url, 'https://localhost').searchParams
  const code = params.get('code') || ''
  if (req.method !== 'GET' || !/^[a-zA-Z0-9_-]{4,100}$/.test(code)) {
    res.statusCode = 400
    return res.end()
  }
  const base = params.has('legacy') ? 'https://goo.gl/maps/' : 'https://maps.app.goo.gl/'
  try {
    const response = await fetch(base + code, { redirect: 'manual', signal: AbortSignal.timeout(5000) })
    const location = response.headers.get('location')
    await response.body?.cancel()
    if (!location) throw new Error()
    const target = new URL(location)
    if (target.protocol !== 'https:' || !/^(www\.|maps\.)?google\.(com|co\.in)$/.test(target.hostname) ||
        target.username || target.password || target.port) throw new Error()
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'public, s-maxage=3600')
    res.end(JSON.stringify({ url: target.href }))
  } catch {
    res.statusCode = 422
    res.end()
  }
}
