'use client'
export const dynamic = 'force-dynamic'
/** MALI-AYARLAR-01 — Derya / asistan ayarları. */
import { MaliAyarForm } from '@/components/mali/MaliAyarForm'

export default function MaliAsistanAyar() {
  return (
    <MaliAyarForm
      bolum="asistan"
      baslik="Derya / asistan ayarları"
      aciklama="Uzman Derya’nın davranışı. (Not: sesli görüşme motoru ayrı ve kilitlidir; buradaki ses tercihi yalnız görünürlük içindir.)"
      alanlar={[
        { anahtar: 'ses_acik', etiket: 'Sesli görüşme', tip: 'mantik', aciklama: 'Derya ile sesli konuşabilme.' },
        { anahtar: 'tek_beyin', etiket: 'Tek beyin modu', tip: 'mantik', aciklama: 'Yazılı ve sesli Derya aynı hafızayı paylaşır.' },
        { anahtar: 'proaktif_fisilti', etiket: 'Proaktif fısıltı', tip: 'mantik', aciklama: 'Yaklaşan beyan, eksik belge ve onay bekleyen işleri Derya kendiliğinden hatırlatsın.' },
      ]}
    />
  )
}
