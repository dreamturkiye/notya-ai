'use client'

/**
 * NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08) — istemci gözlem kancası.
 *
 * Asistanın ZATEN gösterdiği en yeni kullanıcı baloncuğunu (ses transkripti ya da yazılı mesaj) izler;
 * yeni bir ifade geldiğinde pure sınıflandırıcıyla (geriBildirimMi) bakar ve geri bildirimse `onYakala`'yı
 * çağırır. Her ifade yalnız bir kez işlenir (anahtar ref'i). Yan etki yok; kilitli motora dokunmaz.
 *
 * Döndürdüğü fonksiyon bir effect içinden `(anahtar, metin)` ile çağrılır: `anahtar` ifadeyi tekilleştiren
 * kararlı bir kimliktir (ör. sıra numarası ya da mesaj id'si).
 */
import { useRef } from 'react'
import { geriBildirimMi } from './istemci'

export function useGeriBildirimGozlem(onYakala: (metin: string) => void): (anahtar: string, metin: string) => void {
  const sonRef = useRef<string>('')
  const cbRef = useRef(onYakala)
  cbRef.current = onYakala
  return (anahtar: string, metin: string) => {
    if (!anahtar || anahtar === sonRef.current) return
    sonRef.current = anahtar
    if (geriBildirimMi(metin)) cbRef.current(metin)
  }
}
