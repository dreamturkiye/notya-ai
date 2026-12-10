import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { createParasutEbelgeAdapter } from './parasut'
import { getEbelgeAdapter, listEbelgeAdapters } from './index'
import { yetkiAdresi, donusAdresi, kodTakas, erisimYenile, PARASUT_JETON_URL } from './parasutOauth'
import type { EbelgeCredentials, EbelgeInvoiceDto } from './types'

// The OAuth client reads these lazily (at call time, not import time) via parasutAyari() / siteAdresi().
process.env.PARASUT_CLIENT_ID = process.env.PARASUT_CLIENT_ID || 'client-1'
process.env.PARASUT_CLIENT_SECRET = process.env.PARASUT_CLIENT_SECRET || 'secret-1'
process.env.ENCRYPTION_MASTER_KEY = process.env.ENCRYPTION_MASTER_KEY || 'test-master-key'
process.env.NEXT_PUBLIC_APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://www.notya.io'

/** authorization_code model: the bearer token is already resolved (parasutBaglanti.ts) — no password. */
const CREDS: EbelgeCredentials = {
  vendor: 'parasut',
  environment: 'live',
  fields: {
    apiBaseUrl: 'https://api.parasut.com/v4',
    accessToken: 'access-1',
    companyId: '123',
  },
}

const ESMM_INVOICE: EbelgeInvoiceDto = {
  invoiceId: 'inv-1',
  docType: 'esmm',
  seller: { idType: 'tckn', idValue: '11111111110', unvan: 'Dr. Test Hekim', address: 'İstanbul' },
  buyer: { idType: 'tckn', idValue: '22222222220', name: 'Test Hasta' },
  lines: [
    { description: 'Muayene', quantity: 1, unitPriceKurus: 50000, kdvRateBp: 1000, kdvKurus: 5000, lineTotalKurus: 55000 },
  ],
  subtotalKurus: 50000,
  kdvKurus: 5000,
  totalKurus: 55000,
  currency: 'TRY',
  issueDate: '2026-10-15',
}

const EARSIV_INVOICE: EbelgeInvoiceDto = { ...ESMM_INVOICE, docType: 'earsiv' }
const EFATURA_INVOICE: EbelgeInvoiceDto = { ...ESMM_INVOICE, docType: 'efatura' }

type FetchCall = { url: string; init?: RequestInit }

/** Swaps global fetch for a scripted sequence of responses, restoring it after the test. */
function mockFetchSequence(responses: Array<{ status: number; json: any }>) {
  const calls: FetchCall[] = []
  const original = globalThis.fetch
  let i = 0
  globalThis.fetch = (async (url: any, init?: any) => {
    calls.push({ url: String(url), init })
    const r = responses[Math.min(i, responses.length - 1)]
    i += 1
    return {
      status: r.status,
      json: async () => r.json,
    } as any
  }) as any
  return { calls, restore: () => { globalThis.fetch = original } }
}

describe('accounting/ebelge/parasut OAuth client (authorization_code)', () => {
  it('builds a Paraşüt consent URL with response_type=code and the notya.io redirect_uri — no password', () => {
    const url = new URL(yetkiAdresi({ durum: 'signed-state' }))
    assert.equal(url.origin + url.pathname, 'https://api.parasut.com/oauth/authorize')
    assert.equal(url.searchParams.get('response_type'), 'code')
    assert.equal(url.searchParams.get('client_id'), 'client-1')
    assert.equal(url.searchParams.get('redirect_uri'), 'https://www.notya.io/api/accounting/parasut/donus')
    assert.equal(url.searchParams.get('state'), 'signed-state')
    // The retired password-grant fields must never appear in the authorize request.
    assert.equal(url.searchParams.get('username'), null)
    assert.equal(url.searchParams.get('password'), null)
    assert.equal(donusAdresi(), 'https://www.notya.io/api/accounting/parasut/donus')
  })

  it('exchanges the authorization code for access + refresh tokens (grant_type=authorization_code)', async () => {
    const mocked = mockFetchSequence([
      { status: 200, json: { access_token: 'acc-1', refresh_token: 'ref-1', expires_in: 7200, scope: 'public' } },
    ])
    try {
      const res = await kodTakas('the-code')
      assert.equal(mocked.calls[0].url, PARASUT_JETON_URL)
      const body = new URLSearchParams(String(mocked.calls[0].init?.body))
      assert.equal(body.get('grant_type'), 'authorization_code')
      assert.equal(body.get('code'), 'the-code')
      assert.equal(body.get('client_id'), 'client-1')
      assert.equal(body.get('client_secret'), 'secret-1')
      assert.equal(body.get('redirect_uri'), 'https://www.notya.io/api/accounting/parasut/donus')
      assert.equal(body.get('password'), null)
      assert.ok(res.ok && res.jetonlar.erisimJetonu === 'acc-1' && res.jetonlar.yenilemeJetonu === 'ref-1')
    } finally {
      mocked.restore()
    }
  })

  it('refreshes the access token with grant_type=refresh_token', async () => {
    const mocked = mockFetchSequence([
      { status: 200, json: { access_token: 'acc-2', refresh_token: 'ref-2', expires_in: 7200 } },
    ])
    try {
      const res = await erisimYenile('ref-1')
      const body = new URLSearchParams(String(mocked.calls[0].init?.body))
      assert.equal(body.get('grant_type'), 'refresh_token')
      assert.equal(body.get('refresh_token'), 'ref-1')
      assert.ok(res.ok && res.jetonlar.erisimJetonu === 'acc-2')
    } finally {
      mocked.restore()
    }
  })

  it('flags an invalid_grant refresh as a revoked authorization (so the UI asks to reconnect)', async () => {
    const mocked = mockFetchSequence([{ status: 401, json: { error: 'invalid_grant' } }])
    try {
      const res = await erisimYenile('ref-x')
      assert.ok(!res.ok && res.iptal === true)
    } finally {
      mocked.restore()
    }
  })
})

