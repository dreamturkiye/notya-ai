/**
 * MALI-EKIP-01 — ONE central permission map for the mali müşavirlik office staff roles.
 *
 * This is the müşavir/mükellef analogue of lib/doktor/personelYetki.ts (practice staff). It is the
 * SINGLE source of truth for what each office role may do; nothing else in the code base encodes the
 * matrix. The ekip settings UI uses it to describe each role, and the server (lib/mali/musteri-dosyasi/
 * sunucu.ts → maliMusavir / maliEkipKullanici) uses it to enforce access.
 *
 * Roles (mali_personel.rol, migration 236):
 *   sekreter          front desk / secretary: mükellef list + kayıt, document upload & review,
 *                     mükellef communication (WhatsApp / portal), reminders & takvim. Never accounting
 *                     drafts, never the credential vault, never settings, never deletion.
 *   ofis_asistani     office assistant: everything the sekreter has PLUS read-only accounting reports
 *                     (mizan/muavin, KDV özeti, aylık rapor). Still no drafts, vault, settings, deletion.
 *   muhasebe_elemani  bookkeeper / accounting clerk: document upload & review, read accounting reports,
 *                     and PREPARE drafts (fiş/beyan/bordro/mutabakat) that the müşavir alone approves.
 *                     Never the credential vault, settings, MASAK, e-beyanname filing, or deletion.
 *   stajyer           intern: the most limited — read the mükellef list, upload & read documents, read
 *                     accounting reports. No kayıt, no drafts, no communication, no reminders.
 *
 * The müşavir (owner, rol 'musavir') is never gated here. These four are staff.
 *
 * Pure module: no server imports; safe to import from client components (the ekip page uses the labels).
 */

export const MALI_PERSONEL_ROLLERI = ['sekreter', 'ofis_asistani', 'muhasebe_elemani', 'stajyer'] as const
export type MaliPersonelRol = (typeof MALI_PERSONEL_ROLLERI)[number]
export type MaliRol = 'musavir' | MaliPersonelRol

export function maliPersonelRoluMu(x: unknown): x is MaliPersonelRol {
  return typeof x === 'string' && (MALI_PERSONEL_ROLLERI as readonly string[]).includes(x)
}

export type MaliYetki =
  | 'musteri.liste'     // see the mükellef list + name/contact
  | 'musteri.kayit'     // register a mükellef / edit demographics + contact
  | 'belge.yukle'       // upload documents into Müşteri Dosyası (ingestion)
  | 'belge.incele'      // read / review documents and drafts in the file
  | 'gorusme'           // mükellef communication (WhatsApp / portal messages / e-posta kuyruğu)
  | 'hatirlatma'        // beyan / son gün reminders, takvim
  | 'muhasebe.oku'      // read accounting reports (mizan/muavin, KDV özeti, aylık rapor, fişiltı akışı)
  | 'muhasebe.taslak'   // PREPARE drafts (fiş/beyan/bordro/banka eşleşme/mutabakat); the müşavir approves
  | 'hesap.kendi'       // own profile / password

export const TUM_MALI_YETKILER: readonly MaliYetki[] = [
  'musteri.liste', 'musteri.kayit', 'belge.yukle', 'belge.incele', 'gorusme', 'hatirlatma',
  'muhasebe.oku', 'muhasebe.taslak', 'hesap.kendi',
]

/**
 * The matrix. Least privilege: each role gets only what its job needs. The müşavir (owner) is never in
 * this table — maliMusavir short-circuits for the owner. These are capabilities a STAFF member may hold;
 * the credential vault (kimlik kasası), settings (Ayarlar/profil), staff management, MASAK, e-beyanname
 * filing and record DELETION are held by NO staff role and are enforced as owner-only closed routes below.
 */
export const MALI_ROL_YETKILERI: Record<MaliRol, readonly MaliYetki[]> = {
  musavir: TUM_MALI_YETKILER,
  sekreter: ['musteri.liste', 'musteri.kayit', 'belge.yukle', 'belge.incele', 'gorusme', 'hatirlatma', 'hesap.kendi'],
  ofis_asistani: ['musteri.liste', 'musteri.kayit', 'belge.yukle', 'belge.incele', 'gorusme', 'hatirlatma', 'muhasebe.oku', 'hesap.kendi'],
  muhasebe_elemani: ['musteri.liste', 'belge.yukle', 'belge.incele', 'muhasebe.oku', 'muhasebe.taslak', 'hatirlatma', 'hesap.kendi'],
  stajyer: ['musteri.liste', 'belge.yukle', 'belge.incele', 'muhasebe.oku', 'hesap.kendi'],
}

export function maliIzinVarMi(rol: MaliRol | null | undefined, yetki: MaliYetki): boolean {
  if (!rol) return false
  return (MALI_ROL_YETKILERI[rol] || []).includes(yetki)
}

// ─── Route → capability table ────────────────────────────────────────────────────────────────────────

type MaliKural = {
  /** Path prefix (matched on a segment boundary). Longest match wins. */
  yol: string
  /** Capability for GET/HEAD/OPTIONS. */
  oku?: MaliYetki
  /** Capability for every other method. `null` = owner (müşavir) only. */
  yaz?: MaliYetki | null
  /** `oku: null` = closed to every staff role for reads too (owner only). */
  okuKapali?: boolean
}

