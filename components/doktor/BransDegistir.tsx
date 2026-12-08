'use client'

/**
 * NOTYA-SUPERUSER-BRANS-01 — üst menüdeki küçük "Branş: [seçici]".
 *
 * YALNIZ lib/auth/superuserBranslar.ts'teki iki doğrulanmış hesap için çizilir. Karar
 * sunucuya sorulur (`GET /api/users/superuser-brans` → `{ yetkili }`); istemcide izin
 * listesi ne tutulur ne de sızar. Yetkisiz her hekim için bu bileşen `null` döner —
 * ekranda hiçbir şey değişmez.
 */
import React, { useEffect, useState } from 'react'
import { ensureDoctorAccessToken } from '@/lib/doktor/clientAuth'
import { CHROME_RENK } from '@/lib/doktor/chromeTheme'
import { hekimProfilOturumOku, hekimProfilOturumYaz, hekimProfilTazeleIsaretle } from '@/lib/doktor/hekimProfilIstemci'
import { doktorFetch } from '@/lib/doktor/oturumFetch'
import { bransGecisHedefi } from '@/lib/doktor/bransGecisHedefi'

type Grup = { baslik: string; secenekler: Array<{ anahtar: string; etiket: string }> }

export default function BransDegistir({ mobil = false }: { mobil?: boolean }) {
  const [yetkili, setYetkili] = useState(false)
  const [brans, setBrans] = useState('')
  const [secenekler, setSecenekler] = useState<Grup[]>([])
  const [kaydediliyor, setKaydediliyor] = useState(false)
  const [hata, setHata] = useState('')

  useEffect(() => {
    ;(async () => {
      const token = await ensureDoctorAccessToken()
      if (!token) return
      try {
        const r = await doktorFetch('/api/users/superuser-brans', {})
        if (!r.ok) return
        const d = await r.json()
        if (!d?.yetkili) return
        setYetkili(true)
        setBrans(String(d.brans || ''))
        setSecenekler(Array.isArray(d.secenekler) ? d.secenekler : [])
      } catch {
        /* sessiz — yetkisiz oturumda zaten hiçbir şey çizilmiyor */
      }
    })()
  }, [])

  const degistir = async (yeni: string) => {
    if (!yeni || yeni === brans) return
    setKaydediliyor(true)
    setHata('')
    try {
      const token = await ensureDoctorAccessToken()
      if (!token) { setHata('Oturum bulunamadı.'); setKaydediliyor(false); return }
      const r = await doktorFetch('/api/users/superuser-brans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brans: yeni }),
      })
      if (!r.ok) {
        const d = await r.json().catch(() => null)
        setHata(d?.error || 'Branş değiştirilemedi.')
        setKaydediliyor(false)
        return
      }
      setBrans(yeni)
      // Muayene sayfası branşı localStorage'dan önbellekli okuyor (NOTYA-BRANS-02) —
      // güncellemezsek yeni branşa geçtikten sonra eski branşa kilitlenirdi.
      try {
        localStorage.setItem('notya_doktor_specialty', yeni)
        // Drop stale Ayşe tab after KD/derm/… switch — asistan opens on branch colleague.
        localStorage.removeItem('notya_asistan_persona')
        const once = hekimProfilOturumOku()
        hekimProfilOturumYaz({
          specialty: yeni,
          profession_type: once?.profession_type || 'doktor',
          full_name: once?.full_name ?? null,
        })
        hekimProfilTazeleIsaretle()
      } catch { /* önbellek yoksa sorun değil */ }
      // ÖZEL-BRANS-PARITE-01 (Kaan, 2026-12-08): bir `doktor` hesabı HANGİ branşa geçerse geçsin — Özel
      // Branş dahil — Doktor uygulamasında kalır (seans/muayene); artık Özel Branş seçince çok-hekimli
      // Notya Klinik YÖNETİM kabuğuna düşmez. notya-klinik yalnız gerçek klinik/müttefik hesabın (meslek
      // klinik-uzman / saglik-uzmani) evidir. Karar saf yardımcıda (bransGecisHedefi) — null = yerinde yenile.
      const once = hekimProfilOturumOku()
      const hedef = bransGecisHedefi({ professionType: once?.profession_type, pathname: location.pathname })
      if (hedef) { window.location.href = hedef; return }
      // Branşa bağlı durum panodan portala kadar dağınık; tek temiz yeniden yükleme
      // sayfa sayfa elle yenilemekten hem basit hem güvenilir.
      window.location.reload()
    } catch {
      setHata('Branş değiştirilemedi.')
      setKaydediliyor(false)
    }
  }

  if (!yetkili) return null

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, minWidth: 0 }}>
      <label
        htmlFor="superuser-brans"
        style={{ color: CHROME_RENK.muted, fontSize: mobil ? 11 : 12, fontWeight: 500, whiteSpace: 'nowrap' }}
      >
        Branş:
      </label>
      <select
        id="superuser-brans"
        value={brans}
        disabled={kaydediliyor}
        onChange={(e) => degistir(e.target.value)}
        title={hata || 'Aktif branşınızı değiştirin'}
        style={{
          background: '#F6F0E4',
          color: hata ? '#a45b3e' : CHROME_RENK.ink,
          border: `1px solid ${hata ? 'rgba(164,91,62,0.5)' : 'rgba(58,44,34,0.14)'}`,
          borderRadius: 8,
          padding: mobil ? '5px 6px' : '6px 8px',
          fontSize: mobil ? 11 : 12,
          // Dar tutuluyor: üst menü 1280px'de zaten dolu, geniş bir seçici "Çıkış Yap"ı
          // alt satıra itiyordu. Uzun etiketler açılır listede tam görünüyor.
          width: mobil ? 124 : 148,
          maxWidth: mobil ? 124 : 148,
          minHeight: mobil ? 36 : 32, // mobil dokunma hedefi kuralı: en az 36px
          cursor: kaydediliyor ? 'wait' : 'pointer',
        }}
      >
        {!brans && <option value="">Seçiniz</option>}
        {secenekler.map((g) => (
          <optgroup key={g.baslik} label={g.baslik.toLocaleUpperCase('tr-TR')} style={{ color: '#1E2A44', fontWeight: 700 }}>
            {g.secenekler.map((s) => (
              <option key={s.anahtar} value={s.anahtar} style={{ background: '#FFFFFF' }}>
                {s.etiket}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  )
}
