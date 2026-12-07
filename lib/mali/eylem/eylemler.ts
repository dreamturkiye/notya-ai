/**
 * MALI-DERYA-EYLEM-01 — Derya'nın temel eylemleri (Türkiye-only, core, mükellef-ortak).
 *
 * Her `calistir`, repoda ZATEN VAR OLAN paylaşılan yazım yolunu çağırır (yeni bir motor
 * yazılmaz): müşteri oluşturma `musteriOlustur`, otomasyon işleri `isKuyrugaEkle`
 * (mali_worker_isleri + onay kuyruğu). GÖNDERİM/İMZA/SİLME T3'tür ve burada YOKTUR
 * (lib/mali/eylem/yasakli.ts).
 */
import { maliEylemYap, type MaliEylemTanimi } from './tipler'
import { musteriOlustur } from '@/lib/mali/musteriOlustur'
import { isKuyrugaEkle } from '@/lib/mali/musteri-dosyasi/isKuyruk'

/** İş kuyruğuna alınabilir otomasyon türleri + Türkçe etiketleri (isTipleri.ts ile aynı anahtarlar). */
const IS_TURU_SECENEKLERI = [
  { deger: 'fatura_cek', etiket: 'Fatura / e-belge çekimi' },
  { deger: 'z_raporu', etiket: 'Z raporu / kasa işleme' },
  { deger: 'banka_karsilastir', etiket: 'Banka ekstre eşleştirme' },
  { deger: 'eksik_tespit', etiket: 'Eksik / hatalı belge tespiti' },
  { deger: 'taslak_yaz', etiket: 'Taslak yevmiye / beyan taslağı' },
  { deger: 'mizan_muavin', etiket: 'Mizan / muavin raporu' },
] as const

const SIRKET_TURU_SECENEKLERI = [
  { deger: 'sahis', etiket: 'Şahıs' },
  { deger: 'limited', etiket: 'Limited (Ltd. Şti.)' },
  { deger: 'anonim', etiket: 'Anonim (A.Ş.)' },
  { deger: 'adi_ortaklik', etiket: 'Adi ortaklık' },
] as const

// ─────────────────────────────────────────────────────────────────────────────
// 1) Yeni mükellef kaydı (T1 — mükellef gerektirmez; mükellefi o yaratır)
// ─────────────────────────────────────────────────────────────────────────────
const musteriOlusturEylemi = maliEylemYap({
  anahtar: 'musteri_olustur',
  etiket: 'Yeni mükellef kaydı',
  aciklama:
    'Yeni bir mükellef (müşteri) dosyası açar ve faaliyet alanına göre beyan takvimini otomatik oluşturur. ' +
    'Müşavirin söylediği şirket adı, vergi no, yetkili ve faaliyet alanıyla doldur; söylenmeyeni UYDURMA (tahmin işaretle).',
  alanlar: [
    { anahtar: 'sirket_adi', etiket: 'Şirket / mükellef adı', tip: 'metin', zorunlu: true, aciklama: 'Legal name of the taxpayer/company as the müşavir stated it.' },
    { anahtar: 'vergi_no', etiket: 'Vergi / T.C. kimlik no', tip: 'metin', aciklama: 'Tax number (VKN, 10 digits) or TCKN (11 digits).' },
    { anahtar: 'sirket_turu', etiket: 'Mükellef türü', tip: 'secim', secenekler: SIRKET_TURU_SECENEKLERI, aciklama: 'Legal form; default sahis if not stated.' },
    { anahtar: 'faaliyet_alani', etiket: 'Faaliyet alanı', tip: 'metin', aciklama: 'Line of business (e.g. ticaret, insaat, yazilim) — drives the beyan takvimi.' },
    { anahtar: 'yetkili_kisi', etiket: 'Yetkili kişi', tip: 'metin' },
    { anahtar: 'telefon', etiket: 'Telefon', tip: 'metin' },
    { anahtar: 'email', etiket: 'E-posta', tip: 'metin' },
    { anahtar: 'calisan_sayisi', etiket: 'Çalışan sayısı', tip: 'sayi', enAz: 0, enCok: 100000 },
    { anahtar: 'notlar', etiket: 'Not', tip: 'uzunMetin' },
  ],
  zorunlu: ['sirket_adi'],
  kademe: 'T1',
  mukellefGerekli: false,
  async calistir(ctx, veri) {
    const sonuc = await musteriOlustur(ctx.supabase, ctx.musavirId, {
      sirket_adi: String(veri.sirket_adi || ''),
      vergi_no: (veri.vergi_no as string) ?? null,
      sirket_turu: (veri.sirket_turu as string) ?? null,
      faaliyet_alani: (veri.faaliyet_alani as string) ?? null,
      yetkili_kisi: (veri.yetkili_kisi as string) ?? null,
      telefon: (veri.telefon as string) ?? null,
      email: (veri.email as string) ?? null,
      calisan_sayisi: typeof veri.calisan_sayisi === 'number' ? veri.calisan_sayisi : null,
      notlar: (veri.notlar as string) ?? null,
    })
    const id = String((sonuc.musteri as { id?: string }).id || '')
    return {
      hedefTablo: 'mali_musteriler',
      hedefId: id,
      once: null,
      sonra: { sirket_adi: veri.sirket_adi, beyanSayisi: sonuc.beyanSayisi, vergilendirmeUsulu: sonuc.vergilendirmeUsulu },
      ilgiliSekme: { etiket: 'Müşteriler sekmesinde gör', yol: '/dashboard/mali/musteriler' },
    }
  },
  async geriAl(ctx, kayit) {
    // Yumuşak geri alma — pasifleştir (silme değil).
    if (kayit.hedefId) await ctx.supabase.from('mali_musteriler').update({ is_active: false }).eq('id', kayit.hedefId).eq('musavir_id', ctx.musavirId)
  },
})

