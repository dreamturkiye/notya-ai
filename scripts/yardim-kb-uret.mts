/**
 * NOTYA-YARDIM-01 — Ayşe'nin kendini kuran yardım bilgi tabanını üretir.
 * prebuild'te çalışır (package.json). Çıktı: lib/asistan/yardim/kb.uretilmis.json (commit'lenir ve her
 * deploy'da tazelenir). Deterministik; hiçbir hasta verisi okumaz.
 *
 *   npx tsx scripts/yardim-kb-uret.mts
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { yardimKbUret } from '../lib/asistan/yardim/uret.ts'

const kok = join(import.meta.dirname, '..')
const kb = yardimKbUret(kok)
const hedef = join(kok, 'lib/asistan/yardim/kb.uretilmis.json')
writeFileSync(hedef, JSON.stringify(kb, null, 2) + '\n')
console.log(`[yardim-kb] ${kb.girisler.length} giriş yazıldı → lib/asistan/yardim/kb.uretilmis.json`)