const K = (yol: string, oku: MaliYetki, yaz: MaliYetki | null): MaliKural => ({ yol, oku, yaz })
/** Closed to every staff role — the müşavir (owner) only. */
const SADECE_MUSAVIR = (yol: string): MaliKural => ({ yol, okuKapali: true, yaz: null })

export const MALI_ROTA_YETKILERI: readonly MaliKural[] = [
  // ── mükellef roster + file
  K('/api/mali/musteriler', 'musteri.liste', 'musteri.kayit'),   // DELETE is handled in-route (sil = owner only)
  K('/api/mali/musteri-intake', 'musteri.kayit', 'musteri.kayit'),
  K('/api/mali/ingestion', 'belge.yukle', 'belge.yukle'),
  K('/api/mali/musteri-dosyasi/is', 'muhasebe.oku', 'muhasebe.taslak'),
  K('/api/mali/musteri-dosyasi/gecmis', 'belge.incele', null),
  K('/api/mali/musteri-dosyasi', 'belge.incele', 'belge.yukle'),

  // ── accounting: read reports; prepare drafts (approval stays with the müşavir)
  // MALI-RAPOR-01: the Raporlar aggregation. Route-level read = musteri.liste so every staff role may
  // open the operational reports (portföy/beyan/görev/onay/eksik belge); the FINANCIAL sections (KDV
  // özeti, dönem karşılaştırma, bordro/SGK) are gated inside the route by muhasebe.oku, and MASAK
  // izleme by owner-only — so a sekreter sees the reduced set, never the figures.
  K('/api/mali/rapor', 'musteri.liste', null),
  K('/api/mali/aylik-rapor', 'muhasebe.oku', null),
  K('/api/mali/kdv-ozet', 'muhasebe.oku', null),
  K('/api/mali/mevzuat-takip', 'muhasebe.oku', null),
  K('/api/mali/fisilti', 'muhasebe.oku', null),
  K('/api/mali/fis-taslak', 'muhasebe.oku', 'muhasebe.taslak'),
  K('/api/mali/beyan-taslak', 'muhasebe.oku', 'muhasebe.taslak'),
  K('/api/mali/bordro', 'muhasebe.oku', 'muhasebe.taslak'),
  K('/api/mali/bordro-pdf', 'muhasebe.oku', 'muhasebe.taslak'),
  K('/api/mali/banka-eslesme', 'muhasebe.oku', 'muhasebe.taslak'),
  K('/api/mali/hesap-kodu', 'muhasebe.oku', 'muhasebe.taslak'),
  K('/api/mali/mutabakat', 'muhasebe.oku', 'muhasebe.taslak'),

  // ── communication + reminders
  K('/api/mali/whatsapp', 'gorusme', 'gorusme'),
  K('/api/mali/portal', 'gorusme', 'gorusme'),
  K('/api/mali/hatirlatma', 'hatirlatma', 'hatirlatma'),
  K('/api/mali/takvim', 'hatirlatma', 'hatirlatma'),
  // MALI-TAKVIM-01: the read-only Takvim panosu aggregation (Bugün/Bu Hafta/Bu Ay).
  K('/api/mali/takvim-pano', 'hatirlatma', null),
  // MALI-GOREV-01: every staff role may SEE görevler assigned to them (musteri.liste); creating /
  // completing a görev needs 'hatirlatma' (sekreter / ofis_asistani / muhasebe_elemani — not stajyer).
  // Reassigning a görev to another staff member is owner-only (enforced in-route).
  K('/api/mali/gorev', 'musteri.liste', 'hatirlatma'),

  // ── own account (every staff role)
  K('/api/mali/profil/avatar', 'hesap.kendi', 'hesap.kendi'),

  // ── OWNER (müşavir) ONLY — closed to every staff role, reads included:
  SADECE_MUSAVIR('/api/mali/ekip'),                    // staff management itself
  SADECE_MUSAVIR('/api/mali/ayarlar'),                 // office settings
  SADECE_MUSAVIR('/api/mali/profil'),                  // müşavir identity / profile (avatar handled above)
  SADECE_MUSAVIR('/api/mali/musteri-dosyasi/kimlik'),  // the credential vault (kimlik kasası)
  SADECE_MUSAVIR('/api/mali/musteri-dosyasi/yetki'),   // KVKK authorization records
  SADECE_MUSAVIR('/api/mali/musteri-dosyasi/onay'),    // draft approval (the müşavir approves)
  SADECE_MUSAVIR('/api/mali/masak'),                   // MASAK — the müşavir's legal responsibility
  SADECE_MUSAVIR('/api/mali/ebeyan'),                  // e-beyanname filing with müşavir credentials
  SADECE_MUSAVIR('/api/mali/edevlet'),                 // e-Devlet with müşavir credentials
  SADECE_MUSAVIR('/api/mali/portal-admin'),            // portal administration
  SADECE_MUSAVIR('/api/mali/derya-hafiza'),            // Derya's memory (the müşavir's assistant brain)
  SADECE_MUSAVIR('/api/mali/eylem'),                   // Derya actions
  SADECE_MUSAVIR('/api/mali/sihirli-uclu'),            // Derya's "sihirli üçlü" owner tooling
  SADECE_MUSAVIR('/api/mali/session-not'),             // Derya session notes
  SADECE_MUSAVIR('/api/mali/derya-hafiza/kayitlar'),
]

