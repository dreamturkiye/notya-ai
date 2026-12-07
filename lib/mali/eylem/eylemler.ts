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
// MALI-GOREV-01 — Derya Faz-1 komutları görev katmanına yazar. yaz.ts next/server içermez (saf eylem
// zinciri korunur); görev oluşturma tek düşük-seviye yoldan (gorevSatiriEkle) geçer, çift yazım yok.
import { gorevSatiriEkle, sekreterGorevleriOlustur } from '@/lib/mali/gorev/yaz'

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

// ─────────────────────────────────────────────────────────────────────────────
// 5) Derya Faz-1 komutları (MALI-GOREV-01) — her biri bir görev/taslak üretir; HİÇBİRİ müşavir onayı
//    olmadan yazmaz (aynı onay-kartı modeli). Derin arka-plan "pull" (worker) Faz 2'dir; burada yok.
//    Mükellef gerektirmezler (ofis geneli); sesli yüzey kilitli olduğundan yalnız yazılı Derya sunar.
// ─────────────────────────────────────────────────────────────────────────────

// 5a) "Bu haftanın KDV/beyanlarını hazırla" → son günü yaklaşan her tamamlanmamış beyan için bir "hazırla" görevi.
const haftalikBeyanEylemi = maliEylemYap({
  anahtar: 'haftalik_beyan_hazirla',
  etiket: 'Bu haftanın beyanlarını hazırla',
  aciklama:
    'Verilen gün penceresinde (varsayılan 7 gün) son günü gelen, tamamlanmamış beyan/bildirimler için ' +
    'birer "hazırla" görevi oluşturur. GÖNDERİM DEĞİLDİR — yalnız hazırlanacakları görev listesine çıkarır; ' +
    'beyanı müşavir gönderir.',
  alanlar: [
    { anahtar: 'gun', etiket: 'Gün penceresi', tip: 'sayi', enAz: 1, enCok: 60, aciklama: 'How many days ahead to scan (default 7).' },
  ],
  zorunlu: [],
  kademe: 'T1',
  mukellefGerekli: false,
  async calistir(ctx, veri) {
    const gun = typeof veri.gun === 'number' && veri.gun > 0 ? Math.min(60, veri.gun) : 7
    const ileri = new Date(Date.now() + gun * 86_400_000).toISOString().slice(0, 10)
    const { data: beyanlar } = await ctx.supabase.from('mali_beyan_takvimi')
      .select('id, musteri_id, beyan_turu, son_gun').eq('musavir_id', ctx.musavirId).eq('tamamlandi', false)
      .lte('son_gun', ileri).order('son_gun', { ascending: true }).limit(200)
    const ids = [...new Set((beyanlar || []).map((b) => String(b.musteri_id)))]
    const adOf = new Map<string, string>()
    if (ids.length) {
      const { data: ms } = await ctx.supabase.from('mali_musteriler').select('id, sirket_adi, yetkili_kisi').eq('musavir_id', ctx.musavirId).in('id', ids)
      for (const m of ms || []) adOf.set(String(m.id), String(m.sirket_adi || m.yetkili_kisi || ''))
    }
    const olusturulanIdler: string[] = []
    for (const b of beyanlar || []) {
      const ad = adOf.get(String(b.musteri_id)) || 'Mükellef'
      const r = await gorevSatiriEkle(ctx.supabase, ctx.musavirId, {
        musteri_id: String(b.musteri_id), tur: 'genel', kaynak: 'derya',
        baslik: `${ad} — ${b.beyan_turu} hazırla`,
        aciklama: `Son gün ${String(b.son_gun).slice(0, 10)}. Beyan taslağını hazırlayıp onaya sunun.`,
        son_tarih: String(b.son_gun).slice(0, 10), otomatik_anahtar: `derya_beyan:${b.id}`,
      })
      if (r.ok && r.gorev) olusturulanIdler.push(String(r.gorev.id))
    }
    return {
      hedefTablo: 'mali_gorevler', hedefId: olusturulanIdler[0] || '', once: null,
      sonra: { olusturulan: olusturulanIdler.length, pencere_gun: gun, gorevIdleri: olusturulanIdler },
      ilgiliSekme: { etiket: 'Görevler sekmesinde gör', yol: '/dashboard/mali/gorevler' },
    }
  },
  async geriAl(ctx, kayit) {
    const idler = Array.isArray((kayit.sonra as { gorevIdleri?: unknown })?.gorevIdleri) ? (kayit.sonra as { gorevIdleri: string[] }).gorevIdleri : []
    for (const id of idler) await ctx.supabase.from('mali_gorevler').update({ durum: 'iptal', updated_at: new Date().toISOString() }).eq('id', id).eq('musavir_id', ctx.musavirId)
  },
})

