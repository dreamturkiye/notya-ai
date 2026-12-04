/**
 * NOTYA-YARDIM-01 — kapsam + temellendirme bekçisi (Mia disiplininin eşi, kendini kuran üreteçle).
 *  1. TAZELİK: commit'li kb.uretilmis.json, üreteci yeniden çalıştırmakla birebir aynı olmalı
 *     (yeni ekran/araç eklenip KB yeniden üretilmediyse build kırılır).
 *  2. KAPSAM: her doktor sol-menü hedefi ve her Araçlar kataloğu aracı bir KB girişine eşlenir.
 *  3. TEMELLENDİRME: her KB rotası GERÇEK bir app/** sayfasına işaret eder (uydurma yol yok).
 *  4. BRANŞ SIZMASI: branşa özel bir giriş yalnız kendi branşında retrieval'a girer.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { yardimKbUret } from './uret'
import { yardimKb, yardimGirisleri } from './kb'
import { yardimGetir } from './getir'
import { TUM_DOKTOR_ARACLARI } from '@/lib/doktor/doktorAraclari'
import { DOKTOR_NAV } from './navKaynak'

const KOK = resolve(__dirname, '../../..')

describe('NOTYA-YARDIM-01 kapsam + temellendirme', () => {
  it('TAZELİK: commit\'li KB, üreteçle birebir aynı (yeniden üretildi mi?)', () => {
    const taze = yardimKbUret(KOK)
    assert.deepEqual(yardimKb().girisler, taze.girisler,
      'kb.uretilmis.json güncel değil — `npx tsx scripts/yardim-kb-uret.mts` çalıştırıp commit\'leyin')
  })

  it('KAPSAM: her sol-menü hedefi bir KB girişine eşlenir', () => {
    const rotalar = new Set(yardimGirisleri('doktor').map((g) => g.rota))
    for (const nav of DOKTOR_NAV) assert.ok(rotalar.has(nav.rota), `menü hedefi KB\'de yok: ${nav.rota}`)
  })

  it('KAPSAM: her Araçlar kataloğu aracı bir KB girişine eşlenir', () => {
    const rotalar = new Set(yardimGirisleri('doktor').map((g) => g.rota))
    for (const arac of TUM_DOKTOR_ARACLARI) assert.ok(rotalar.has(arac.route), `araç KB\'de yok: ${arac.route}`)
  })

  it('TEMELLENDİRME: her KB rotası gerçek bir app/** sayfasıdır (uydurma yok)', () => {
    for (const g of yardimKb().girisler) {
      const clean = g.rota.split('?')[0].replace(/^\//, '')
      assert.ok(existsSync(join(KOK, 'app', clean, 'page.tsx')), `rota gerçek değil: ${g.rota} (${g.id})`)
    }
  })

  it('BRANŞ SIZMASI: pediatri aracı başka branşın retrieval\'ına girmez', () => {
    const pedi = yardimGetir({ mesaj: 'hedef boy', meslek: 'doktor', specialty: 'pediatri' })
    assert.ok(pedi.some((e) => e.giris.id === 'doktor:arac:hedef-boy'), 'pediatri Hedef Boy\'u görmeli')
    const dahiliye = yardimGetir({ mesaj: 'hedef boy', meslek: 'doktor', specialty: 'dahiliye' })
    assert.ok(!dahiliye.some((e) => e.giris.id === 'doktor:arac:hedef-boy'), 'dahiliye Hedef Boy\'u GÖRMEMELİ')
  })

  it('her giriş zorunlu alanları taşır (başlık, menü yolu, en az bir adım)', () => {
    for (const g of yardimKb().girisler) {
      assert.ok(g.baslik.trim().length > 0, g.id)
      assert.ok(g.menuYolu.trim().length > 0, g.id)
      assert.ok(g.nasil.length >= 1, g.id)
    }
  })
})
