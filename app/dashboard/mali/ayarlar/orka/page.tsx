'use client'
export const dynamic = 'force-dynamic'

/**
 * MALI-ORKA-BAGLANTI — Birleşik Orka bağlantı sayfası.
 * Mali müşavir Orka'ı nasıl kullanıyorsa ona göre kurulum yapar.
 * Yerel Agent: arka planda, çift yönlü, minimum insan müdahalesi.
 * Resmi API: doğrudan HTTP çağrıları.
 */
import { useState } from 'react'
import { MaliAyarForm, type AyarAlan } from '@/components/mali/MaliAyarForm'

export default function OrkaBaglantiPage() {
  const [baglantiTipi, setBaglantiTipi] = useState<'local' | 'api'>('local')

  const localAlanlar: AyarAlan[] = [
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
      aciklama: 'Orka’nın kullandığı veritabanı (firma bazlı olabilir, örn. ORKA_0001_2026)',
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
      anahtar: 'syncCari',
      etiket: 'Cari hesapları senkronize et',
      tip: 'mantik',
    },
    {
      anahtar: 'syncFatura',
      etiket: 'Faturaları senkronize et',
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
    {
      anahtar: 'syncCari',
      etiket: 'Cari hesapları senkronize et',
      tip: 'mantik',
    },
  ]

  const alanlar = baglantiTipi === 'api' ? apiAlanlar : localAlanlar

  return (
    <div>
      <div style={{ marginBottom: 20, maxWidth: 560 }}>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
          Orka’yı nasıl kullanıyorsunuz?
        </label>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            onClick={() => setBaglantiTipi('local')}
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: 12,
              border: baglantiTipi === 'local' ? '2px solid #2e251d' : '1px solid #e5e0d8',
              background: baglantiTipi === 'local' ? '#2e251d' : '#fff',
              color: baglantiTipi === 'local' ? '#fff' : '#2e251d',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Yerel Orka (Agent)
          </button>
          <button
            type="button"
            onClick={() => setBaglantiTipi('api')}
            style={{
              flex: 1,
              padding: '12px 16px',
              borderRadius: 12,
              border: baglantiTipi === 'api' ? '2px solid #2e251d' : '1px solid #e5e0d8',
              background: baglantiTipi === 'api' ? '#2e251d' : '#fff',
              color: baglantiTipi === 'api' ? '#fff' : '#2e251d',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Resmi Orka API
          </button>
        </div>
        <p style={{ fontSize: 12, color: '#6d6055', marginTop: 8 }}>
          {baglantiTipi === 'local'
            ? 'Ofisinizde SQL Server üzerinde çalışan Orka. Agent arka planda, minimum insan müdahalesiyle çalışır.'
            : 'Orka’nın resmi API lisansı olan kurulumlar için doğrudan bağlantı.'}
        </p>
      </div>

      <MaliAyarForm
        bolum="localOrka"
        baslik="Orka Bağlantısı"
        aciklama={baglantiTipi === 'local'
          ? 'Yerel Orka SQL Server ile Notya arasında çift yönlü, arka planda senkron. Hesap planı, fiş, cari ve fatura desteklenir.'
          : 'Resmi Orka API ile doğrudan senkron. Login, hesap planı, fiş yazma ve cari işlemleri desteklenir.'}
        alanlar={alanlar}
      />

      {baglantiTipi === 'local' && (
        <div style={{ marginTop: 28, maxWidth: 560, fontSize: 14, lineHeight: 1.6 }}>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Yerel Orka Agent — Agentic Çalışma</h2>
          <ol style={{ paddingLeft: 20 }}>
            <li>Formu doldurup Kaydet’e basın. Agent token otomatik üretilir.</li>
            <li>Agent dosyasını ofis bilgisayarına indirin.</li>
            <li>Ofiste Node.js + <code>npm install mssql</code> sonrası <code>node agent.js</code> çalıştırın.</li>
            <li>Agent arka planda her 5 dakikada bir hesap planı, fiş, cari ve fatura senkronu yapar. Tablo keşfi de yapar.</li>
          </ol>

          <div style={{ marginTop: 16, padding: 14, background: '#f7f5f2', borderRadius: 12 }}>
            <strong>Excel yedek yolu:</strong><br />
            Orka’nın TRANSFERLER → Excel Transfer özelliği ile hesap planı, fiş, cari, fatura, banka ekstre ve mizan aktarılabilir. Agent hazır olana kadar kullanılabilir.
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
              (Node.js + mssql gerekir)
            </span>
          </div>
        </div>
      )}

      {baglantiTipi === 'api' && (
        <div style={{ marginTop: 28, maxWidth: 560, fontSize: 14, lineHeight: 1.6, padding: 14, background: '#f7f5f2', borderRadius: 12 }}>
          <strong>Resmi Orka API</strong><br />
          Base URL, ApiKey ve ProtectString bilgilerinizi Orka destek / lisansınızdan alın. Kaydettikten sonra Notya doğrudan Auth, hesap planı, fiş yazma ve cari işlemlerini yapabilir. Çift yönlü senkron arka planda çalışır.
        </div>
      )}
    </div>
  )
}
