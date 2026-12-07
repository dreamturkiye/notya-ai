/**
 * Notya Local Orka Agent
 * Ofis bilgisayarında çalışır. Yerel Orka SQL Server ile Notya arasında senkron yapar.
 *
 * Kurulum:
 *   npm install mssql
 *   node agent.js
 *
 * Ortam değişkenleri veya Notya Ayarlar sayfasından alınan bilgilerle çalışır.
 * Şema mapping ofis bazında doğrulanmalıdır — bu sürüm örnek sorgular içerir.
 */

const sql = require('mssql')
const https = require('https')
const http = require('http')

// Ayarlar sayfasından kopyalanacak bilgiler
const CONFIG = {
  notyaBase: process.env.NOTYA_BASE || 'https://notya-ai.vercel.app',
  agentToken: process.env.AGENT_TOKEN || 'BURAYA_AYARLAR_SAYFASINDAN_TOKEN_YAPIŞTIRIN',
  sql: {
    server: process.env.SQL_HOST || 'localhost\\ORKA',
    database: process.env.SQL_DATABASE || 'ORKA',
    user: process.env.SQL_USER || 'sa',
    password: process.env.SQL_PASSWORD || '',
    options: { encrypt: false, trustServerCertificate: true },
  },
}

async function notyaFetch(path, method = 'GET', body) {
  const url = new URL(path, CONFIG.notyaBase)
  const mod = url.protocol === 'https:' ? https : http
  return new Promise((resolve, reject) => {
    const req = mod.request(
      url,
      {
        method,
        headers: {
          Authorization: `Bearer ${CONFIG.agentToken}`,
          'Content-Type': 'application/json',
        },
      },
      (res) => {
        let data = ''
        res.on('data', (c) => (data += c))
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data || '{}') })
          } catch {
            resolve({ status: res.statusCode, body: data })
          }
        })
      }
    )
    req.on('error', reject)
    if (body) req.write(JSON.stringify(body))
    req.end()
  })
}

async function syncHesapPlani(pool) {
  // Örnek sorgu — gerçek Orka tablo/alan isimleri ofiste doğrulanmalı
  const result = await pool.request().query(`
    SELECT TOP 500 
      HesapKodu AS kod, 
      HesapAdi AS ad
    FROM HesapPlani
    WHERE Aktif = 1
    ORDER BY HesapKodu
  `)
  const hesaplar = result.recordset || []
  console.log(`[Agent] ${hesaplar.length} hesap planı satırı bulundu`)
  await notyaFetch('/api/mali/agent/sync/hesap-plani', 'POST', { hesaplar })
}

async function syncFisler(pool) {
  const result = await pool.request().query(`
    SELECT TOP 200
      FisNo AS fisNo,
      Tarih AS tarih,
      Aciklama AS aciklama
    FROM YevmiyeFisleri
    WHERE Tarih >= DATEADD(day, -30, GETDATE())
    ORDER BY Tarih DESC
  `)
  console.log(`[Agent] ${result.recordset.length} fiş bulundu`)
  await notyaFetch('/api/mali/agent/sync/fisler', 'POST', { fisler: result.recordset })
}

async function main() {
  console.log('[Notya Local Orka Agent] başlıyor…')
  try {
    const pool = await sql.connect(CONFIG.sql)
    console.log('[Agent] SQL Server bağlantısı başarılı')

    await syncHesapPlani(pool)
    await syncFisler(pool)

    await pool.close()
    console.log('[Agent] senkron tamamlandı')
  } catch (err) {
    console.error('[Agent] hata:', err.message)
    process.exit(1)
  }
}

main()
