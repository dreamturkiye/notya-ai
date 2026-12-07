/**
 * Klinik yüzü (Özel Branş önizleme) — clinic_members yokken de açılabilir (aynı hesap, Doktor girişi).
 * Kapı: NOTYA-SUPERUSER-BRANS-01 listesi (Kaan + Dr. Gökhan) HER ZAMAN; ayrıca BETA-BRANS-SECIM-01
 * bayrağı açıkken (NEXT_PUBLIC_BETA_BRANS_SECIM) kimliği doğrulanmış her test hekimi — böylece bir Özel
 * Branşa geçen beta hekim seans yüzüne erişir, "Dal çözülemedi" ile karşılaşmaz. Müttefik tetkik/tanı
 * kilidi slug'tan sürdüğü için bu önizlemede de aynen geçerlidir.
 */
import { bransSecebilir } from '@/lib/auth/superuserBranslar'

export function klinikYuzuAcikMi(userId: string | null | undefined): boolean {
  return bransSecebilir(userId)
}
