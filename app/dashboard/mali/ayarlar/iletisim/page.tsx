'use client'
export const dynamic = 'force-dynamic'
/** MALI-AYARLAR-PARITE-01 — İletişim (doktor Ayarlar › İletişim'in mali karşılığı). */
import { MaliAyarBilgi } from '@/components/mali/MaliAyarBilgi'

export default function MaliIletisimAyar() {
  return (
    <MaliAyarBilgi
      baslik="İletişim"
      aciklama="Mükelleflerinize WhatsApp ve e-posta ile ulaşın — her mesaj ilgili mükellefin kendi dosyasından, size ait kanallarla gönderilir."
      paragraflar={[
        'Mükellefe mesaj, beyan hatırlatması veya belge talebi göndermek, o mükellefin Müşteri Dosyası içinden yapılır; böylece her yazışma doğru mükellefle eşleşir ve kayıt altına alınır. Bir mükellefin iletişimi asla başka mükellefe taşınmaz.',
        'Büro geneli WhatsApp/e-posta hesabı bağlama ve otomatik gönderim tercihleri, bağlantı tamamlandığında buradan merkezî olarak yönetilecektir.',
      ]}
      baglantilar={[
        { etiket: 'Müşteriler', aciklama: 'Bir mükellef seçin ve dosyasından WhatsApp/e-posta ile yazın', rota: '/dashboard/mali/musteriler', ikon: '💬' },
        { etiket: 'Hatırlatma', aciklama: 'Beyan son günü ve iş hatırlatmaları', rota: '/dashboard/mali/hatirlatma', ikon: '🔔' },
      ]}
    />
  )
}
