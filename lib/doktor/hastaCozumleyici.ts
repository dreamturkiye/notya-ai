/**
 * NOTYA-KONSULT-02 — Doktorun serbest konuşmasından hasta çözümleme.
 *
 * Apple sadelik ilkesi: doktor ayrı bir ekrana gitmez; asistana "Mehmet Yılmaz kaç kere
 * geldi?" ya da "son hastamın ilaçları neydi?" der. Bu modül mesajdaki hasta göndermesini
 * doktorun kendi kayıtlı hastalarıyla eşleştirir (isimler şifreli — sunucuda çözülür,
 * asla istemciye ham liste gitmez). Tek eşleşme → dosya bağlanır; birden çok eşleşme →
 * asistan hangisi olduğunu sorar; eşleşme yoksa normal sohbet sürer.
 *
 * Türkçe karakter düzleştirme ile "Cigdem" yazımı "Çiğdem" kaydını bulur.
 *
 * Kaan/Gökhan (2026-09-14): "doğum tarihini hatırlamak zor" — aynı isimli adaylar artık
 * doğum tarihi + son geliş nedeniyle birlikte listelenir (sesBul route bunu okur); doktor
 * doğum tarihiyle, SIRAYLA ("ikincisi"/"birinci hasta") veya son şikayetle seçebilir.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { decrypt } from '@/lib/security/encryption'
import { trAramaNormalize } from '@/lib/utils/turkceArama'
import { arsivsizIlaclar, arsivsizNotlar, arsivsizSeanslar } from '@/lib/doktor/arsiv'
import { klinikAramaMi, klinikAramaYurut, listeSorgusuMu } from '@/lib/doktor/hastaDosyaAra'
import { sorguyuAyikla, tekHastaSorusuMu, type SorguAyik } from '@/lib/doktor/hastaAramaFiltre'
import { kohortSorusuMu } from '@/lib/asistan/aktifHasta'
import { indekssizHastalar, mesajAdaylariniBul } from '@/lib/doktor/hastaAramaIndeksi'

/**
 * NOTYA-SAYIM-ANDA-01 (Kaan, 2026-09-30): a small panel is named — "Kayıtlarda 1 hasta: Kaan Arıoğlu." (≤ 5 names,
 * only when the list IS the whole count); a large panel keeps the number only (the voice rule).
 */
export function sayimCumlesi(cumle: string, hastaSayisi: number, adlar: string[]): string {
  const temiz = adlar.map((a) => String(a || '').trim()).filter(Boolean)
  if (!hastaSayisi || hastaSayisi > 5 || temiz.length !== hastaSayisi) return cumle
  const m = cumle.match(/^(.*?\b\d+ hasta)\.(.*)$/)
  if (!m) return cumle
  return `${m[1]}: ${temiz.join(', ')}.${m[2]}`
}
import { PERSONAS } from '@/lib/asistan/personaEngine'

export interface CozumAday { id: string; ad: string; dobMetin: string; ozet: string }

export type HastaCozumu =
  /** `cevap`: NOTYA-AYSE-100 S2 — a who-question ("son kaydettiğim hasta kim") answered in the resolver; spoken as is. */
  | { tur: 'tek'; patientId: string; ad: string; sayiMetin?: string; cevap?: string }
  | { tur: 'coklu'; adaylar: CozumAday[]; sayiMetin?: string }
  /** `cokAday`: NOTYA-SES-YARIM-01 — the name in the message matches more than 5 patients; nobody is picked, Ayşe asks for the surname. */
  | { tur: 'yok'; sayiMetin?: string; cokAday?: number }
  /**
   * NOTYA-HASTA-EKRAN-ONAY-01 (level-2 fix, RCA 2026-12-10): the name in the message resolved to ONE patient
   * who is NOT the patient currently open on screen (`ekrandakiHastaId`). Before, that single match was returned
   * as `tek` and the chart answered silently — in a live demo a same-named "Neşe Genç" record other than the one
   * on screen was read from. Now the resolver returns `onay` so Ayşe asks which patient is meant BEFORE answering
   * any clinical question. `patientId`/`ad` = the named match; `ekrandakiId`/`ekrandakiAd` = the open patient.
   */
  | { tur: 'onay'; patientId: string; ad: string; ekrandakiId: string; ekrandakiAd?: string; sayiMetin?: string }

/** Ses + sohbet aynı cümleyi söyler — pratik sıralama / çoklu aday LLM'e gitmez. */
export function cozumKonus(cozum: HastaCozumu): string | null {
  if (cozum.tur === 'coklu') {
    const liste = cozum.adaylar
      .map((a, i) => `${i + 1}. ${a.ad}${a.dobMetin ? ` (d.t. ${a.dobMetin})` : ''} — ${a.ozet}`)
      .join('. ')
    const bas = (cozum.sayiMetin || `${cozum.adaylar.length} hasta`).replace(/\.$/, '')
    // One row is an answer, not a choice ("… hastam var mı" with a single match).
    if (cozum.adaylar.length === 1) return `${bas}: ${liste}.`
    return `${bas}: ${liste}. Hangisini istiyorsunuz — birinci, ikinci, adıyla veya şikayetiyle söyleyin.`
  }
  if (cozum.tur === 'yok' && cozum.cokAday) return `Bu adla eşleşen ${cozum.cokAday} hasta var Hocam; soyadını da söyler misiniz?`
  if (cozum.tur === 'yok' && cozum.sayiMetin) return cozum.sayiMetin
  if (cozum.tur === 'tek' && cozum.cevap) return cozum.cevap
  // NOTYA-HASTA-EKRAN-ONAY-01: the named patient is not the one open on screen — confirm before answering.
  if (cozum.tur === 'onay') {
    const ekran = String(cozum.ekrandakiAd || '').trim()
    if (ekran) return `Ekranda açık olan hasta ${ekran}, ama siz ${cozum.ad} için soruyor gibisiniz. Hangi hastayı kastediyorsunuz Hocam — ${ekran} mı, ${cozum.ad} mı?`
    return `Ekranda açık olan hastadan farklı bir hasta buldum: ${cozum.ad}. Devam etmeden önce hangi hastayı kastettiğinizi doğrular mısınız Hocam?`
  }
  return null
}

