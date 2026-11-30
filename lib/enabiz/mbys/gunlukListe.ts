/**
 * SEKRETER-01 (Kaan, 2026-11-30) — "Günün MBYS listesi": the day's visits and every item of each visit that goes to
 * MBYS / e-Nabız, with one status per item. Extends the Gün sonu MBYS kuyruğu (MBYS-YARDIMCI-01); it is not a second
 * system. Notya has no MBYS API: the secretary (or the doctor) copies the field groups into MBYS, then marks the item.
 *
 * Pure module (no I/O): item derivation, status names and transitions, the MBYS field groups of the muayene record and
 * the "Dr. X adına, Y tarafından" label. Safe for client components.
 */
import { MBYS_KAYIT_TURU_AD, type MbysKayit } from './kontrol'

/** One thing of a visit that is entered into MBYS / e-Nabız. Keys match the e-Nabız masa outputs (lib/enabiz/masa.ts). */
export const MBYS_KALEMLERI = ['muayene', 'recete', 'rapor', 'epikriz', 'usg', 'gebe'] as const
export type MbysKalem = (typeof MBYS_KALEMLERI)[number]

export const MBYS_KALEM_AD: Record<MbysKalem, string> = {
  muayene: 'Muayene',
  recete: 'Reçete',
  rapor: 'Rapor',
  epikriz: 'Epikriz',
  usg: 'Görüntüleme',
  gebe: 'Gebe / doğum',
}

export function mbysKalemCoz(ham: unknown): MbysKalem | null {
  return typeof ham === 'string' && (MBYS_KALEMLERI as readonly string[]).includes(ham) ? (ham as MbysKalem) : null
}

/** Which registered printout (belgeler.tur, BELGE-NO-01) makes which list item. Documents not listed never reach MBYS. */
export const BELGE_KALEM: Readonly<Record<string, MbysKalem>> = {
  recete: 'recete',
  muayene_raporu: 'rapor',
  hasta_raporu: 'rapor',
  epikriz: 'epikriz',
  dogum_epikrizi: 'epikriz',
  usg_obstetrik: 'usg',
  usg_jinekolojik: 'usg',
  gebelik_ozeti: 'gebe',
}

/**
 * The items of one approved visit, in MBYS order: the muayene always; a reçete when the note carries medicines or a
 * reçete was printed; rapor / epikriz / görüntüleme / gebe when such a document was registered for the patient that day.
 */
export function vizitKalemleri(g: { ilaclar: unknown; belgeTurleri: readonly string[] }): MbysKalem[] {
  const var_ = new Set<MbysKalem>(['muayene'])
  if (Array.isArray(g.ilaclar) && g.ilaclar.some((x) => x && typeof x === 'object' && String((x as Record<string, unknown>).ad ?? (x as Record<string, unknown>).ilac_adi ?? '').trim())) {
    var_.add('recete')
  }
  for (const t of g.belgeTurleri) {
    const k = BELGE_KALEM[t]
    if (k) var_.add(k)
  }
  return MBYS_KALEMLERI.filter((k) => var_.has(k))
}

/** Browser event: an item status changed — the menu badge and the Ana Sayfa reminder count again. */
export const MBYS_SAYI_OLAY = 'notya:mbys-sayi'

/** Read-only count endpoint behind the badge (403 without the full MBYS right). */
export const MBYS_SAYAC_YOLU = '/api/doktor/araclar/enabiz/mbys?sayac=1'

/** What the count endpoint answers (SEKRETER-10). */
export type MbysSayac = { gun: string; sayi: number; toplam: number; onceki: { sayi: number; enEskiGun: string | null; gunSiniri: number } }

function trGunKisa(gun: string): string {
  const d = new Date(`${gun}T12:00:00Z`)
  return Number.isNaN(d.getTime()) ? gun : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
}

/** The reminder lines (Ana Sayfa card, list banner). null = nothing open. */
export function gunlukHatirlatmaMetni(s: { sayi: number; onceki: { sayi: number; enEskiGun: string | null } }): { bugun: string; onceki: string } | null {
  const bugun = s.sayi > 0 ? `Bugün bildirilmemiş ${s.sayi} MBYS kaydı` : ''
  const onceki = s.onceki.sayi > 0
    ? `Önceki günlerden ${s.onceki.sayi} bildirilmemiş kayıt${s.onceki.enEskiGun ? ` (en eskisi ${trGunKisa(s.onceki.enEskiGun)})` : ''}`
    : ''
  return bugun || onceki ? { bugun, onceki } : null
}

// ── Statuses ──────────────────────────────────────────────────────────────────────────────────────────────────

/** What the list shows. Stored: aktarildi / kaydedildi (= Bildirildi) / hata. Bekliyor = no row. */
export type GunlukDurum = 'bekliyor' | 'aktarildi' | 'bildirildi' | 'hata'
export type KayitliDurum = 'aktarildi' | 'kaydedildi' | 'hata'

export const GUNLUK_DURUM_AD: Record<GunlukDurum, string> = {
  bekliyor: 'Bekliyor',
  aktarildi: 'Aktarıldı',
  bildirildi: 'Bildirildi',
  hata: 'Hata',
}

