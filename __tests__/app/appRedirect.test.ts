import { afterEach, describe, expect, it, vi } from 'vitest'
import AppRedirectPage from '@/app/app/page'

const DASHBOARD_URL = 'https://machine.tailnet.ts.net:8444/'
const REDIRECT = { digest: `NEXT_REDIRECT;replace;${DASHBOARD_URL};307;` }
const NOT_FOUND = { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' }

// next/navigation signals redirects and 404s by throwing an error with a digest.
function visit(props?: unknown): unknown {
  try {
    ;(AppRedirectPage as (props?: unknown) => void)(props)
  } catch (error) {
    return error
  }
}

describe('/app', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('temporarily redirects to the configured dashboard', () => {
    vi.stubEnv('PRIVATE_DASHBOARD_URL', 'https://machine.tailnet.ts.net:8444')
    expect(visit()).toMatchObject(REDIRECT)
  })

  it('ignores a query string that tries to change the destination', () => {
    vi.stubEnv('PRIVATE_DASHBOARD_URL', 'https://machine.tailnet.ts.net:8444')
    const searchParams = Promise.resolve({
      url: 'https://evil.example',
      PRIVATE_DASHBOARD_URL: 'https://evil.example',
    })
    expect(visit({ searchParams })).toMatchObject(REDIRECT)
  })

  it('is a 404 when the variable is missing', () => {
    vi.stubEnv('PRIVATE_DASHBOARD_URL', undefined)
    expect(visit()).toMatchObject(NOT_FOUND)
  })

  it.each(['', 'not a url', 'machine.tailnet.ts.net:8444', '/dashboard', 'http://machine.tailnet.ts.net:8444', 'javascript:alert(1)'])(
    'is a 404 when the variable is %j',
    (value) => {
      vi.stubEnv('PRIVATE_DASHBOARD_URL', value)
      expect(visit()).toMatchObject(NOT_FOUND)
    }
  )
})