// 5b) "Eksik belgeleri topla ve portal linki gönder" → eksik belgesi olan her mükellefe sekreter görevi.
const eksikBelgeToplaEylemi = maliEylemYap({
  anahtar: 'eksik_belge_topla',
  etiket: 'Eksik belgeleri topla (portal linki)',
  aciklama:
    'Bu dönem eksik belgesi olan her mükellef için sekretere bir "belge topla" görevi oluşturur; görevde ' +
    'mükellefe gönderilecek Derya taslak mesajı hazır olur ve sekreter portal linkini gönderir. ' +
    'GÖNDERİM DEĞİLDİR — mesajı sekreter tek dokunuşla iletir.',
  alanlar: [],
  zorunlu: [],
  kademe: 'T1',
  mukellefGerekli: false,
  async calistir(ctx) {
    const r = await sekreterGorevleriOlustur(ctx.supabase, ctx.musavirId, { kapsam: 'eksik' })
    if (r.aday === 0) throw new Error('Şu an eksik belgesi olan mükellef yok.')
    return {
      hedefTablo: 'mali_gorevler', hedefId: '', once: null,
      sonra: { olusturulan: r.olusturulan, aday: r.aday, mesaj: r.olusturulan === 0 ? 'İlgili görevler zaten açık.' : `${r.olusturulan} sekreter görevi oluşturuldu.` },
      ilgiliSekme: { etiket: 'Görevler sekmesinde gör', yol: '/dashboard/mali/gorevler' },
    }
  },
})

// 5c) "Onay bekleyenleri özetle" → onay kuyruğundaki taslakları özetleyen bir "gözden geçir" görevi.
const onayOzetEylemi = maliEylemYap({
  anahtar: 'onay_bekleyenleri_ozetle',
  etiket: 'Onay bekleyenleri özetle',
  aciklama:
    'Onay kuyruğundaki bekleyen taslakları özetleyip müşavire bir "gözden geçir" görevi oluşturur. ' +
    'Kayıt değiştirmez, hiçbir şey onaylamaz; yalnız özet görevi açar.',
  alanlar: [],
  zorunlu: [],
  kademe: 'T1',
  mukellefGerekli: false,
  async calistir(ctx) {
    const { data: onaylar } = await ctx.supabase.from('mali_onay_kuyrugu')
      .select('id, tur, ozet').eq('musavir_id', ctx.musavirId).eq('durum', 'bekliyor').order('created_at', { ascending: true }).limit(50)
    const n = (onaylar || []).length
    if (n === 0) throw new Error('Şu an onay bekleyen işlem yok.')
    const ozetSatir = (onaylar || []).slice(0, 10).map((o) => `• ${o.ozet || o.tur}`).join('\n')
    const r = await gorevSatiriEkle(ctx.supabase, ctx.musavirId, {
      tur: 'genel', kaynak: 'derya', baslik: `Onay bekleyen ${n} işlem — gözden geçir`,
      aciklama: `Onay kuyruğunda bekleyen ${n} işlem:\n${ozetSatir}${n > 10 ? `\n… ve ${n - 10} tane daha` : ''}`,
      otomatik_anahtar: `derya_onay_ozet:${ctx.bugun}`,
    })
    return {
      hedefTablo: 'mali_gorevler', hedefId: String(r.gorev?.id || ''), once: null, sonra: { bekleyen: n },
      ilgiliSekme: { etiket: 'İnceleme sekmesinde gör', yol: '/dashboard/mali/review' },
    }
  },
  async geriAl(ctx, kayit) {
    if (kayit.hedefId) await ctx.supabase.from('mali_gorevler').update({ durum: 'iptal', updated_at: new Date().toISOString() }).eq('id', kayit.hedefId).eq('musavir_id', ctx.musavirId)
  },
})

export const MALI_EYLEMLER: MaliEylemTanimi[] = [
  musteriOlusturEylemi as MaliEylemTanimi,
  musteriGuncelleEylemi as MaliEylemTanimi,
  hatirlatmaEylemi as MaliEylemTanimi,
  isKuyruguEylemi as MaliEylemTanimi,
  haftalikBeyanEylemi as MaliEylemTanimi,
  eksikBelgeToplaEylemi as MaliEylemTanimi,
  onayOzetEylemi as MaliEylemTanimi,
]
