'use client'
export const dynamic = 'force-dynamic'
/** MALI-AYARLAR-01 — veri & KVKK. */
import { MaliAyarForm } from '@/components/mali/MaliAyarForm'

export default function MaliVeriKvkkAyar() {
  return (
    <MaliAyarForm
      bolum="kvkk"
      baslik="Veri & KVKK"
      aciklama="Mükellef verisinin korunması. Her mükellefin verisi kendi içinde izole tutulur; bir mükellefin verisi başka mükellefe taşınmaz."
      alanlar={[
        { anahtar: 'aydinlatma_onay', etiket: 'KVKK aydınlatma metnini okudum', tip: 'mantik', aciklama: 'Mükellef verilerinin işlenmesine ilişkin aydınlatma yükümlülüğünü kabul ediyorum.' },
        { anahtar: 'veri_saklama_ay', etiket: 'Belge saklama süresi', tip: 'sayi', birim: 'ay', aciklama: 'VUK gereği asgari 5 yıl (60 ay). Yasal alt sınırın altına inilemez.' },
      ]}
    />
  )
}
