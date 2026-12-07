import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { paddleYanitiCoz, ocrDurumu, ocrEndpoint, paddleOcrCalistir, OcrBaglantiBekliyor } from './paddleOcr'
import { ocrPolitika, belgeOcrMetni } from './maliOcr'

const ENV = process.env.MALI_OCR_ENDPOINT
const ENV2 = process.env.PADDLEOCR_URL
afterEach(() => {
  if (ENV === undefined) delete process.env.MALI_OCR_ENDPOINT; else process.env.MALI_OCR_ENDPOINT = ENV
  if (ENV2 === undefined) delete process.env.PADDLEOCR_URL; else process.env.PADDLEOCR_URL = ENV2
})
beforeEach(() => { delete process.env.MALI_OCR_ENDPOINT; delete process.env.PADDLEOCR_URL })

// A realistic PP-OCRv5 pipeline-serving response for a sample fiş.
const PADDLE_YANIT = {
  result: {
    ocrResults: [
      {
        prunedResult: {
          rec_texts: ['ÖRNEK MARKET A.Ş.', 'TARİH: 01.02.2026', 'TOPLAM 120,00', 'KDV %20 20,00'],
          rec_scores: [0.99, 0.98, 0.97, 0.95],
          rec_boxes: [
            [[10, 10], [200, 10], [200, 30], [10, 30]],
            [[10, 40], [200, 40], [200, 60], [10, 60]],
            [[10, 70], [180, 70], [180, 90], [10, 90]],
            [[10, 100], [180, 100], [180, 120], [10, 120]],
          ],
        },
      },
    ],
  },
}

describe('paddleYanitiCoz', () => {
  it('parses PP-OCRv5 ocrResults → full text + lines + bbox', () => {
    const r = paddleYanitiCoz(PADDLE_YANIT)
    assert.equal(r.kaynak, 'paddleocr')
    assert.equal(r.sayfaSayisi, 1)
    assert.equal(r.satirlar.length, 4)
    assert.ok(r.metin.includes('ÖRNEK MARKET'))
    assert.ok(r.metin.includes('TOPLAM 120,00'))
    assert.deepEqual(r.satirlar[0].bbox, [10, 10, 200, 30]) // min/max from the polygon
    assert.equal(r.satirlar[0].skor, 0.99)
  })

  it('tolerates the flat { result: { rec_texts } } shape', () => {
    const r = paddleYanitiCoz({ result: { rec_texts: ['A', 'B'], rec_scores: [0.9, 0.8] } })
    assert.equal(r.satirlar.length, 2)
    assert.equal(r.metin, 'A\nB')
  })

  it('returns empty on an unrecognised shape (no throw)', () => {
    const r = paddleYanitiCoz({ nope: true })
    assert.equal(r.satirlar.length, 0)
  })
})

describe('policy — Vercel-now vs TR-resident swap', () => {
  it('unset endpoint → overseas vision is the active path (yurtdisi)', () => {
    assert.equal(ocrDurumu(), 'bekliyor')
    assert.equal(ocrPolitika().mod, 'yurtdisi')
    assert.equal(ocrPolitika().trResident, false)
  })
  it('set endpoint → TR-resident PaddleOCR', () => {
    process.env.MALI_OCR_ENDPOINT = 'https://ocr.example.local/ocr'
    assert.equal(ocrEndpoint(), 'https://ocr.example.local/ocr')
    assert.equal(ocrPolitika().mod, 'paddle')
    assert.equal(ocrPolitika().trResident, true)
  })
  it('belgeOcrMetni returns null in yurtdisi mode (caller uses the vision path)', async () => {
    assert.equal(await belgeOcrMetni('abc', 'image/jpeg'), null)
  })
})

describe('paddleOcrCalistir — mocked endpoint', () => {
  it('POSTs to the configured endpoint and parses the response', async () => {
    process.env.MALI_OCR_ENDPOINT = 'https://ocr.example.local/ocr'
    const orig = globalThis.fetch
    let gonderilen: { url: string; body: string } | null = null
    // @ts-expect-error test stub
    globalThis.fetch = async (url: string, opts: { body: string }) => {
      gonderilen = { url: String(url), body: String(opts.body) }
      return { ok: true, status: 200, json: async () => PADDLE_YANIT } as unknown as Response
    }
    try {
      const r = await paddleOcrCalistir('BASE64DATA', 'image/jpeg')
      assert.ok(r.metin.includes('ÖRNEK MARKET'))
      assert.equal(gonderilen!.url, 'https://ocr.example.local/ocr')
      const body = JSON.parse(gonderilen!.body)
      assert.equal(body.fileType, 1) // image
      assert.equal(body.file, 'BASE64DATA')
    } finally { globalThis.fetch = orig }
  })

  it('throws OcrBaglantiBekliyor when no endpoint is configured', async () => {
    await assert.rejects(() => paddleOcrCalistir('x', 'application/pdf'), OcrBaglantiBekliyor)
  })
})
