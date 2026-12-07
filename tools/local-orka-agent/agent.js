/**
 * Notya Local Orka Agent — Super Smart, Autonomous, Bidirectional
 * Ofis bilgisayarında arka planda çalışır.
 * Yerel Orka SQL Server ↔ Notya arasında hesap planı, yevmiye fişleri, cari, fatura vb. senkronlar.
 *
 * Kurulum:
 *   npm install mssql
 *   node agent.js
 *
 * Ortam değişkenleri veya Ayarlar sayfasından kopyalanan token ile çalışır.
 * Gerçek tablo isimleri ofis bazında doğrulanmalıdır — bu sürüm keşif + yapılandırılabilir sorgular içerir.
 */

const sql = require('mssql')
const https = require('https')
const http = require('http')

const CONFIG = {
  notyaBase: process.env.NOTYA_BASE || 'https://notya-ai.vercel.app',
  agentToken: process.env.AGENT_TOKEN || 'BURAYA_AYARLAR_SAYFASINDAN_TOKEN',
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS || 5 * 60 * 1000), // 5 dakika
  sql: {
    server: process.env.SQL_HOST || 'localhost\\ORKA',
    database: process.env.SQL_DATABASE || 'ORKA',
    user: process.env.SQL_USER || 'sa',
    password: process.env.SQL_PASSWORD || '',
    options: { encrypt: false, trustServerCertificate: true, requestTimeout: 30000 },
  },
}

// Ofis bazında üzerine yazılabilir sorgular (Ayarlar’dan veya config dosyasından gelebilir)
const QUERIES = {
  hesapPlani: process.env.QUERY_HESAP || `
    SELECT TOP 1000
      HesapKodu AS kod,
      HesapAdi AS ad,
      GETDATE() AS guncelleme
    FROM HesapPlani
    WHERE ISNULL(Aktif, 1) = 1
    ORDER BY HesapKodu
  `,
  fisler: process.env.QUERY_FIS || `
    SELECT TOP 300
      FisNo AS fisNo,
      Tarih AS tarih,
      Aciklama AS aciklama,
      GETDATE() AS guncelleme
    FROM YevmiyeFisleri
    WHERE Tarih >= DATEADD(day, -90, GETDATE())
    ORDER BY Tarih DESC, FisNo DESC
  `,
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
        timeout: 25000,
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
    req.on('timeout', () => {
      req.destroy()
      reject(new Error('Notya timeout'))
    })
    if (body) req.write(JSON.stringify(body))
    req.end()
  })
}

async function discoverTables(pool) {
  try {
    const r = await pool.request().query(`
      SELECT TABLE_NAME
      FROM INFORMATION_SCHEMA.TABLES
      WHERE TABLE_TYPE = 'BASE TABLE'
        AND (TABLE_NAME LIKE '%Hesap%' OR TABLE_NAME LIKE '%Fis%' OR TABLE_NAME LIKE '%Cari%' OR TABLE_NAME LIKE '%ORT_%')
      ORDER BY TABLE_NAME
    `)
    console.log('[Agent] Keşfedilen ilgili tablolar:', r.recordset.map((x) => x.TABLE_NAME).join(', ') || '(yok)')
    return r.recordset
  } catch (e) {
    console.warn('[Agent] Tablo keşfi başarısız:', e.message)
    return []
  }
}

async function syncHesapPlani(pool) {
  try {
    const result = await pool.request().query(QUERIES.hesapPlani)
    const hesaplar = result.recordset || []
    console.log(`[Agent] ${hesaplar.length} hesap planı satırı çekildi`)
    if (hesaplar.length) {
      const resp = await notyaFetch('/api/mali/agent/sync/hesap-plani', 'POST', { hesaplar, source: 'local-orka' })
      console.log('[Agent] Notya hesap planı yanıt:', resp.status)
    }
  } catch (e) {
    console.error('[Agent] Hesap planı sync hatası:', e.message)
  }
}

async function syncFisler(pool) {
  try {
    const result = await pool.request().query(QUERIES.fisler)
    const fisler = result.recordset || []
    console.log(`[Agent] ${fisler.length} fiş çekildi`)
    if (fisler.length) {
      const resp = await notyaFetch('/api/mali/agent/sync/fisler', 'POST', { fisler, source: 'local-orka' })
      console.log('[Agent] Notya fiş yanıt:', resp.status)
    }
  } catch (e) {
    console.error('[Agent] Fiş sync hatası:', e.message)
  }
}

async function checkCommands(pool) {
  try {
    const resp = await notyaFetch('/api/mali/agent/commands')
    if (resp.status === 200 && resp.body?.commands?.length) {
      console.log(`[Agent] ${resp.body.commands.length} komut alındı (push / işlem)`) 
      // İleride: Orka’ya yazma (ORT_DISGELENBELGE veya doğrudan insert) burada işlenir
    }
  } catch (e) {
    // sessiz
  }
}

async function runCycle(pool) {
  console.log('[Agent] Senkron döngüsü başlıyor…', new Date().toISOString())
  await discoverTables(pool)
  await syncHesapPlani(pool)
  await syncFisler(pool)
  await checkCommands(pool)
  console.log('[Agent] Döngü tamamlandı')
}

async function main() {
  console.log('[Notya Local Orka Agent] başlıyor — arka plan modu')
  let pool
  try {
    pool = await sql.connect(CONFIG.sql)
    console.log('[Agent] SQL Server bağlantısı başarılı')

    // İlk çalıştırma
    await runCycle(pool)

    // Sürekli arka plan döngüsü
    setInterval(async () => {
      try {
        await runCycle(pool)
      } catch (e) {
        console.error('[Agent] Döngü hatası:', e.message)
      }
    }, CONFIG.pollIntervalMs)

    console.log(`[Agent] Her ${CONFIG.pollIntervalMs / 60000} dakikada bir otomatik senkron`)
  } catch (err) {
    console.error('[Agent] Başlangıç hatası:', err.message)
    process.exit(1)
  }
}

main()