export function duzle(s: string): string {
  return trAramaNormalize(s).replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim()
}
/**
 * NOTYA-SES-DOLGU-01 (Dr. Gökhan, 2026-09-25): spoken requests carry pauses and fillers
 * ("Umutcan, eee, Türkoğlu'nun…") and speech recognition may split a name ("Umut Can").
 * Tokens of the (duzle'd) message without fillers / single letters, plus adjacent pairs joined.
 */
const DOLGU = new Set(['e', 'ee', 'eee', 'eeee', 'i', 'ii', 'iii', 'hm', 'hmm', 'hmmm', 'mm', 'mmm', 'sey', 'ya', 'yani', 'hani'])
/**
 * NOTYA-HASTA-ODAK-01 (Dr. Gökhan canlı vaka, 2026-09-26): "Biraz koy. Ayşe, benim spesifik arzum... aşı karnesini
 * gösterir misin?" — doktor asistana seslendi, çözümleyici "Ayşe"yi hasta adı sandı ve Ayşe Yeşil'in (5 yaş) dosyasını
 * açtı; o sırada konuşulan hasta Umutcan Türkoğlu'ydu. Eski HITAP yalnız mesaj başındaki / "merhaba" sonrası hitabı
 * siliyordu. Şimdi: (1) her persona adı (30 uzman), (2) cümle başında / noktalama sonrası / hitap fiilinden sonra ve
 * ardından virgül-nokta gelen ya da "Hocam / Hanım" ile biten ad, mesajın NERESİNDE olursa olsun hitaptır;
 * (3) tek başına bir persona adı kısmi eşleşmede (kismi) hiçbir hastayı seçemez — tam ad ("Ayşe Yeşil") aynen çalışır.
 */
/** "Prof. Dr. Ayşe Kaya" → "Ayşe". */
export function personaIlkAdi(ad: string | null | undefined): string {
  return String(ad || '').replace(/^\s*(prof\.?\s*)?(dr\.?\s*)?/i, '').trim().split(/\s+/)[0] || ''
}
function personaIlkAdlari(): string[] {
  const adlar = new Set<string>()
  for (const p of Object.values(PERSONAS)) {
    const ham = personaIlkAdi(p.name)
    if (!ham) continue
    adlar.add(ham.toLocaleLowerCase('tr'))
    const duz = duzle(ham)
    if (duz) adlar.add(duz)
  }
  return Array.from(adlar).filter(Boolean).sort((a, b) => b.length - a.length)
}
const PERSONA_ADLARI = personaIlkAdlari()
/** duzle'd persona first names — partial-name matching must never be triggered by one of these. */
const PERSONA_ADLARI_DUZ = new Set(PERSONA_ADLARI.map(duzle).filter(Boolean))
const kacis = (x: string) => x.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&')
const AD_ALT = PERSONA_ADLARI.map(kacis).join('|')
const HITAP = new RegExp(
  '(^|[.!?;:,]\\s*|\\b(?:merhaba|selam|günaydın|iyi akşamlar|iyi günler|hey|bak|bana|söyle|peki|tamam|evet|hayır|lütfen)\\s+)' +
  '(?:' + AD_ALT + ')(?:\\s+(?:hanım|hanim|hocam|hoca))?\\s*(?:[,.!?;:]|$)',
  'giu'
)
/** "Ayşe Hocam" / "Ayşe Hanım" anywhere is the assistant; no patient is addressed as Hocam. */
const HITAP_HOCAM = new RegExp('\\b(?:' + AD_ALT + ')\\s+(?:hanım|hanim|hocam|hoca)\\b', 'giu')
export function hitapsiz(mesaj: string): string {
  return String(mesaj || '')
    .replace(HITAP, (_t, bas) => String(bas || '') + ' ')
    .replace(HITAP_HOCAM, ' ')
}
/**
 * NOTYA-AYSE-GERI-01 (audit §4.3): a patient whose first name is also a persona name ("Ayşe Yeşil" on Ayşe's own
 * panel) could never be found by first name — "Ayşe'nin son aşı tarihi ne" answered "Son 90 gün 0 hasta". The
 * guard exists for the vocative ("Ayşe, aşı karnesini gösterir misin" opened Ayşe Yeşil's chart while another
 * patient was being discussed). Turkish marks the difference: nobody ADDRESSES the assistant with a case ending.
 * A persona name that carries one ("Ayşe'nin", "Ayşeye", "Ayşe'den") or is named as a patient ("Ayşe için",
 * "Ayşe adlı hasta", "hastam Ayşe") is a patient reference; the bare name stays an address and matches nobody.
 * Input is the duzle'd message after hitapsiz(); returns the persona names used as a patient reference.
 */
export function hastaOlarakAnilanPersonaAdlari(duzMesaj: string): Set<string> {
  const m = ' ' + duzMesaj + ' '
  const bulunan = new Set<string>()
  for (const ad of PERSONA_ADLARI_DUZ) {
    const ekli = new RegExp(` ${ad}(?: (?:n?[iu]n|[ny][iuae]|[dt][ae]n?|y?l[ae])|(?:n?[iu]n|[ny]?[iuae]|[dt][ae]n?|y?l[ae])) `)
    const hastaDiye = new RegExp(` ${ad} (?:icin|adli|adinda|adindaki|isimli|ismindeki|hasta\\w*) | (?:hastam|hastamiz|hasta) ${ad} `)
    if (ekli.test(m) || hastaDiye.test(m)) bulunan.add(ad)
  }
  return bulunan
}
/**
 * NOTYA-KORPUS-KALAN-01 (L-ODAK-HITAP-1): the doctor ADDRESSED the assistant ("Ayşe, aşı karnesini gösterir misin?")
 * and the model, writing its tool call, turned the address into a patient ("Ayşe'nin aşı karnesi", hasta_adi "Ayşe").
 * The resolver trusts a case ending and a bare `hasta_adi`, so the chart of the patient called Ayşe answered — the
 * live wrong-chart incident of NOTYA-HASTA-ODAK-01, through the tool. What the doctor said decides, not what the
 * model wrote: when the persona's name is in the doctor's sentence ONLY as an address, it is taken out of the
 * model's text before any patient is resolved. Deterministic; a sentence in which the doctor does name that patient
 * ("Ayşe'nin aşıları", "Ayşe Bozkurt", "Ayşe için") is left alone.
 */
