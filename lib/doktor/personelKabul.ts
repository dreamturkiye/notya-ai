/**
 * SEKRETER-DENETIM-2026-11 — what invite acceptance may do when the invited e-mail already has a Notya login.
 *
 * Before this file, app/api/personel/kabul set the typed password on ANY existing non-doctor account with that e-mail.
 * The invite link is in the inviting doctor's hands, so a doctor could invite the e-mail of another doctor's secretary
 * and take over her login (and, once her other rows were gone, her access to that doctor's patients). It also silently
 * replaced the password of a shared secretary when a second doctor invited her.
 *
 * Rule now:
 *  - a doctor account is never linked (unchanged);
 *  - a half-finished acceptance (an account this invite flow created, never signed in) may set the password, as before;
 *  - every other existing account must prove it is hers by typing its CURRENT password; the password is not changed.
 *
 * Pure; the route does the I/O. Tests: lib/doktor/personelKabul.test.ts.
 */
export type MevcutHesap = {
  /** public.users row of that auth id, if any. */
  doktorProfili: { id: string; profession_type: string | null } | null
  user_metadata: Record<string, unknown> | null | undefined
  last_sign_in_at: string | null | undefined
}

export type KabulKarari =
  | { tur: 'doktor_hesabi' }
  | { tur: 'sifre_ayarla' }
  | { tur: 'sifre_dogrula' }

export function mevcutHesapKarari(h: MevcutHesap, davetDoktorId: string): KabulKarari {
  if (h.doktorProfili && (h.doktorProfili.profession_type === 'doktor' || h.doktorProfili.id === davetDoktorId)) {
    return { tur: 'doktor_hesabi' }
  }
  const davetleOlusturuldu = h.user_metadata?.personel === true
  const hicGirisYapmadi = !h.last_sign_in_at
  if (davetleOlusturuldu && hicGirisYapmadi) return { tur: 'sifre_ayarla' }
  return { tur: 'sifre_dogrula' }
}

export const MEVCUT_HESAP_SIFRE_MESAJI =
  'Bu e-posta ile zaten bir Notya hesabınız var (ör. başka bir hekimin personeli olarak). Daveti kabul etmek için o hesabın mevcut şifresini girin. Şifreniz değişmez.'
