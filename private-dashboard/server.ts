// Private app dashboard. Runs on plain Node (type stripping), no dependencies.
// Not part of the Next.js app: nothing under src/ may import it.
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export interface App {
  name: string
  description: string
  /** What the browser opens. */
  url: string
  /** What the server checks, when that differs from `url`. */
  healthUrl?: string
}

export interface Status {
  up: boolean
  detail: string
}

const CHECK_TIMEOUT_MS = 5000

/** Any working response counts as up, including redirects and login walls. */
export async function checkApp(
  app: Pick<App, 'url' | 'healthUrl'>,
  timeoutMs = CHECK_TIMEOUT_MS
): Promise<Status> {
  try {
    const res = await fetch(app.healthUrl ?? app.url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    })
    await res.body?.cancel()
    const up = res.status < 400 || res.status === 401 || res.status === 403
    return { up, detail: up ? '' : `Error ${res.status}` }
  } catch (err) {
    const timedOut = err instanceof Error && err.name === 'TimeoutError'
    return { up: false, detail: timedOut ? 'No answer in time' : 'Can’t connect' }
  }
}

function isHttpUrl(value: unknown): value is string {
  return typeof value === 'string' && /^https?:\/\//.test(value) && URL.canParse(value)
}

/** Throws an error naming the bad entry, so a typo in the config is easy to find. */
export function parseApps(json: string): App[] {
  const apps: unknown = JSON.parse(json)
  if (!Array.isArray(apps)) throw new Error('the file must be a list of apps')
  const names = new Set<string>()
  apps.forEach((app, i) => {
    const label = `app ${i + 1}`
    if (typeof app?.name !== 'string' || !app.name) throw new Error(`${label} needs a "name"`)
    if (names.has(app.name)) throw new Error(`"${app.name}" is listed twice`)
    names.add(app.name)
    if (typeof app.description !== 'string') throw new Error(`"${app.name}" needs a "description"`)
    if (!isHttpUrl(app.url)) throw new Error(`"${app.name}" needs an http(s) "url"`)
    if (app.healthUrl !== undefined && !isHttpUrl(app.healthUrl)) {
      throw new Error(`"${app.name}" has a "healthUrl" that is not http(s)`)
    }
  })
  return apps
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c])

export function renderApps(apps: App[]): string {
  if (apps.length === 0) return '<p class="notice">No apps yet. Add one to config/apps.json.</p>'
  const cards = apps.map(
    (app) => `<li><a class="card" href="${escapeHtml(app.url)}" data-app="${escapeHtml(app.name)}">
      <span class="name">${escapeHtml(app.name)}</span>
      <span class="status" data-state="checking">Checking</span>
      <span class="description">${escapeHtml(app.description)}</span>
      <span class="host">${escapeHtml(new URL(app.url).host)}</span>
      <span class="detail"></span>
    </a></li>`
  )
  return `<ul>${cards.join('\n')}</ul>`
}

export function createDashboard(configPath: string, timeoutMs = CHECK_TIMEOUT_MS) {
  const pagePath = path.join(import.meta.dirname, 'page.html')

  return createServer(async (req, res) => {
    const send = (status: number, type: string, body: string) => {
      res.writeHead(status, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' })
      res.end(body)
    }
    try {
      const { pathname, searchParams } = new URL(req.url ?? '/', 'http://localhost')
      if (pathname !== '/' && pathname !== '/status') return send(404, 'text/plain', 'Not found')

      // Read on every request so a config edit shows up without a restart.
      const apps = await readFile(configPath, 'utf8').then(parseApps).catch((err: Error) => err)

      if (pathname === '/status') {
        // One request per app: the page never waits for the slowest one.
        const app = Array.isArray(apps) && apps.find((a) => a.name === searchParams.get('app'))
        if (!app) return send(404, 'application/json', '{}')
        return send(200, 'application/json', JSON.stringify(await checkApp(app, timeoutMs)))
      }

      const page = await readFile(pagePath, 'utf8')
      const content = Array.isArray(apps)
        ? renderApps(apps)
        : `<p class="notice">Can’t read the app list in config/apps.json: ${escapeHtml(apps.message)}</p>`
      send(Array.isArray(apps) ? 200 : 500, 'text/html', page.replace('<!--apps-->', () => content))
    } catch (err) {
      console.error(err)
      send(500, 'text/plain', 'Something went wrong. Check the container logs.')
    }
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3100)
  // Loopback by default: Tailscale Serve is the only way in from other machines.
  const host = process.env.HOST ?? '127.0.0.1'
  const configPath = path.join(import.meta.dirname, 'config', 'apps.json')
  createDashboard(configPath).listen(port, host, () => {
    console.log(`Dashboard on http://${host}:${port}`)
  })
  for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => process.exit(0))
}