export function gunlukDurum(kayitli: unknown): GunlukDurum {
  if (kayitli === 'kaydedildi') return 'bildirildi'
  if (kayitli === 'aktarildi') return 'aktarildi'
  if (kayitli === 'hata') return 'hata'
  return 'bekliyor'
}

/** Request value → stored value. "bildirildi" and the older "kaydedildi" ("Kaydettim") are the same state. */
export function kayitliDurumCoz(ham: unknown): KayitliDurum | null {
  if (ham === 'aktarildi') return 'aktarildi'
  if (ham === 'kaydedildi' || ham === 'bildirildi') return 'kaydedildi'
  if (ham === 'hata') return 'hata'
  return null
}

/**
 * Allowed moves. Setting the same status again is a no-op that is allowed (a second tap). Nothing goes back to
 * Bekliyor. Bildirildi is final, except that MBYS may refuse a record later: Bildirildi → Hata.
 */
export function durumGecisi(eski: GunlukDurum, yeni: KayitliDurum): boolean {
  const hedef = gunlukDurum(yeni)
  if (eski === hedef) return true
  if (eski === 'bildirildi') return hedef === 'hata'
  return true
}

/** "Bugün bildirilmemiş 3 kayıt" — every item that is not Bildirildi yet. */
export function bildirilmemisSayisi(kalemler: readonly { durum: GunlukDurum }[]): number {
  return kalemler.filter((k) => k.durum !== 'bildirildi').length
}

// ── Who did it ────────────────────────────────────────────────────────────────────────────────────────────────

/** "Dr. X adına, Y tarafından" when a staff member acted; the doctor's own action shows the doctor only. */
export function yapanEtiketi(g: { doktorAdi: string; yapanRol: string | null | undefined; yapanAdi: string | null | undefined }): string {
  const dr = String(g.doktorAdi || '').trim() || 'Hekim'
  if (!g.yapanRol || g.yapanRol === 'doktor') return dr
  const kim = String(g.yapanAdi || '').trim() || 'personel'
  return `${dr} adına, ${kim} tarafından`
}

// ── MBYS field groups of the muayene record (MBYS screen order) ──────────────────────────────────────────────

export type AlanGrubu = { id: 'kimlik' | 'muayene' | 'tani'; baslik: string; alanlar: { etiket: string; deger: string }[]; metin: string }

function trTarih(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso
}

function grup(id: AlanGrubu['id'], baslik: string, alanlar: { etiket: string; deger: string }[]): AlanGrubu {
  const a = alanlar.map((x) => ({ etiket: x.etiket, deger: String(x.deger || '').trim() }))
  return { id, baslik, alanlar: a, metin: a.map((x) => `${x.etiket}: ${x.deger || '—'}`).join('\n') }
}

/** Hasta Kayıt → Muayene → Tanılar. The muayene groups exist only when the caller may see them (doctor / switch on). */
export function mbysAlanGruplari(k: MbysKayit): AlanGrubu[] {
  const i = k.kimlik
  const kimlikNo = k.kayitTuru === 'yabanci'
    ? { etiket: 'Pasaport No', deger: i.pasaportNo }
    : k.kayitTuru === 'vatansiz'
      ? { etiket: 'Şahıs Numarası', deger: i.sahisNo }
      : { etiket: 'Hasta T.C.', deger: i.tcKimlikNo }
  const gruplar: AlanGrubu[] = [
    grup('kimlik', 'Hasta Kayıt', [
      { etiket: 'Kayıt türü', deger: k.kayitTuru ? MBYS_KAYIT_TURU_AD[k.kayitTuru] : '' },
      kimlikNo,
      { etiket: 'Hasta Adı', deger: i.ad },
      { etiket: 'Hasta Soyadı', deger: i.soyad },
      { etiket: 'Cinsiyet', deger: i.cinsiyet === 'K' ? 'Kadın' : i.cinsiyet === 'E' ? 'Erkek' : '' },
      { etiket: 'Doğum Tarihi', deger: trTarih(i.dogumTarihi) },
      { etiket: 'Uyruk', deger: i.uyruk === 'TR' ? 'Türkiye' : i.uyruk },
    ]),
  ]
  if (k.muayene) {
    const m = k.muayene
    gruplar.push(
      grup('muayene', 'Muayene', [
        { etiket: 'Muayene türü', deger: m.muayeneTuru },
        { etiket: 'Vaka türü', deger: m.vakaTuru },
        { etiket: 'Şikayet', deger: m.sikayet },
        { etiket: 'Hikaye', deger: m.hikaye },
        { etiket: 'Bulgu / Gözlem', deger: m.bulgu },
        { etiket: 'Açıklama', deger: m.aciklama },
        { etiket: 'Boy (cm)', deger: m.boy },
        { etiket: 'Kilo (kg)', deger: m.kilo },
      ]),
      grup('tani', 'Tanılar (ICD-10)', k.tanilar.map((t) => ({ etiket: t.kod, deger: t.ad || t.kod }))),
    )
  }
  return gruplar
}
