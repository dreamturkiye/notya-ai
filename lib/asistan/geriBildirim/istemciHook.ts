 'use client'

/**
 * NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08) — istemci gozlem kancasi.
 * NOTYA-ASISTAN-GERI-02 (Kaan, 2026-12-08): reload-idempotent. Brans degistirince BransDegistir
 * window.location.reload() cagiriyor; asistan baglami son ifadeyi geri yukluyor ve ref sifirlandigi icin
 * son geri bildirim HER yeniden yuklemede tekrar onaylanip tekrar gonderiliyordu. Artik tekillestirme
 * ICERIK hash'ine gore ve sessionStorage'da saklaniyor; ayni son ifade yeniden yuklemede tetiklenmez.
 *
 * Yan etki yok; kilitli motora dokunmaz. PHI/KVKK: yalniz kullanicinin asistana soyledigi ifadeye bakar.
 */
import { useRef } from 'react'
import { geriBildirimMi } from './istemci'

/** Icerik tabanli kararli anahtar (djb2) — ayni metin ayni anahtari verir, yeniden yuklemede kararli. */
function icerikAnahtari(metin: string): string {
  const norm = metin.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 400)
  let h = 5381
  for (let i = 0; i < norm.length; i++) h = ((h << 5) + h + norm.charCodeAt(i)) >>> 0
  return h.toString(36)
}

export function useGeriBildirimGozlem(
  onYakala: (metin: string) => void,
  depoAnahtari?: string,
): (anahtar: string, metin: string) => void {
  const sonRef = useRef<string | null>(null)
  const cbRef = useRef(onYakala)
  cbRef.current = onYakala
  // Ilk render'da son islenen anahtari sessionStorage'dan geri yukle (brans degisimi tam sayfa yeniler).
  if (sonRef.current === null) {
    sonRef.current = ''
    if (depoAnahtari && typeof window !== 'undefined') {
      try { sonRef.current = sessionStorage.getItem('nbgg:' + depoAnahtari) || '' } catch { /* depo yoksa sorun degil */ }
    }
  }
  return (_anahtar: string, metin: string) => {
    const anahtar = metin ? icerikAnahtari(metin) : ''
    if (!anahtar || anahtar === sonRef.current) return
    sonRef.current = anahtar
    if (depoAnahtari && typeof window !== 'undefined') {
      try { sessionStorage.setItem('nbgg:' + depoAnahtari, anahtar) } catch { /* depo yoksa sorun degil */ }
    }
    if (geriBildirimMi(metin)) cbRef.current(metin)
  }
}