export function hitabiAracSozundenAyikla(aracSozu: string, doktorSozu: string | null | undefined, hitapAdi: string | null | undefined): string {
  const ad = duzle(String(hitapAdi || ''))
  const doktorDuz = duzle(String(doktorSozu || ''))
  if (!ad || !doktorDuz.split(' ').includes(ad)) return aracSozu
  // What is left of the doctor's sentence once the address is stripped: any trace of the name there is a patient.
  const kalan = duzle(hitapsiz(String(doktorSozu)))
  if (kalan.split(' ').some((t) => t.startsWith(ad))) return aracSozu
  // The name alone ("Ayşe." as the answer to "Hangi hasta için Hocam?") addresses nobody: it is the patient's name.
  if (!kalan) return aracSozu
  const adli = new RegExp(`^${ad}(?: ?(?:n?[iu]n|[ny]?[iuae]|[dt][ae]n?|y?l[ae]))?$`)
  return String(aracSozu || '').split(/\s+/).filter((w) => !adli.test(duzle(w))).join(' ').trim()
}
export function sesliSozTokenlari(duzMesaj: string): Set<string> {
  const t = duzMesaj.split(' ').filter((x) => x.length >= 2 && !DOLGU.has(x))
  const s = new Set(t)
  for (let i = 0; i + 1 < t.length; i++) s.add(t[i] + t[i + 1])
  return s
}
/** Every part of a multi-word name appears as a word (any order, words in between allowed). */
export function tumAdParcalariVar(adDuz: string, tokenlar: Set<string>): boolean {
  const p = adDuz.split(' ').filter(Boolean)
  return p.length >= 2 && p.every((x) => tokenlar.has(x))
}

/**
 * Chitchat has no patient name. Decrypting every chart on those turns is the
 * pause before the model can start ("bir kahve içelim mi"). An unknown word
 * still scans — a first name must never be skipped.
 */
const AD_OLMAYAN = new Set([
  'ben', 'sen', 'siz', 'biz', 'bir', 'bu', 'su', 'cok', 'iyi', 'iyiyim', 'iyisin', 'iyisiniz', 'iyiyiz',
  'tesekkur', 'tesekkurler', 'sagol', 'sagolun', 'ederim', 'merhaba', 'merhabalar', 'selam', 'selamlar', 'nasilsin', 'nasilsiniz', 'naber',
  'gunaydin', 'aksamlar', 'geceler', 'hocam', 'hoca', 'hanim', 'bey', 'lutfen', 'rica', 'evet', 'hayir',
  'tamam', 'peki', 'olur', 'tabii', 'tabi', 'kahve', 'cay', 'icelim', 'icersin', 'icersiniz', 'iceyim',
  'bugun', 'yarin', 'simdi', 'sizinle', 'seninle', 'benimle', 'bizimle', 'molada', 'molasinda', 'sohbet',
  'edebilirim', 'edebiliriz', 'ederiz', 'gercekten', 'naziksiniz', 'naziksin', 'nazik', 'biraz', 'guzel',
  'hos', 'pardon', 'gorusuruz', 'size', 'bana', 'sana', 'kolay', 'gelsin', 'eyvallah', 'gunler',
  'affedersin', 'affedersiniz', 'buyurun', 'buyrun', 'hadi', 'beraber', 'birlikte', 'isterim', 'isterseniz',
  'ister', 'misiniz', 'musunuz', 'memnun', 'oldum', 'afiyet', 'degil', 'degilim',
])
/**
 * NOTYA-SES-DOLGU-02 (Kaan, canlı vaka 2026-09-28): "nasılsınız" → Fish ASR "nasınsınız" (bir harf düşmüş) —
 * tam eşleşme listesi bunu tanımadı, sohbet 500 hastalık tam taramaya düştü ve alakasız bir dosya açıldı. Ses
 * tanıma küçük yazım farkları üretir; bu yüzden AD_OLMAYAN'a tam eşleşmeyen ama ona 1 düzenleme uzaklıkta olan
 * (tek harf eksik/fazla/değişik) 5+ karakterlik kelimeler de güvenli sayılır. Eşleşmeyen kelime (kısa, ya da
 * 1'den uzak) hâlâ taramayı tetikler — bir isim asla atlanmaz, yalnız bilinen dolgu kelimelerin yazım varyantları
 * atlanır.
 */
function duzenlemeUzakligi1Mi(a: string, b: string): boolean {
  if (a === b) return true
  const la = a.length, lb = b.length
  if (Math.abs(la - lb) > 1) return false
  if (la === lb) {
    let fark = 0
    for (let i = 0; i < la; i++) if (a[i] !== b[i]) { if (++fark > 1) return false }
    return fark === 1
  }
  const [kisa, uzun] = la < lb ? [a, b] : [b, a]
  let i = 0, j = 0, fark = 0
  while (i < kisa.length && j < uzun.length) {
    if (kisa[i] === uzun[j]) { i++; j++; continue }
    if (++fark > 1) return false
    j++
  }
  return true
}
function guvenliKelimeMi(k: string): boolean {
  if (AD_OLMAYAN.has(k)) return true
  if (k.length < 5) return false
  for (const g of AD_OLMAYAN) {
    if (Math.abs(g.length - k.length) <= 1 && duzenlemeUzakligi1Mi(k, g)) return true
  }
  return false
}
/** The doctor asked for names, not just a number. */
export function listeIstenmisMi(mesaj: string): boolean {
  return /\b(listele|liste|hangileri|hangisi|kimler|kimlerdi|isimleri|adlari|hepsini|say bakalim)\b/.test(duzle(mesaj))
}
/**
 * NOTYA-AYSE-GERI-01 (audit §4.3, PR 2): is the message an EXPLICIT count or list question about patients —
 * "kaç hasta", "… hastalarım kimler", "… olanları listele", "hangi hastalar", a practice breakdown or a cohort
 * flag? Only these are answered with the search sentence ("Bugün 3 hasta.", "Kayıtlarda 0 hasta.").
 * A sentence that merely contains a chart word ("randevu oluştur", "otitte ilk seçenek nedir", "epikriz hazırla")
 * is not one; it used to get "Son 90 gün 0 hasta. Filtre: …" and never reached the model.
 */