// ─────────────────────────────────────────────────────────────────────────────
// 2) Mükellef bilgilerini güncelle (T2 — diff + onay)
// ─────────────────────────────────────────────────────────────────────────────
const MUSTERI_GUNCEL_ALANLAR = ['yetkili_kisi', 'telefon', 'email', 'faaliyet_alani', 'sirket_turu', 'notlar'] as const
const musteriGuncelleEylemi = maliEylemYap({
  anahtar: 'musteri_bilgi_guncelle',
  etiket: 'Mükellef bilgisini güncelle',
  aciklama:
    'Aktif mükellefin iletişim/künye bilgilerini günceller (yetkili, telefon, e-posta, faaliyet alanı, tür, not). ' +
    'Yalnız müşavirin değiştirmek istediği alanları doldur.',
  alanlar: [
    { anahtar: 'yetkili_kisi', etiket: 'Yetkili kişi', tip: 'metin' },
    { anahtar: 'telefon', etiket: 'Telefon', tip: 'metin' },
    { anahtar: 'email', etiket: 'E-posta', tip: 'metin' },
    { anahtar: 'faaliyet_alani', etiket: 'Faaliyet alanı', tip: 'metin' },
    { anahtar: 'sirket_turu', etiket: 'Mükellef türü', tip: 'secim', secenekler: SIRKET_TURU_SECENEKLERI },
    { anahtar: 'notlar', etiket: 'Not', tip: 'uzunMetin' },
  ],
  zorunlu: [],
  kademe: 'T2',
  mukellefGerekli: true,
  async calistir(ctx, veri) {
    const musteriId = ctx.mukellef!.id
    const { data: mevcut } = await ctx.supabase.from('mali_musteriler').select('*').eq('id', musteriId).eq('musavir_id', ctx.musavirId).maybeSingle()
    if (!mevcut) throw new Error('Mükellef bulunamadı.')
    const guncel: Record<string, unknown> = { updated_at: new Date().toISOString() }
    const once: Record<string, unknown> = {}
    for (const alan of MUSTERI_GUNCEL_ALANLAR) {
      const d = veri[alan]
      if (d === undefined || d === null || d === '') continue
      guncel[alan] = typeof d === 'string' ? d.trim() : d
      once[alan] = (mevcut as Record<string, unknown>)[alan] ?? null
    }
    if (Object.keys(guncel).length <= 1) throw new Error('Güncellenecek bir alan girilmedi.')
    const { data, error } = await ctx.supabase.from('mali_musteriler').update(guncel).eq('id', musteriId).eq('musavir_id', ctx.musavirId).select().single()
    if (error || !data) throw new Error(error?.message || 'Güncellenemedi.')
    return { hedefTablo: 'mali_musteriler', hedefId: musteriId, once, sonra: guncel, ilgiliSekme: { etiket: 'Mükellef dosyasında gör', yol: '/dashboard/mali/musteriler' } }
  },
  async geriAl(ctx, kayit) {
    if (kayit.once && kayit.hedefId) await ctx.supabase.from('mali_musteriler').update({ ...kayit.once, updated_at: new Date().toISOString() }).eq('id', kayit.hedefId).eq('musavir_id', ctx.musavirId)
  },
})

