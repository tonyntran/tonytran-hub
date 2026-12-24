// @vitest-environment node
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer, type RequestListener, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { checkApp, createDashboard, parseApps, renderApps } from '../../private-dashboard/server'

const servers: Server[] = []
const dirs: string[] = []

async function listen(server: Server) {
  servers.push(server)
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}
const serve = (handler: RequestListener) => listen(createServer(handler))
const respond = (status: number, headers = {}) =>
  serve((_req, res) => {
    res.writeHead(status, headers).end('body')
  })
const hang = () => serve(() => {})

async function closedPort() {
  const url = await respond(200)
  await new Promise((done) => servers.pop()!.close(done))
  return url
}

async function dashboard(config: unknown, timeoutMs?: number) {
  const dir = await mkdtemp(path.join(tmpdir(), 'dash-'))
  dirs.push(dir)
  const file = path.join(dir, 'apps.json')
  await writeFile(file, typeof config === 'string' ? config : JSON.stringify(config))
  return { file, base: await listen(createDashboard(file, timeoutMs)) }
}

afterEach(async () => {
  for (const server of servers.splice(0)) {
    server.closeAllConnections()
    server.close()
  }
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true })
})

describe('checkApp', () => {
  it.each([200, 401, 403])('is up on %i', async (status) => {
    expect(await checkApp({ url: await respond(status) })).toEqual({ up: true, detail: '' })
  })

  it('is up on a redirect, without following it', async () => {
    const url = await respond(307, { location: await closedPort() })
    expect((await checkApp({ url })).up).toBe(true)
  })

  it.each([404, 500, 502])('is down on %i', async (status) => {
    expect(await checkApp({ url: await respond(status) })).toEqual({ up: false, detail: `Error ${status}` })
  })

  it('is down when nothing is listening', async () => {
    expect(await checkApp({ url: await closedPort() })).toEqual({ up: false, detail: 'Can’t connect' })
  })

  it('is down when the app hangs past the timeout', async () => {
    const started = Date.now()
    expect(await checkApp({ url: await hang() }, 100)).toEqual({ up: false, detail: 'No answer in time' })
    expect(Date.now() - started).toBeLessThan(1500)
  })

  it('checks healthUrl instead of url when set', async () => {
    expect((await checkApp({ url: await closedPort(), healthUrl: await respond(200) })).up).toBe(true)
    expect((await checkApp({ url: await respond(200), healthUrl: await closedPort() })).up).toBe(false)
  })
})

describe('parseApps', () => {
  const ok = { name: 'A', description: 'd', url: 'https://a.test' }

  it('accepts the committed example', async () => {
    const file = path.resolve(__dirname, '../../private-dashboard/config/apps.example.json')
    expect(parseApps(await readFile(file, 'utf8'))).toHaveLength(2)
  })

  it.each([
    [{}, 'must be a list'],
    [[{ ...ok, name: '' }], 'app 1 needs a "name"'],
    [[ok, ok], '"A" is listed twice'],
    [[{ ...ok, description: undefined }], '"A" needs a "description"'],
    [[{ ...ok, url: 'javascript:alert(1)' }], '"A" needs an http(s) "url"'],
    [[{ ...ok, healthUrl: 'localhost:3000' }], '"A" has a "healthUrl"'],
  ])('rejects bad config %#', (config, message) => {
    expect(() => parseApps(JSON.stringify(config))).toThrow(message)
  })
})

describe('dashboard server', () => {
  it('escapes config text in the page', () => {
    const html = renderApps([{ name: '<b>"x"', description: '<script>', url: 'https://a.test' }])
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;b&gt;&quot;x&quot;')
  })

  it('serves the page and live apps without waiting for a hung one', async () => {
    const { base } = await dashboard(
      [
        { name: 'Hung', description: '', url: await hang() },
        { name: 'Live', description: '', url: await respond(200) },
      ],
      1000
    )
    let hungDone = false
    const hung = fetch(`${base}/status?app=Hung`).then((r) => {
      hungDone = true
      return r.json()
    })
    const page = await fetch(base).then((r) => r.text())
    const live = await fetch(`${base}/status?app=Live`).then((r) => r.json())
    expect(hungDone).toBe(false)
    expect(page).toContain('Hung')
    expect(live.up).toBe(true)
    expect((await hung).up).toBe(false)
  })

  it('picks up config edits without a restart, and keeps healthUrl server-side', async () => {
    const { base, file } = await dashboard([])
    expect(await fetch(base).then((r) => r.text())).toContain('No apps yet')
    await writeFile(
      file,
      JSON.stringify([{ name: 'New', description: '', url: 'https://a.test', healthUrl: 'http://internal.test' }])
    )
    const page = await fetch(base).then((r) => r.text())
    expect(page).toContain('New')
    expect(page).not.toContain('internal.test')
  })

  it('explains a broken config instead of crashing', async () => {
    const { base } = await dashboard('[{')
    const res = await fetch(base)
    expect(res.status).toBe(500)
    expect(await res.text()).toContain('Can’t read the app list')
  })

  it('returns 404 for unknown apps and paths', async () => {
    const { base } = await dashboard([])
    expect((await fetch(`${base}/status?app=nope`)).status).toBe(404)
    expect((await fetch(`${base}/config/apps.json`)).status).toBe(404)
  })
})