export function acikKohortSorusuMu(mesaj: string, q: SorguAyik): boolean {
  if (q.sayim || q.cogul || q.kirilim || q.minSeans || q.olcum === 'sure') return true
  if (q.bayrakVe.length || q.seriGecikme || q.mchat || q.persentilEsik || q.yasKirilim || q.ucDeger || q.portalYok || q.hatirlatmaSay || q.ziyaretYok) return true
  if (q.yas && (q.ziyaret || q.pencere)) return true
  return kohortSorusuMu(mesaj) || listeIstenmisMi(mesaj)
}
/**
 * A description of ONE unnamed patient the doctor is looking for: "dün gelen ateşli bebek", "kulak iltihabı olan
 * çocuk". The search may find and open that chart; when it finds nobody the turn goes to the model — a count
 * sentence is not an answer to it. "Ateşli çocukta parasetamol dozu nedir" has no such participle and is a
 * knowledge question.
 */
export function hastaTarifiMi(mesaj: string): boolean {
  const n = ' ' + duzle(mesaj) + ' '
  return / (olan|olmayan|gelen|gelmeyen|kullanan|alan|goren|geciken|gordugum|baktigim|muayene ettigim) /.test(n)
    && / (hasta|hastam|hastamiz|hastayi|hastami|cocuk|cocugu|bebek|bebegi|vaka|vakasi|kiz|oglan|erkek|kadin|bey|hanim) /.test(n)
}
/**
 * NOTYA-KORPUS-KALAN-01 (G-24): "… hastam var mı" asks WHETHER such patients exist. The answer is the count with the
 * names — also when exactly one chart matches. Before, a single match was returned as THE patient and its chart
 * answered the turn (the identity card of the only chart without a birth date instead of "1 hasta: …").
 */
export function varMiSorusuMu(mesaj: string): boolean {
  return / (hasta|hastam|hastamiz|hastalarim|hastalarimiz|hastalar) (var|yok) (mi|mu) /.test(' ' + duzle(mesaj) + ' ')
}
export function adTaramasiGereksizMi(mesaj: string): boolean {
  const kelime = duzle(hitapsiz(mesaj)).split(' ').filter((x) => x.length >= 3 && !DOLGU.has(x))
  return kelime.length > 0 && kelime.every(guvenliKelimeMi)
}
/**
 * NOTYA-SES-YARIM-01: what is left of a message word after a name part is a Turkish case / possessive ending
 * ("umutcanin" → "in", "yesile" → "e") — the word IS that name. "atesli" (→ "li") is a clinical word, not Ateş.
 */
const AD_EKI = /^(n?[iu]n|y?[iu]|y?[ae]|[dt][ae]n?|y?l[ae])$/
const SON_ZIYARET_YOK = 'henüz muayene kaydı yok'
/** patients.name_encrypted holds either a plain name or a JSON {ad} payload — always unwrap. */
export function hastaAdiCoz(nameEncrypted: string | null): string {
  if (!nameEncrypted) return ''
  try {
    const ham = decrypt(nameEncrypted)
    try { return String(JSON.parse(ham).ad || '') } catch { return ham }
  } catch { return '' }
}
function guvenliCoz(v: string | null | undefined): string {
  if (!v) return ''
  try { return decrypt(v) } catch { return '' }
}

/** dd.mm.yyyy / dd/mm/yyyy / dd-mm-yyyy — mesajda geçen bir doğum tarihini yakalar. */
function tarihCoz(mesaj: string): string | null {
  const m = mesaj.match(/\b(\d{1,2})[.\/\-](\d{1,2})[.\/\-](\d{4})\b/)
  if (!m) return null
  const [, gg, aa, yyyy] = m
  return `${yyyy}-${aa.padStart(2, '0')}-${gg.padStart(2, '0')}`
}

// Kaan/Gökhan (2026-09-14) düzeltmesi: "ikincisi" gibi ek almış hâller \b...\b tam kelime
// eşleşmesini geçmiyordu. Ayrıca çıplak "bir"/"iki" gibi son derece yaygın kelimeleri sıra
// göstergesi saymak tehlikeliydi ("bir tane hastam var" gibi cümlelerde yanlış tetiklenirdi).
// Yalnız ORDINAL gövdelerle (önek eşleşmesi, ek toleranslı) veya tek başına rakamla eşleşir.
const ORDINAL_GOVDE: [string, number][] = [
  ['birinci', 0], ['ilk', 0],
  ['ikinci', 1],
  ['ucuncu', 2],
  ['dorduncu', 3],
  ['besinci', 4],
]
function siraCoz(mesaj: string): number | null {
  const kelimeler = duzle(mesaj).split(' ')
  for (const kelime of kelimeler) {
    if (/^[1-5]$/.test(kelime)) return Number(kelime) - 1
    for (const [govde, idx] of ORDINAL_GOVDE) {
      if (kelime.startsWith(govde)) return idx
    }
  }
  return null
}

