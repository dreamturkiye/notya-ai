'use client'
export const dynamic = 'force-dynamic'

/**
 * MALI-ORKA-BAGLANTI — Birleşik Orka bağlantı sayfası.
 * Mali müşavir Orka'ı nasıl kullanıyorsa ona göre kurulum yapar:
 * - Yerel Orka (SQL Server) → Local Agent
 * - Resmi Orka API → baseUrl + ApiKey + ProtectString
 */
import { useState, useEffect } from 'react'
import { MaliAyarForm, type AyarAlan } from '@/components/mali/MaliAyarForm'

const TIP_SECENEK = [
  { deger: 'local', etiket: 'Yerel Orka (SQL Server + Agent)' },
  { deger: 'api', etiket: 'Resmi Orka API' },
]

export default function OrkaBaglantiPage() {
  const [baglantiTipi, setBaglantiTipi] = useState<'local' | 'api' | ''>('')

  // Mevcut kayıtlı tipi yükle (opsiyonel, form kendi yükler)
  useEffect(() => {
    // Form içinden yüklenecek, burada sadece UI state
  }, [])

  const localAlanlar: AyarAlan[] = [
    {
      anahtar: 'baglantiTipi',
      etiket: 'Bağlantı tipi',
      tip: 'secim',
      secenekler: TIP_SECENEK,
      aciklama: 'Orka'ı ofisinizde SQL Server üzerinde mi çalıştırıyorsunuz, yoksa resmi API'’si olan bir kurulumunuz mu var?',
    },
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
      aciklama: 'Orka’nın kullandığı veritabanı (firma bazlı olabilir)',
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
      aciklama: 'Notya tarafında şifreli saklanır. Agent sadece ofiste çalışır.',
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
      aciklama: 'Kaydettiğinizde yeni token üretilir. Agent bu token ile Notya’ya bağlanır.',
    },
  ]

  const apiAlanlar: AyarAlan[] = [
    {
      anahtar: 'baglantiTipi',
      etiket: 'Bağlantı tipi',
      tip: 'secim',
      secenekler: TIP_SECENEK,
      aciklama: 'Resmi Orka API lisansınız varsa bu yolu kullanın.',
    },
    {
      anahtar: 'baseUrl',
      etiket: 'Orka API adresi (Base URL)',
      tip: 'metin',
      aciklama: 'Örn: http://orka-sunucu.ofis.local:8080 veya Orka’nın verdiği API adresi',
    },
    {
      anahtar: 'apiKey',
      etiket: 'ApiKey',
      tip: 'metin',
    },
    {
      anahtar: 'protectString',
      etiket: 'ProtectString (şifreli bağlantı)',
      tip: 'metin',
      aciklama: 'Orka’nın GetProtectString çıktısı. Notya tarafında şifreli saklanır.',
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
  ]

  const alanlar = baglantiTipi === 'api' ? apiAlanlar : localAlanlar

  return (
    <div>
      <MaliAyarForm
        bolum="localOrka"
        baslik="Orka Bağlantısı"
        aciklama="Orka’yı nasıl kullanıyorsanız ona göre kurulum yapın. Yerel SQL kurulumları için Agent, resmi API’si olanlar için doğrudan bağlantı."
        alanlar={alanlar}
      />

      {baglantiTipi !== 'api' && (
        <div style={{ marginTop: 28, maxWidth: 560, fontSize: 14, lineHeight: 1.6 }}>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Yerel Orka Agent nasıl çalışır?</h2>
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
      )}

      {baglantiTipi === 'api' && (
        <div style={{ marginTop: 28, maxWidth: 560, fontSize: 14, lineHeight: 1.6, padding: 14, background: '#f7f5f2', borderRadius: 12 }}>
          <strong>Resmi Orka API</strong><br />
          Base URL, ApiKey ve ProtectString bilgilerinizi Orka destek ekibinden veya lisansınızdan alabilirsiniz.
          Bağlantı kaydedildikten sonra Notya doğrudan API üzerinden hesap planı ve fiş senkronu yapabilir.
        </div>
      )}
    </div>
  )
}
