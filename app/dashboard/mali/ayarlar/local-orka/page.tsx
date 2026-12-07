'use client'
export const dynamic = 'force-dynamic'

/**
 * MALI-LOCAL-ORKA-AGENT — Local Orka SQL agent kurulumu.
 * Beta kullanıcılar yerel Orka (SQL Server) ile çift yönlü senkron bekliyor.
 * Bu sayfa bağlantı bilgilerini alır, agent token üretir ve indirme talimatı verir.
 */
import { useState } from 'react'
import { MaliAyarForm, type AyarAlan } from '@/components/mali/MaliAyarForm'

const ALANLAR: AyarAlan[] = [
  {
    anahtar: 'sqlHost',
    etiket: 'SQL Server adresi',
    tip: 'metin',
    aciklama: 'Örn: localhost\\ORKA veya 192.168.1.50 veya orka-sunucu.ofis.local',
  },
  {
    anahtar: 'sqlDatabase',
    etiket: 'Veritabanı adı',
    tip: 'metin',
    aciklama: 'Orka’nın kullandığı veritabanı (çoğu kurulumda firma bazlıdır, ofisten öğrenin)',
  },
  {
    anahtar: 'sqlUser',
    etiket: 'SQL kullanıcı adı',
    tip: 'metin',
  },
  {
    anahtar: 'sqlPassword',
    etiket: 'SQL şifresi',
    tip: 'metin',
    aciklama: 'Şifre Notya tarafında şifreli saklanır. Agent sadece ofiste çalışır.',
  },
  {
    anahtar: 'syncHesapPlani',
    etiket: 'Hesap planını senkronize et',
    tip: 'mantik',
  },
  {
    anahtar: 'syncFisler',
    etiket: 'Yevmiye fişlerini senkronize et',
    tip: 'mantik',
  },
  {
    anahtar: 'agentToken',
    etiket: 'Agent Token (otomatik üretilir)',
    tip: 'metin',
    aciklama: 'Agent bu token ile Notya’ya bağlanır. Kaydettiğinizde yeni token üretilir.',
  },
]

export default function LocalOrkaAyarPage() {
  const [tokenUretildi, setTokenUretildi] = useState(false)

  return (
    <div>
      <MaliAyarForm
        bolum="localOrka"
        baslik="Local Orka Agent"
        aciklama="Yerel Orka SQL Server kurulumunuz ile Notya arasında çift yönlü veri aktarımı için ofiste çalışan küçük bir agent kurulumu."
        alanlar={ALANLAR}
      />

      <div style={{ marginTop: 28, maxWidth: 560, fontSize: 14, lineHeight: 1.6 }}>
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>Nasıl çalışır?</h2>
        <ol style={{ paddingLeft: 20 }}>
          <li>Yukarıdaki formu doldurup Kaydet’e basın. Agent token otomatik üretilir.</li>
          <li>Aşağıdaki agent dosyasını ofis bilgisayarına indirin.</li>
          <li>Ofiste Node.js kurulu olmalı. Terminalde <code>node agent.js</code> çalıştırın.</li>
          <li>Agent, SQL Server’a bağlanıp Notya ile hesap planı ve fiş senkronu yapar.</li>
        </ol>

        <div style={{ marginTop: 16, padding: 14, background: '#f7f5f2', borderRadius: 12 }}>
          <strong>Hızlı beta yolu (Excel):</strong><br />
          Orka’nın kendi Excel Transfer özelliği ile muhasebe fişlerini ve hesap planını dışa aktarıp Notya’ya yükleyebilirsiniz. Agent hazır olana kadar bu yöntem en güvenlisi.
        </div>

        <div style={{ marginTop: 16 }}>
          <a
            href="/tools/local-orka-agent/agent.js"
            download="notya-local-orka-agent.js"
            style={{ display: 'inline-block', padding: '10px 18px', background: '#2e251d', color: '#fff', borderRadius: 10, textDecoration: 'none', fontWeight: 600 }}
          >
            Local Orka Agent’i İndir
          </a>
          <span style={{ marginLeft: 12, fontSize: 13, color: '#6d6055' }}>
            (Node.js + mssql paketi gerekir)
          </span>
        </div>
      </div>
    </div>
  )
}
