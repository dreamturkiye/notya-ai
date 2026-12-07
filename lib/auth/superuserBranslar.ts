/**
 * NOTYA-SUPERUSER-BRANS-01 (Kaan talebi, 2026-09-17) — kendi hesabının aktif branşını
 * anında değiştirebilen İKİ kişi.
 *
 * Neden var: Kaan ve Dr. Gökhan Mamur (3000+ doğumluk Kadın Hastalıkları ve Doğum uzmanı, aynı zamanda
 * Notya'nın Pediatri bölümünü aktif kullanıyor) tek hesap üzerinde Kadın Hastalıkları ve Doğum ↔ Pediatri
 * arasında gidip gelmek zorunda: bir bölümü canlıda kontrol edip diğerine dönmek.
 * Bugüne kadar bunun tek yolu onboarding'i baştan çalıştırmak ya da veritabanını elle
 * düzenlemekti. Bu liste o iki kişiyi — ve YALNIZ o ikisini — o işten kurtarır.
 *
 * Bu ÖZELLİKLE iki kişiye özel bir kapıdır; çok-branşlı genel bir ürün özelliği DEĞİLDİR.
 * Onboarding'e eklenmez, hiçbir kullanıcıya duyurulmaz, listenin içeriği istemciye
 * sızdırılmaz (sunucu yalnızca "yetkili mi" sorusuna evet/hayır döner).
 *
 * Kimlikler 2026-09-17'de production `users` + `auth.users` tablosundan DOĞRULANDI
 * (tahmin edilmedi, e-posta eşleşmesiyle de yetinilmedi — kayıtlı UUID'ler):
 *   c4989e29-…  kaanari@mac.com          — Kaan Arioglu (o gün specialty=pediatri)
 *   94c4db57-…  dr.gokhanmamur@gmail.com — Dr. Gökhan Mamur (o gün specialty=pediatri)
 *
 * GÜNCELLEME (2026-09-17, Kaan onayı): Dr. Gökhan günlük olarak dr.gokhan@notya.ai
 * hesabıyla çalışıyor (son giriş bugün) — bu hesap da listeye eklendi. gmail hesabı
 * (dr.gokhanmamur@gmail.com, son giriş 2026-07-27) da listede kalıyor, ikisi de aynı
 * kişi.
 */
import { KAYIT_BRANS_GRUPLARI, kayitBransiMi } from '@/lib/onboarding/kayitBransi'

/** Doğrulanmış kullanıcı kimlikleri. E-posta metni değil — kimlik. */
export const SUPERUSER_BRANS_IDS: readonly string[] = [
  'c4989e29-a219-45b6-bf17-18e260e3c7f9', // kaanari@mac.com — Kaan Arioglu
  '94c4db57-8b89-4880-80be-143f88f4bcc1', // dr.gokhanmamur@gmail.com — Dr. Gökhan Mamur
  '9030fe09-0a5f-484b-9cc9-3e1e1b0b5178', // dr.gokhan@notya.ai — Dr. Gökhan Mamur (günlük hesabı, Kaan onayladı 2026-09-17)
]

/**
 * Tek karar noktası. Sunucu tarafındaki API rotası bunu ÇAĞIRMAK ZORUNDA; arayüzdeki
 * gizleme yalnız kozmetiktir.
 */
export function bransDegistirebilir(userId: string | null | undefined): boolean {
  if (!userId || typeof userId !== 'string') return false
  return SUPERUSER_BRANS_IDS.includes(userId.trim())
}

/**
 * BETA-BRANS-SECIM-01 (Kaan, 2026-12-07) — beta boyunca TEK bayrak: her kayıtlı test hekimi,
 * Kaan ile Dr. Gökhan'daki 40 branş seçiciye ve branş değiştirmeye (tıp ↔ Özel Branş) kavuşur.
 * Beta bitince tek yerden kapanır: Vercel/`.env.local` → `NEXT_PUBLIC_BETA_BRANS_SECIM` kaldır (ya da 0 yap).
 * Karar sunucuda verilir (superuser-brans rotası + klinikErisim); bu yalnız o kararın okuduğu bayrak.
 */
export function betaBransSecimiAcikMi(): boolean {
  const v = (process.env.NEXT_PUBLIC_BETA_BRANS_SECIM || '').trim().toLowerCase()
  return v === '1' || v === 'true' || v === 'on' || v === 'acik' || v === 'açık'
}

/**
 * Branş seçiciyi görebilir / branşını değiştirebilir mi? Üç doğrulanmış superuser HER ZAMAN;
 * beta bayrağı açıkken ek olarak kimliği doğrulanmış HERHANGİ bir hekim (çağıran rota zaten oturum
 * doğrular, buraya yalnız o oturumun user.id'si gelir). profession_type DEĞİŞMEZ — her şey slug sürer.
 */
export function bransSecebilir(userId: string | null | undefined): boolean {
  if (bransDegistirebilir(userId)) return true
  return betaBransSecimiAcikMi() && typeof userId === 'string' && userId.trim().length > 0
}

/**
 * Geçerli branş anahtarı mı? Kaynak, hekimin hesabı açarken seçtiği TEK kanonik kayıt:
 * `KAYIT_BRANS_ANAHTARLARI` (lib/onboarding/kayitBransi.ts) — 30 tıp branşı + 10 Özel Branş = 40,
 * `lib/doktor/specialties.ts` ve `lib/specialties/klinikDikey.ts` ile birebir aynı (kayitBransi.test.ts
 * her koşuda ispatlıyor). Burada ikinci bir liste TUTULMUYOR; superuser seçici de aynı 40'tan beslenir,
 * böylece Dr. Gökhan bir Özel Branşa (ör. sac-ekimi) tek hesapta anında geçebilir — yeniden onboarding yok.
 */
export function gecerliBransMi(anahtar: unknown): anahtar is string {
  return kayitBransiMi(anahtar)
}

/** Üst menüdeki seçicinin iki grubu: "Tıp Branşları" ve altında "Özel Branşlar" — aynı kanonik kayıttan. */
export type SuperuserBransGrubu = { baslik: string; secenekler: Array<{ anahtar: string; etiket: string }> }

/** Türkçe sıralama (ç/ğ/ı/i/ö/ş/ü doğru yerde) — seçicideki her grup etikete göre alfabetik. */
const TR_SIRALAMA = new Intl.Collator('tr', { usage: 'sort' })

/**
 * Açılır listenin kaynağı — aynı 40 branş, iki grup halinde, Türkçe etiketiyle. Grup sırası sabit
 * ("Tıp Branşları" önce, "Özel Branşlar" altında); HER grup içindeki seçenekler Türkçe alfabetik
 * sıralanır — sabitlenmiş/pediatri-önce öğe YOK (Kaan, 2026-12-07).
 */
export function bransSecenekleri(): SuperuserBransGrubu[] {
  return KAYIT_BRANS_GRUPLARI.map((g) => ({
    baslik: g.baslik,
    secenekler: g.secenekler
      .map((s) => ({ anahtar: s.anahtar, etiket: s.ad }))
      .sort((a, b) => TR_SIRALAMA.compare(a.etiket, b.etiket)),
  }))
}
