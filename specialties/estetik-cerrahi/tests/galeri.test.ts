import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  ciftleriEsle,
  fotoGecerli,
  galeriOzet,
  kvkkGecerli,
  lazyGerekli,
  tamCiftler,
  FOTO_BOYUT_TAVANI_BYTE,
  type GaleriFoto,
} from '../engines/galeri'
import { ORNEK_FOTOLAR } from '../demo/ornek'

describe('estetik-cerrahi önce/sonra galeri', () => {
  it('örnek fotoğraflar işlem+açıya göre çiftlenir', () => {
    const ciftler = ciftleriEsle(ORNEK_FOTOLAR)
    const rinoOn = ciftler.find((c) => c.islem === 'Rinoplasti' && c.aci === 'on')
    assert.ok(rinoOn?.once && rinoOn?.sonra)
    assert.ok(tamCiftler(ORNEK_FOTOLAR).length >= 2)
  })

  it('faz/açı eksikse ve boyut tavanı aşılırsa reddeder', () => {
    assert.equal(fotoGecerli({ kaynak: 'x', faz: 'once' }).gecerli, false)
    assert.equal(fotoGecerli({ kaynak: 'x', faz: 'once', aci: 'on', boyut: FOTO_BOYUT_TAVANI_BYTE + 1 }).gecerli, false)
    assert.equal(fotoGecerli({ kaynak: 'x', faz: 'once', aci: 'on', islem: 'Rinoplasti' }).gecerli, true)
  })

  it('başka branş alanı (greft/dB) işlem etiketine girmez', () => {
    assert.equal(fotoGecerli({ kaynak: 'x', faz: 'once', aci: 'on', islem: '2000 greft' }).gecerli, false)
  })

  it('KVKK rızası zorunlu; 6’dan fazla fotoğrafta lazy', () => {
    assert.equal(kvkkGecerli(false).gecerli, false)
    assert.equal(kvkkGecerli(true).gecerli, true)
    const cok: Pick<GaleriFoto, 'id'>[] = Array.from({ length: 7 }, (_, i) => ({ id: String(i) }))
    assert.equal(lazyGerekli(cok), true)
    assert.equal(lazyGerekli([{ id: '1' }]), false)
  })

  it('özet çift sayısını bildirir', () => {
    assert.match(galeriOzet(ORNEK_FOTOLAR), /karşılaştırmaya hazır/)
    assert.match(galeriOzet([]), /yok/)
  })
})