// ─────────────────────────────────────────────────────────────────────────────
// 3) Beyan / bildirim hatırlatması oluştur (T1) — GÖNDERİM değil, yalnız takvime hatırlatma
// ─────────────────────────────────────────────────────────────────────────────
const hatirlatmaEylemi = maliEylemYap({
  anahtar: 'beyan_hatirlatmasi_olustur',
  etiket: 'Beyan hatırlatması ekle',
  aciklama:
    'Aktif mükellef için beyan takvimine bir hatırlatma (son gün) ekler. Bu GÖNDERİM değildir — ' +
    'beyanı müşavir gönderir; bu yalnız son günü takvime yazar. Tarihi yyyy-mm-dd ver.',
  alanlar: [
    { anahtar: 'beyan_turu', etiket: 'Beyan / bildirim türü', tip: 'metin', zorunlu: true, aciklama: 'e.g. KDV Beyannamesi, Muhtasar ve Prim Hizmet Beyannamesi, Geçici Vergi.' },
    { anahtar: 'son_gun', etiket: 'Son gün', tip: 'tarih', zorunlu: true, aciklama: 'Deadline, yyyy-mm-dd.' },
    { anahtar: 'aciklama', etiket: 'Açıklama', tip: 'metin' },
  ],
  zorunlu: ['beyan_turu', 'son_gun'],
  kademe: 'T1',
  mukellefGerekli: true,
  makullukKontrol(ctx, veri) {
    const g = String(veri.son_gun || '')
    if (g && g < ctx.bugun) return `Son gün (${g}) bugünden önce — kontrol edin.`
    return null
  },
  async mukerrerKontrol(ctx, veri) {
    const { data } = await ctx.supabase
      .from('mali_beyan_takvimi')
      .select('id')
      .eq('musavir_id', ctx.musavirId)
      .eq('musteri_id', ctx.mukellef!.id)
      .eq('beyan_turu', String(veri.beyan_turu || ''))
      .eq('son_gun', String(veri.son_gun || ''))
      .maybeSingle()
    return data ? 'Bu beyan ve son gün için zaten bir hatırlatma var.' : null
  },
  async calistir(ctx, veri) {
    const { data, error } = await ctx.supabase
      .from('mali_beyan_takvimi')
      .insert({
        musavir_id: ctx.musavirId,
        musteri_id: ctx.mukellef!.id,
        beyan_turu: String(veri.beyan_turu || ''),
        son_gun: String(veri.son_gun || ''),
        tamamlandi: false,
        aciklama: (veri.aciklama as string) || null,
        kanun_dayanagi: null,
      })
      .select('id')
      .single()
    if (error || !data) throw new Error(error?.message || 'Hatırlatma eklenemedi.')
    return { hedefTablo: 'mali_beyan_takvimi', hedefId: String(data.id), once: null, sonra: { ...veri }, ilgiliSekme: { etiket: 'Hatırlatma sekmesinde gör', yol: '/dashboard/mali/hatirlatma' } }
  },
  async geriAl(ctx, kayit) {
    if (kayit.hedefId) await ctx.supabase.from('mali_beyan_takvimi').delete().eq('id', kayit.hedefId).eq('musavir_id', ctx.musavirId)
  },
})

// ─────────────────────────────────────────────────────────────────────────────
// 4) Otomasyon işini kuyruğa al (T1) — Z raporu, banka eşleşme, belge çekimi, taslak...
//    Yazımı özel worker yürütür; sonuç müşavirin onay kuyruğuna düşer (zaten var olan model).
// ─────────────────────────────────────────────────────────────────────────────
const isKuyruguEylemi = maliEylemYap({
  anahtar: 'is_kuyruguna_al',
  etiket: 'Otomasyon işini başlat',
  aciklama:
    'Aktif mükellef için bir otomasyon işini kuyruğa alır: fatura/e-belge çekimi, Z raporu işleme, ' +
    'banka ekstre eşleştirme, eksik belge tespiti, taslak yevmiye/beyan, mizan/muavin. Yalnız müşterinin ' +
    'muhasebe sistemi tanımlı ve otomasyon izni verilmişse çalışır; aksi halde sistem müşaviri yönlendirir.',
  alanlar: [
    { anahtar: 'is_turu', etiket: 'İş türü', tip: 'secim', zorunlu: true, secenekler: IS_TURU_SECENEKLERI, aciklama: 'Which automation job to enqueue.' },
  ],
  zorunlu: ['is_turu'],
  kademe: 'T1',
  mukellefGerekli: true,
  async calistir(ctx, veri) {
    const r = await isKuyrugaEkle(ctx.supabase, ctx.musavirId, { musteriId: ctx.mukellef!.id, tur: String(veri.is_turu || ''), tetik: 'manual', params: {} })
    if (!r.ok) throw new Error(r.hata)
    return { hedefTablo: 'mali_worker_isleri', hedefId: String(r.is?.id || ''), once: null, sonra: { is_turu: veri.is_turu, mesaj: r.mesaj }, ilgiliSekme: { etiket: 'İnceleme sekmesinde gör', yol: '/dashboard/mali/review' } }
  },
  async geriAl(ctx, kayit) {
    if (kayit.hedefId) await ctx.supabase.from('mali_worker_isleri').update({ durum: 'iptal' }).eq('id', kayit.hedefId).eq('musavir_id', ctx.musavirId).eq('durum', 'kuyrukta')
  },
})

export const MALI_EYLEMLER: MaliEylemTanimi[] = [
  musteriOlusturEylemi as MaliEylemTanimi,
  musteriGuncelleEylemi as MaliEylemTanimi,
  hatirlatmaEylemi as MaliEylemTanimi,
  isKuyruguEylemi as MaliEylemTanimi,
]
