import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { klinikAraclariListesi } from '@/lib/klinik/klinikAraclari'
import { doktorAraclariListesi } from '@/lib/doktor/doktorAraclari'

const YENI = ['/ozel-branslar/cerrahi-planlama', '/ozel-branslar/once-sonra', '/ozel-branslar/estetik-onam']

describe('estetik-cerrahi yeni araç kartları (gated)', () => {
  it('üç kart estetik-cerrahi listesinde var', () => {
    const kendi = klinikAraclariListesi('estetik-cerrahi').map((a) => a.route)
    for (const r of YENI) assert.ok(kendi.includes(r), `estetik-cerrahi eksik: ${r}`)
  })

  it('başka Özel Branşlarda görünmez (foto/çizim sızmaz)', () => {
    for (const dal of ['sac-ekimi', 'medikal-estetik', 'longevity', 'diyetisyen', 'odyoloji'] as const) {
      const liste = klinikAraclariListesi(dal).map((a) => a.route)
      for (const r of YENI) assert.equal(liste.includes(r), false, `${dal} sızıntı: ${r}`)
    }
  })

  it('tıbbi branşların Doktor Araçları’na sızmaz', () => {
    for (const tus of ['pediatri', 'kardiyoloji', 'dermatoloji', 'plastik-cerrahi'] as const) {
      const liste = doktorAraclariListesi(tus).map((a) => a.route)
      for (const r of YENI) assert.equal(liste.includes(r), false, `${tus} sızıntı: ${r}`)
    }
  })
})
