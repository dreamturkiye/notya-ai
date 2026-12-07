/**
 * NOTYA-MALI-REHBER-01 — mali (Derya) kapsam + temellendirme bekçisi (doktor kapsam.test.ts eşi).
 *  1. KAPSAM — MENÜ: her MALI_NAV sol-menü hedefi bir KB girişine eşlenir.
 *  2. KAPSAM — ARAÇ: her MALI_ARAC_SOZLUK aracı bir KB girişine eşlenir.
 *  3. KAPSAM — ROTA AĞACI: app altındaki HER gerçek mali sayfası (dashboard/mali/**, mali-tools/**,
 *     session/mali, asistan/mali; dinamik [id] hariç) bir KB girişine eşlenir → "%100" burada zorlanır.
 *  4. TEMELLENDİRME: her mali KB rotası gerçek bir app/** sayfasıdır (uydurma yol yok).
 *  (TAZELİK ve genel temellendirme ayrıca kapsam.test.ts'te tüm meslekler için koşar.)
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, statSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { yardimGirisleri } from './kb'
import { MALI_NAV, MALI_AKIS, MALI_ARAC_SOZLUK } from './navKaynak'

const KOK = resolve(__dirname, '../../..')

/** app altındaki bir dizini gezip page.tsx içeren (dinamik [param] ve route-group (grup) hariç) rotaları toplar. */
function rotalariTopla(goreliKok: string): string[] {
  const cikti: string[] = []
  const yuru = (goreli: string) => {
    const tam = join(KOK, 'app', goreli)
    if (!existsSync(tam)) return
    if (existsSync(join(tam, 'page.tsx'))) cikti.push('/' + goreli)
    for (const ad of readdirSync(tam)) {
      if (ad.startsWith('[') || ad.startsWith('(') || ad.startsWith('.')) continue // dinamik + route-group atla
      const alt = join(tam, ad)
      try { if (statSync(alt).isDirectory()) yuru(join(goreli, ad)) } catch { /* yok */ }
    }
  }
  yuru(goreliKok)
  return cikti.sort()
}

describe('NOTYA-MALI-REHBER-01 mali kapsam + temellendirme', () => {
  const mali = yardimGirisleri('mali_musavirlik')
  const rotalar = new Set(mali.map((g) => g.rota))

  it('KAPSAM: her MALI_NAV sol-menü hedefi bir KB girişine eşlenir', () => {
    for (const n of MALI_NAV) assert.ok(rotalar.has(n.rota), `menü hedefi KB'de yok: ${n.rota} (${n.baslik})`)
  })

  it('KAPSAM: her MALI_AKIS akışı bir KB girişine eşlenir', () => {
    for (const a of MALI_AKIS) assert.ok(rotalar.has(a.rota), `akış hedefi KB'de yok: ${a.rota} (${a.baslik})`)
  })

  it('KAPSAM: her MALI_ARAC_SOZLUK aracı bir KB girişine eşlenir', () => {
    for (const slug of Object.keys(MALI_ARAC_SOZLUK)) {
      const rota = `/mali-tools/${slug}`
      assert.ok(rotalar.has(rota), `araç KB'de yok: ${rota}`)
    }
  })

  it('KAPSAM %100: app altındaki her gerçek mali sayfası bir KB girişine eşlenir (dinamik hariç)', () => {
    const sayfalar = [
      ...rotalariTopla('dashboard/mali'),
      ...rotalariTopla('mali-tools'),
      ...rotalariTopla('session/mali'),
      ...rotalariTopla('asistan/mali'),
    ]
    const eksik = sayfalar.filter((r) => !rotalar.has(r))
    assert.deepEqual(eksik, [], `KB'de karşılığı olmayan mali sayfa(lar): ${eksik.join(', ')}`)
  })

  it('TEMELLENDİRME: her mali KB rotası gerçek bir app/** sayfasıdır (uydurma yol yok)', () => {
    for (const g of mali) {
      const clean = g.rota.split('?')[0].replace(/^\//, '')
      assert.ok(existsSync(join(KOK, 'app', clean, 'page.tsx')), `rota gerçek değil: ${g.rota} (${g.id})`)
    }
  })
})
