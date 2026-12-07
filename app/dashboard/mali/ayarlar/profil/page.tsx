'use client'
export const dynamic = 'force-dynamic'
/** MALI-AYARLAR-01 — müşavir profili. */
import { MaliAyarForm } from '@/components/mali/MaliAyarForm'

export default function MaliProfilAyar() {
  return (
    <MaliAyarForm
      bolum="profil"
      baslik="Müşavir profili"
      aciklama="Mükellef belgelerinde ve iletişimde görünecek büro ve ruhsat bilgileriniz."
      alanlar={[
        { anahtar: 'unvan', etiket: 'Ünvan / ad soyad', tip: 'metin' },
        { anahtar: 'lisans_tipi', etiket: 'Lisans tipi', tip: 'secim', secenekler: [{ deger: 'smmm', etiket: 'SMMM — Serbest Muhasebeci Mali Müşavir' }, { deger: 'ymm', etiket: 'YMM — Yeminli Mali Müşavir' }] },
        { anahtar: 'buro_adi', etiket: 'Büro adı', tip: 'metin' },
        { anahtar: 'oda', etiket: 'Bağlı olduğunuz oda', tip: 'metin', aciklama: 'ör. İstanbul SMMM Odası' },
        { anahtar: 'ruhsat_no', etiket: 'Ruhsat / sicil no', tip: 'metin' },
        { anahtar: 'telefon', etiket: 'Telefon', tip: 'metin' },
        { anahtar: 'eposta', etiket: 'E-posta', tip: 'metin' },
        { anahtar: 'adres', etiket: 'Büro adresi', tip: 'uzunMetin' },
      ]}
    />
  )
}
