'use client'
export const dynamic = 'force-dynamic'
/** MALI-AYARLAR-01 — bildirim ve hatırlatma tercihleri. */
import { MaliAyarForm } from '@/components/mali/MaliAyarForm'

export default function MaliBildirimAyar() {
  return (
    <MaliAyarForm
      bolum="bildirim"
      baslik="Bildirim ve hatırlatma"
      aciklama="Beyan son günleri ve iş uyarıları size nasıl ve ne zaman ulaşsın."
      alanlar={[
        { anahtar: 'beyan_hatirlatma_gun', etiket: 'Beyan son günü hatırlatması', tip: 'sayi', birim: 'gün önce', aciklama: 'Son günden kaç gün önce hatırlatılsın.' },
        { anahtar: 'kanal', etiket: 'Bildirim kanalı', tip: 'secim', secenekler: [{ deger: 'app', etiket: 'Uygulama içi' }, { deger: 'email', etiket: 'E-posta' }, { deger: 'whatsapp', etiket: 'WhatsApp' }] },
        { anahtar: 'gunluk_ozet', etiket: 'Günlük özet', tip: 'mantik', aciklama: 'Her sabah günün beyanları ve bekleyen işlerin özeti.' },
      ]}
    />
  )
}