describe('accounting/ebelge/parasut adapter (bearer token; never fetches a token itself)', () => {
  let restore: () => void
  beforeEach(() => { restore = () => {} })
  afterEach(() => { restore() })

  it('issues an e_smm with the stored Bearer token — the FIRST call is the v4 POST, not a token request', async () => {
    const mocked = mockFetchSequence([
      { status: 201, json: { data: { id: '999', attributes: { serial_number: 'ESM-1' } } } },
    ])
    restore = mocked.restore
    const adapter = createParasutEbelgeAdapter()
    const result = await adapter.issue(CREDS, ESMM_INVOICE)

    const apiCall = mocked.calls[0]
    assert.equal(apiCall.url, 'https://api.parasut.com/v4/123/e_smms')
    assert.equal((apiCall.init?.headers as any)?.Authorization, 'Bearer access-1')
    const payload = JSON.parse(String(apiCall.init?.body))
    assert.equal(payload.data.type, 'e_smms')
    assert.equal(payload.data.attributes.gross_total, 550)
    assert.equal(result.uuid, '999')
    assert.equal(result.documentNumber, 'ESM-1')
  })

  it('auto-refreshes once on a 401 and retries with the new Bearer token', async () => {
    const mocked = mockFetchSequence([
      { status: 401, json: { errors: [{ title: 'unauthorized' }] } },
      { status: 201, json: { data: { id: '1000', attributes: { serial_number: 'ESM-2' } } } },
    ])
    restore = mocked.restore
    let refreshed = 0
    const creds: EbelgeCredentials = {
      ...CREDS,
      onUnauthorized: async () => { refreshed += 1; return 'access-REFRESHED' },
    }
    const adapter = createParasutEbelgeAdapter()
    const result = await adapter.issue(creds, ESMM_INVOICE)

    assert.equal(refreshed, 1)
    assert.equal((mocked.calls[0].init?.headers as any)?.Authorization, 'Bearer access-1')
    assert.equal((mocked.calls[1].init?.headers as any)?.Authorization, 'Bearer access-REFRESHED')
    assert.equal(result.uuid, '1000')
  })

  it('issues an e-Arşiv as two documented steps: sales_invoices then e_archives', async () => {
    const mocked = mockFetchSequence([
      { status: 201, json: { data: { id: '501' } } }, // sales_invoices
      { status: 201, json: { data: { id: '777' } } }, // e_archives
    ])
    restore = mocked.restore
    const adapter = createParasutEbelgeAdapter()
    const result = await adapter.issue(CREDS, EARSIV_INVOICE)

    assert.equal(mocked.calls[0].url, 'https://api.parasut.com/v4/123/sales_invoices')
    assert.equal(mocked.calls[1].url, 'https://api.parasut.com/v4/123/e_archives')
    const archivePayload = JSON.parse(String(mocked.calls[1].init?.body))
    assert.equal(archivePayload.data.relationships.sales_invoice.data.id, '501')
    assert.equal(result.uuid, '777')
    assert.equal(result.documentNumber, '501')
  })

  it('refuses to guess an e-Fatura mailbox address — throws instead of submitting a malformed request', async () => {
    const adapter = createParasutEbelgeAdapter()
    await assert.rejects(adapter.issue(CREDS, EFATURA_INVOICE), /e-Fatura/)
  })

  it('testConnection says "connect first" when no access token is present (no network call)', async () => {
    const adapter = createParasutEbelgeAdapter()
    const result = await adapter.testConnection({ vendor: 'parasut', environment: 'live', fields: { apiBaseUrl: 'https://api.parasut.com/v4' } })
    assert.equal(result.ok, false)
    assert.match(result.detail ?? '', /Bağlan/)
  })

  it('testConnection does a bearer-authenticated GET and reports ok on 2xx', async () => {
    const mocked = mockFetchSequence([{ status: 200, json: { data: [] } }])
    restore = mocked.restore
    const adapter = createParasutEbelgeAdapter()
    const result = await adapter.testConnection(CREDS)
    assert.equal((mocked.calls[0].init?.headers as any)?.Authorization, 'Bearer access-1')
    assert.equal(result.ok, true)
  })

  it('returns an honest "not documented" result for cancel, rather than inventing an endpoint', async () => {
    const adapter = createParasutEbelgeAdapter()
    const result = await adapter.cancel(CREDS, 'some-uuid')
    assert.equal(result.ok, false)
  })

  it('throws an honest "not documented" error for credit, rather than inventing an endpoint', async () => {
    const adapter = createParasutEbelgeAdapter()
    await assert.rejects(adapter.credit(CREDS, 'some-uuid', 1000, 'iade'))
  })

  it('is registered in the ebelge registry as real, alongside generic_rest', () => {
    const adapter = getEbelgeAdapter('parasut')
    assert.equal(adapter.vendor, 'parasut')
    assert.equal(adapter.isReal, true)
    const real = listEbelgeAdapters().filter((a) => a.isReal)
    assert.deepEqual(real.map((a) => a.vendor).sort(), ['generic_rest', 'parasut'])
  })
})