function maliYolEsler(kuralYolu: string, yol: string): boolean {
  const kuralParcalari = kuralYolu.split('/').filter(Boolean)
  const yolParcalari = yol.split('/').filter(Boolean)
  if (yolParcalari.length < kuralParcalari.length) return false
  return kuralParcalari.every((p, i) => (p === '[id]' ? yolParcalari[i].length > 0 : p === yolParcalari[i]))
}

export function maliKuralBul(yol: string): MaliKural | null {
  let en: MaliKural | null = null
  let enUzunluk = -1
  for (const k of MALI_ROTA_YETKILERI) {
    if (!maliYolEsler(k.yol, yol)) continue
    const uzunluk = k.yol.split('/').length
    if (uzunluk > enUzunluk) { en = k; enUzunluk = uzunluk }
  }
  return en
}

export type MaliYolKarari = { izin: true } | { izin: false; neden: 'sinifsiz' | 'kapali' | 'yetki' }

/**
 * May `rol` call `yontem yol`? müşavir (owner): always. A staff role: only through the table — DEFAULT-DENY
 * (fail closed, least privilege). An unlisted route is closed to staff (neden 'sinifsiz'): the müşavir still
 * reaches it; a staff member is refused until the route is classified here.
 */
export function maliYolIzniVarMi(rol: MaliRol, yol: string, yontem: string): MaliYolKarari {
  if (rol === 'musavir') return { izin: true }
  const kural = maliKuralBul(yol)
  if (!kural) return { izin: false, neden: 'sinifsiz' }
  const okuma = yontem === 'GET' || yontem === 'HEAD' || yontem === 'OPTIONS'
  if (okuma) {
    if (kural.okuKapali || !kural.oku) return { izin: false, neden: 'kapali' }
    return maliIzinVarMi(rol, kural.oku) ? { izin: true } : { izin: false, neden: 'yetki' }
  }
  if (!kural.yaz) return { izin: false, neden: 'kapali' }
  return maliIzinVarMi(rol, kural.yaz) ? { izin: true } : { izin: false, neden: 'yetki' }
}

// ─── Labels (Türkiye-only product; mali is not in the country builds) ──────────────────────────────────

export const MALI_ROL_ETIKETI_TR: Record<MaliPersonelRol, string> = {
  sekreter: 'Sekreter',
  ofis_asistani: 'Ofis asistanı',
  muhasebe_elemani: 'Muhasebe elemanı',
  stajyer: 'Stajyer',
}
export const MALI_ROL_KISA_ETIKETI_TR = MALI_ROL_ETIKETI_TR

export const MALI_ROL_ACIKLAMASI_TR: Record<MaliPersonelRol, string> = {
  sekreter: 'Mükellef listesi ve kaydı, belge yükleme ve inceleme, mükellef iletişimi (WhatsApp / portal) ve hatırlatmalar. Muhasebe taslağı hazırlayamaz, kimlik kasasına, ayarlara ve silmeye erişemez.',
  ofis_asistani: 'Sekreterin yaptığı her şey ve ayrıca mizan/muavin, KDV özeti, aylık rapor gibi muhasebe raporlarını yalnızca görüntüleme. Taslak hazırlayamaz; kimlik kasası, ayarlar ve silme kapalıdır.',
  muhasebe_elemani: 'Belge yükleme ve inceleme, muhasebe raporlarını görüntüleme ve fiş/beyan/bordro/mutabakat taslaklarını hazırlama — onayı yalnız müşavir verir. Kimlik kasası, ayarlar, MASAK, e-beyanname gönderimi ve silme kapalıdır.',
  stajyer: 'En kısıtlı rol: mükellef listesini ve belgeleri görüntüleme, belge yükleme, muhasebe raporlarını okuma. Mükellef kaydı, taslak, iletişim ve hatırlatma yetkisi yoktur.',
}

export const MALI_ROL_DAVET_CUMLESI_TR: Record<MaliPersonelRol, string> = {
  sekreter: 'sekreter olarak çalışmaya davet etti. Mükellef kayıtlarını, belgeleri ve iletişimi yönetebileceksiniz.',
  ofis_asistani: 'ofis asistanı olarak çalışmaya davet etti. Mükellef işlerini yürütüp muhasebe raporlarını görüntüleyebileceksiniz.',
  muhasebe_elemani: 'muhasebe elemanı olarak çalışmaya davet etti. Belgeleri işleyip muhasebe taslakları hazırlayabileceksiniz; onayı müşaviriniz verir.',
  stajyer: 'stajyer olarak çalışmaya davet etti. Mükellef listesini ve belgeleri görüntüleyip belge yükleyebileceksiniz.',
}