function trTarih(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** Adayın son onaylı notundan kısa, sesli okunacak bir özet — "son şikayetle ayırt et" için. */
async function sonZiyaretOzeti(supabase: SupabaseClient, doctorId: string, patientId: string): Promise<string> {
  // NOTYA-ARSIV-01: arşivlenmiş muayene "son ziyaret" / "son hastam" olarak okunmaz.
  const { data } = await arsivsizNotlar(supabase, 'basvuru_yakinmasi, content_degerlendirme, sessions!inner(patient_id)')
    .eq('sessions.patient_id', patientId).eq('doctor_id', doctorId).not('approved_at', 'is', null)
    .order('created_at', { ascending: false }).limit(1)
  const n = data?.[0] as { basvuru_yakinmasi?: string | null; content_degerlendirme?: string | null } | undefined
  const t = (n?.basvuru_yakinmasi || n?.content_degerlendirme || '').trim()
  if (!t) return SON_ZIYARET_YOK
  const ilkCumle = t.split(/(?<=[.!?])\s/)[0] || t
  return ilkCumle.length > 90 ? `${ilkCumle.slice(0, 89)}…` : ilkCumle
}

async function adaylariZenginlestir(supabase: SupabaseClient, doctorId: string, adaylar: { id: string; ad: string }[]): Promise<CozumAday[]> {
  const { data: hastalar } = await supabase.from('patients').select('id, dob_encrypted').eq('doctor_id', doctorId).in('id', adaylar.map((a) => a.id))
  const dobMap = new Map((hastalar || []).map((h) => [h.id, guvenliCoz(h.dob_encrypted)]))
  const zengin = await Promise.all(adaylar.map(async (a) => ({
    id: a.id, ad: a.ad,
    dobMetin: trTarih(dobMap.get(a.id) || null),
    ozet: await sonZiyaretOzeti(supabase, doctorId, a.id),
  })))
  // Sıralı ve KARARLI: her çağrıda aynı sırada döner ki "ikincisi" tutarlı olsun
  return zengin.sort((a, b) => a.id.localeCompare(b.id))
}

/** Name parts that are ordinary words of every sentence about the practice; they select a patient only inside the full name. */
const GENEL_AD_PARCASI = new Set(['hasta'])
/** More unindexed patients than this and the id filter is pointless — the doctor's whole list is read instead. */
const INDEKSSIZ_TAVANI = 100
/** This doctor's active patients whose indexed name parts may match the message tokens (index miss → full scan). */
async function adAdaylariniYukle(supabase: SupabaseClient, doctorId: string, tokenlar: Set<string>): Promise<{ id: string; name_encrypted: string | null }[]> {
  // NOTYA-AYSE-GERI-07: a patient with no index row is a candidate too — the index cannot say "no" for it.
  const [indeksAdaylari, indekssiz] = await Promise.all([mesajAdaylariniBul(supabase, doctorId, tokenlar), indekssizHastalar(supabase, doctorId)])
  const tamTarama = indeksAdaylari === null || indekssiz === null || indekssiz.length > INDEKSSIZ_TAVANI
  const adaylarIdSeti = tamTarama ? null : new Set([...Array.from(indeksAdaylari), ...indekssiz])
  if (adaylarIdSeti !== null && adaylarIdSeti.size === 0) return []
  let sorgu = supabase.from('patients').select('id, name_encrypted').eq('doctor_id', doctorId).eq('is_active', true)
  if (adaylarIdSeti) sorgu = sorgu.in('id', Array.from(adaylarIdSeti))
  const { data } = await sorgu.limit(500)
  return data || []
}

/** Turkish case ending glued onto a name ("Yılmazın", "Güneşe") — not a derivation ("güneşli" is weather, not Güneş). */
const AD_HAL_EKI = '(?:n?[iu]n|[ny]?[iuae]|[dt][ae]n?|y?l[ae])?'
/**
 * NOTYA-KAPSAM-06: does the message name one of THIS doctor's patients? Name-only — no clinical search, no count —
 * and doctor-scoped like the resolver, so a name that is not this doctor's patient gives null whether or not another
 * doctor has that patient. 'tam' = a full name (two or more words) as consecutive words; 'tek' = one name part.
 */
export async function mesajdakiHastaAdi(supabase: SupabaseClient, doctorId: string, mesaj: string): Promise<'tam' | 'tek' | null> {
  if (adTaramasiGereksizMi(mesaj)) return null
  const sozcukler = duzle(hitapsiz(mesaj)).split(' ').filter((x) => x && !DOLGU.has(x))
  if (sozcukler.length === 0) return null
  const metin = ' ' + sozcukler.join(' ') + ' '
  const hastalar = await adAdaylariniYukle(supabase, doctorId, sesliSozTokenlari(sozcukler.join(' ')))
  let tek = false
  for (const h of hastalar) {
    const adDuz = duzle(hastaAdiCoz(h.name_encrypted))
    if (!adDuz) continue
    if (adDuz.includes(' ') && new RegExp(' ' + adDuz + AD_HAL_EKI + ' ').test(metin)) return 'tam'
    if (tek) continue
    const parcalar = adDuz.split(' ').filter((p) => p.length >= 3 && !PERSONA_ADLARI_DUZ.has(p))
    tek = parcalar.some((p) => new RegExp(' ' + p + AD_HAL_EKI + ' ').test(metin))
  }
  return tek ? 'tek' : null
}

/**
 * NOTYA-KORPUS-KALAN-01 (Y-080, T-025): which words of the message are name parts of THIS doctor's patients? Name-only
 * and doctor-scoped like mesajdakiHastaAdi; returns the normalized parts ("tarik", "ozdemir"), never an id or a chart.
 * The caller uses it so that a patient's name is not "repaired" into a date word after a calendar turn.
 */
export async function mesajdakiAdParcalari(supabase: SupabaseClient, doctorId: string, mesaj: string): Promise<Set<string>> {
  const bulunan = new Set<string>()
  const sozcukler = duzle(mesaj).split(' ').filter((x) => x && !DOLGU.has(x))
  if (sozcukler.length === 0) return bulunan
  const hastalar = await adAdaylariniYukle(supabase, doctorId, sesliSozTokenlari(sozcukler.join(' ')))
  for (const h of hastalar) {
    for (const p of duzle(hastaAdiCoz(h.name_encrypted)).split(' ').filter((x) => x.length >= 3)) {
      const re = new RegExp('^' + p + AD_HAL_EKI + '$')
      if (sozcukler.some((s) => re.test(s))) bulunan.add(p)
    }
  }
  return bulunan
}

export async function hastaninSozunuCoz(
  supabase: SupabaseClient,
  doctorId: string,
  mesaj: string,
  /** NOTYA-BETA-0925: kimlik sorusu ("annesinin adı ne") yalnız adla çözülür — "anne" kelimesi klinik arama filtresine dönmez. */
  /** `kohortsuz`: a chart is open and the question is about it — no name in the message means no all-patients search. */
  /** `hitapAdi`: first name of the colleague the doctor is talking to ("Ayşe") — see the bare-name guard below. */
  /** `adKesin`: the text IS a patient name (a tool call's `hasta_adi`), not a sentence — no address is stripped from it. */
  /**
   * NOTYA-HASTA-EKRAN-ONAY-01: `ekrandakiHastaId`/`ekrandakiHastaAd` = the patient open on screen. When a NAME in the
   * message resolves to a single patient OTHER than this one, the result becomes `onay` (confirm) instead of a silent
   * `tek`. Pass it from the clinical-answer path; leave it unset and behaviour is unchanged (never asks).
   */
  secenek: { yalnizAd?: boolean; tz?: string; kohortsuz?: boolean; hitapAdi?: string; adKesin?: boolean; ekrandakiHastaId?: string | null; ekrandakiHastaAd?: string | null } = {}
): Promise<HastaCozumu> {
  const m = ' ' + duzle(mesaj) + ' '
  // A bare who-question ("… hasta kim", "hangi hastayı gördüm") is answered here; a question about that patient
  // ("son hastamın aşıları") opens the chart as before.
  const kimSorusu = /\bkim(di|dir)?\b|hangi hasta/.test(m) && !/(asi|ilac|kilo|boy|yas|tani|recete|alerji|not|lab|tahlil)\w*/.test(m.replace(/ (son|en son) (recete\w*|ilac(?:i)? yazdigim)/, ' '))
  const sonHastaAdi = async (pid: string | null | undefined, varsayilan: string, etiket: string): Promise<HastaCozumu | null> => {
    if (!pid) return null
    const { data: p } = await supabase.from('patients').select('id, name_encrypted').eq('id', pid).eq('doctor_id', doctorId).maybeSingle()
    if (!p) return null
    const ad = hastaAdiCoz(p.name_encrypted) || varsayilan
    return { tur: 'tek', patientId: p.id, ad, ...(kimSorusu ? { cevap: `${etiket}: ${ad}.` } : {}) }
  }
  // NOTYA-AYSE-100 S2: "son kaydettiğim hasta" is the newest chart, "son reçetem hangi hastaya" the newest prescription.
  if (/ (son|en son)( olarak)? (kaydettigim|kayit ettigim|ekledigim|actigim|olusturdugum) hasta/.test(m)) {
    const { data } = await supabase.from('patients').select('id').eq('doctor_id', doctorId).eq('is_active', true)
      .order('created_at', { ascending: false }).limit(1)
    const c = await sonHastaAdi(data?.[0]?.id, 'son kayıt', 'Son kaydettiğiniz hasta')
    if (c) return c
  }
  if (/ (son|en son) (recete\w*|ilac(?:i)? yazdigim|yazdigim ilac)/.test(m) && /hasta|kim/.test(m)) {
    const { data } = await arsivsizIlaclar(supabase, 'patient_id, ilac_adi, created_at').eq('doctor_id', doctorId)
      .not('patient_id', 'is', null).order('created_at', { ascending: false }).limit(1)
    const ilk = data?.[0] as { patient_id?: string; ilac_adi?: string; created_at?: string } | undefined
    const c = await sonHastaAdi(ilk?.patient_id, 'son reçete', 'Son reçeteniz')
    if (c) return c.tur === 'tek' && c.cevap && ilk?.ilac_adi ? { ...c, cevap: `Son reçeteniz: ${c.ad} — ${ilk.ilac_adi} (${trTarih(ilk.created_at || null)}).` } : c
  }
  // "son hastam" / "az önceki hasta" / "en son gelen hasta" / "en son hangi hastayı gördüm"
  if (/ (son|az onceki|en son)( gelen| muayene ettigim| gordugum| baktigim| hangi)? hasta/.test(m)) {
    const { data } = await arsivsizSeanslar(supabase, 'patient_id').eq('doctor_id', doctorId)
      .not('patient_id', 'is', null).order('created_at', { ascending: false }).limit(1)
    const c = await sonHastaAdi(data?.[0]?.patient_id, 'son hasta', 'Son gördüğünüz hasta')
    if (c) return c
  }
  if (adTaramasiGereksizMi(mesaj)) return { tur: 'yok' }
  const adMesaji = secenek.adKesin ? mesaj : hitapsiz(mesaj)
  const mAd = ' ' + duzle(adMesaji) + ' '
  const tokenlar = sesliSozTokenlari(duzle(adMesaji))
  const anilanPersona = hastaOlarakAnilanPersonaAdlari(duzle(adMesaji))
  // The bare-name guard protects the colleague being spoken to. When the caller says who that is, the other
  // personas' first names (Mehmet, Deniz, Elif …) are ordinary patient names; otherwise every persona name is guarded.
  const hitapDuz = secenek.hitapAdi ? duzle(secenek.hitapAdi) : ''
  const hitapAdiMi = (p: string) => (secenek.adKesin ? false : hitapDuz ? p === hitapDuz : PERSONA_ADLARI_DUZ.has(p))
  // Eskiden: doktorun TUM aktif hastalari (<=500) cozulup tek tek karsilastirilirdi. Artik mesajin konusma
  // token'lari, hic kimseyi cozmeden, indekslenmis ad-parca ozetleriyle eslestirilir; yalnizca indeksin
  // 'olasi aday' dedigi hastalar cozulur. Indeks kullanilamazsa (hata) eski tam-tarama davranisina guvenli
  // donus yapilir - davranis asla daralmaz, sadece hizlanir.
  const hastalar = await adAdaylariniYukle(supabase, doctorId, tokenlar)
  const tam: { id: string; ad: string }[] = []
  const kismi: { id: string; ad: string }[] = []
  /** Candidates whose name is said as a word of its own ("Umutcan", "Umutcan'ın", "Umutcanın") — not a clinical word that merely starts like a name ("ateşli"). */
  const kesin = new Set<string>()
  const tokenDizisi = Array.from(tokenlar)
  const adOlarakGecer = (p: string) => tokenlar.has(p) || tokenDizisi.some((t) => t.startsWith(p) && AD_EKI.test(t.slice(p.length)))
  for (const h of hastalar) {
    const ad = hastaAdiCoz(h.name_encrypted)
    if (!ad) continue
    const adDuz = duzle(ad)
    if (!adDuz) continue
    // NOTYA-SUFFIX-TOLERANS-01 (Kaan/Gökhan, 2026-10-01): sesliSozTokenlari strips an apostrophe-separated
    // suffix ("Türkoğlu'nun" -> "türkoğlu") but not one glued straight onto the word with no apostrophe
    // ("yeşilin"), which real doctor speech/typing does constantly. A name-part is still a match if some
    // message token simply STARTS WITH it -- Turkish suffixes only ever append, never prepend, so this is
    // purely additive: it can only turn a past false 'no match' into a match, never break an existing one.
    const parcaUzatilmisVarMi = (p: string) => tokenlar.has(p) || Array.from(tokenlar).some((t) => t.startsWith(p))
    const parcalarUzun = adDuz.split(' ').filter((p) => p.length >= 3)
    const tumParcalarVarGevsek = parcalarUzun.length > 0 && parcalarUzun.every(parcaUzatilmisVarMi)
    if (mAd.includes(' ' + adDuz + ' ') || tumAdParcalariVar(adDuz, tokenlar) || tumParcalarVarGevsek) { tam.push({ id: h.id, ad }); kesin.add(h.id); continue }
    // NOTYA-HASTA-ODAK-01: a persona first name alone ("Ayşe") never partially matches a patient —
    // unless the sentence uses it as a patient reference ("Ayşe'nin", "Ayşe için"), NOTYA-AYSE-GERI-01.
    // NOTYA-AYSE-GERI-07: a name part that is the word "hasta" (QA charts: "Deneme Hasta", "QA Hasta") never matches
    // on its own — "bugün kaç hastam var?" was answered with that chart instead of the count. The full name still works.
    const parcalar = adDuz.split(' ').filter((p) => p.length >= 3 && !GENEL_AD_PARCASI.has(p) && (!hitapAdiMi(p) || anilanPersona.has(p)))
    if (parcalar.some((p) => mAd.includes(' ' + p + ' ') || parcaUzatilmisVarMi(p))) {
      kismi.push({ id: h.id, ad })
      if (parcalar.some(adOlarakGecer)) kesin.add(h.id)
    }
  }

  const cozAdaylar = async (adaylar: { id: string; ad: string }[]): Promise<HastaCozumu> => {
    if (adaylar.length === 1) return { tur: 'tek', patientId: adaylar[0].id, ad: adaylar[0].ad }
    if (adaylar.length === 0 || adaylar.length > 5) return { tur: 'yok' }
    const zengin = await adaylariZenginlestir(supabase, doctorId, adaylar)
    // 1) Doğum tarihiyle daraltma
    const tarih = tarihCoz(mesaj)
    if (tarih) {
      const { data: dobHam } = await supabase.from('patients').select('id, dob_encrypted').eq('doctor_id', doctorId).in('id', zengin.map((z) => z.id))
      const eslesen = (dobHam || []).filter((h) => guvenliCoz(h.dob_encrypted).slice(0, 10) === tarih)
      if (eslesen.length === 1) {
        const aday = zengin.find((z) => z.id === eslesen[0].id)
        if (aday) return { tur: 'tek', patientId: aday.id, ad: aday.ad }
      }
    }
    // 2) Sırayla daraltma ("ikincisi", "2. hasta")
    const sira = siraCoz(mesaj)
    if (sira !== null && zengin[sira]) return { tur: 'tek', patientId: zengin[sira].id, ad: zengin[sira].ad }
    // 3) Son ziyaret özetindeki bir kelimeyle daraltma (ör. "öksürük olan")
    const mDuz = duzle(mesaj)
    const kelimeEslesen = zengin.filter((z) => {
      // The "no visit yet" placeholder is not the patient's complaint: "muayene" in the question must not pick the one without a visit.
      if (z.ozet === SON_ZIYARET_YOK) return false
      const ozetKelime = duzle(z.ozet).split(' ').filter((k) => k.length >= 4)
      return ozetKelime.some((k) => mDuz.includes(k))
    })
    if (kelimeEslesen.length === 1) return { tur: 'tek', patientId: kelimeEslesen[0].id, ad: kelimeEslesen[0].ad }
    return { tur: 'coklu', adaylar: zengin }
  }

  // NOTYA-HASTA-EKRAN-ONAY-01: a by-name single match that is NOT the patient open on screen becomes a confirmation
  // (`onay`) instead of a silent `tek`. No-op unless an on-screen patient was passed; a who/which-patient answer
  // (`cevap`, e.g. "son hastam kim") and an equal match pass through unchanged.
  const ekranId = secenek.ekrandakiHastaId ? String(secenek.ekrandakiHastaId) : null
  const ekranOnayi = (c: HastaCozumu): HastaCozumu => {
    if (!ekranId || c.tur !== 'tek' || c.cevap || c.patientId === ekranId) return c
    return {
      tur: 'onay', patientId: c.patientId, ad: c.ad, ekrandakiId: ekranId,
      ...(secenek.ekrandakiHastaAd ? { ekrandakiAd: String(secenek.ekrandakiHastaAd) } : {}),
      ...(c.sayiMetin ? { sayiMetin: c.sayiMetin } : {}),
    }
  }

  if (secenek.yalnizAd) return ekranOnayi(await cozAdaylar(tam.length > 0 ? tam : kismi))
  // NOTYA-SES-HASTA-01 (Kaan, 2026-09-25): voice sends the doctor's whole sentence ("Ayşe Yeşil adında bir
  // hastamız vardı, en son muayenesinin özeti"); the clinical words used to become search filters that
  // excluded the exactly-named patient and the answer was "kayıt yok". A single patient whose FULL name
  // (at least two words) appears in the sentence is final. Single-word names never qualify, so addressing
  // the assistant ("Merhaba Ayşe") cannot pick a patient.
  if (tam.length === 1 && duzle(tam[0].ad).includes(' ')) return ekranOnayi({ tur: 'tek', patientId: tam[0].id, ad: tam[0].ad })
  const adaylar = tam.length > 0 ? tam : kismi
  if (adaylar.length === 0) return ekranOnayi(await dosyaIleDaralt(supabase, doctorId, mesaj, { tur: 'yok' }, secenek.tz, secenek.kohortsuz))
  // NOTYA-SES-YARIM-01 (Kaan, 2026-10-01; ported from fix/ayse-voice-endpointing-vaccine-table): a name said as a
  // word of its own that matches several patients is a question to the doctor — never a silent pick by the clinical
  // words of the same sentence ("Umutcan'ın aşı karnesi" with two Umutcans), and never the open patient.
  const adKesin = adaylar.every((a) => kesin.has(a.id))
  const sonuc = await dosyaIleDaralt(supabase, doctorId, mesaj, await cozAdaylar(adaylar), secenek.tz, secenek.kohortsuz, adKesin)
  if (sonuc.tur === 'yok' && adKesin && adaylar.length > 5 && !kohortSorusuMu(mesaj)) return { ...sonuc, cokAday: adaylar.length }
  return ekranOnayi(sonuc)
}

async function dosyaIleDaralt(
  supabase: SupabaseClient,
  doctorId: string,
  mesaj: string,
  ad: HastaCozumu,
  tz?: string,
  kohortsuz = false,
  /** The name was said as a word of its own (hastaninSozunuCoz `kesin`). */
  adKesin = false
): Promise<HastaCozumu> {
  const sorgu = sorguyuAyikla(mesaj, undefined, tz)
  const klinik = sorgu.klinik
  if (ad.tur === 'tek' && !klinik) return ad
  // NOTYA-SES-DOLGU-01: a single named patient with a question about him/her ("Umutcan kaç yaşında") is final;
  // only explicit many-patient questions run the clinical search.
  if (ad.tur === 'tek' && !kohortSorusuMu(mesaj)) return ad
  // NOTYA-AYSE-HASTA-01: adı geçen tek hastanın sıralama sorusu o hastanın dosyasından cevaplanır.
  if (tekHastaSorusuMu(ad.tur, mesaj)) return ad
  if (ad.tur === 'coklu' && !klinik) return ad
  // NOTYA-SES-YARIM-01: several patients carry the name the doctor said — ask which one (mirror of the 'tek' rule above).
  if (ad.tur === 'coklu' && adKesin && !kohortSorusuMu(mesaj)) return ad
  if (ad.tur === 'yok' && !klinik) return ad
  // NOTYA-AYSE-GERI-01: the all-patients search answers only an explicit count / list question, or looks for one
  // described patient. Any other sentence — a command, a knowledge question, a request about an unnamed patient —
  // is not a search: no patient, no count sentence, the model answers (and asks which patient when it needs one).
  // With a chart open the caller sets `kohortsuz` for a question that is about that chart; the search is skipped.
  const acikKohort = acikKohortSorusuMu(mesaj, sorgu)
  if (ad.tur === 'yok' && (kohortsuz || (!acikKohort && !hastaTarifiMi(mesaj)))) return ad
  // NOTYA-AKTIF-HASTA-01 (Kaan, 2026-09-29): unnamed clinical searches ("dün gelen ateşli bebek",
  // "kulak iltihabı olan çocuk") run klinikAramaYurut again — the DOSYA-ISTE-01 name guard is withdrawn.

  // "Ayşe, kaç hastam var?" — the address is not a search term. Same strip as the name pass.
  const { adaylar: ara, istatistik, tur: aramaTuru, q: aramaSorgusu } = await klinikAramaYurut(supabase, doctorId, hitapsiz(mesaj), undefined, tz)
  // NOTYA-SES-KAC-HASTA: a pure count ("kaç hasta", "bugün kaç hasta", "kaç hastam var") is answered with the
  // number only. Reading 40 names aloud for "kaç hasta" was the voice failure; a list is given only when asked.
  if (aramaTuru === 'sayim' && ad.tur !== 'tek' && !aramaSorgusu.kirilim && !listeIstenmisMi(mesaj)) {
    return { tur: 'yok', sayiMetin: sayimCumlesi(istatistik.cumle, istatistik.hastaSayisi, ara.map((x) => x.ad)) }
  }
  // NOTYA-SES-HASTA-01: a named patient is never dropped just because the extra words found nothing.
  // List/cohort questions ("ateşli hastalarım kimler") keep the old answer, so "Merhaba Ayşe" never picks a patient.
  // NOTYA-SES-DOLGU-01: "kaç yaşında" about a named patient is not a count; only explicit many-patient questions are.
  if (!ara.length) {
    if (ad.tur === 'tek' && !kohortSorusuMu(mesaj)) return ad
    // NOTYA-AYSE-GERI-01: zero hits is a number only for a count / list question ("Bugün 0 hasta."). A described
    // patient nobody matched goes to the model; a name that matched several patients still asks which one.
    if (!acikKohort) return ad.tur === 'coklu' ? ad : { tur: 'yok' }
    return { tur: 'yok', sayiMetin: istatistik.cumle }
  }

  const liste = listeSorgusuMu(mesaj) || Boolean(istatistik.birim !== 'hasta' && istatistik.cumle) || varMiSorusuMu(mesaj)
  if (ad.tur === 'coklu') {
    const idler = new Set(ad.adaylar.map((a) => a.id))
    const kesi = ara.filter((x) => idler.has(x.id))
    const kaynak = kesi.length ? kesi : ara
    if (kaynak.length === 1 && !liste) {
      return { tur: 'tek', patientId: kaynak[0].id, ad: kaynak[0].ad, sayiMetin: istatistik.cumle }
    }
    return {
      tur: 'coklu',
      adaylar: kaynak.map((x) => ({ id: x.id, ad: x.ad, dobMetin: x.dobMetin, ozet: x.ozet })),
      sayiMetin: istatistik.cumle,
    }
  }

  if (ad.tur === 'tek' && ara.some((x) => x.id === ad.patientId) && !liste) {
    return { ...ad, sayiMetin: istatistik.cumle }
  }

  if (ara.length === 1 && !liste) {
    return { tur: 'tek', patientId: ara[0].id, ad: ara[0].ad, sayiMetin: istatistik.cumle }
  }
  return {
    tur: 'coklu',
    adaylar: ara.map((x) => ({ id: x.id, ad: x.ad, dobMetin: x.dobMetin, ozet: x.ozet })),
    sayiMetin: istatistik.cumle,
  }
}
