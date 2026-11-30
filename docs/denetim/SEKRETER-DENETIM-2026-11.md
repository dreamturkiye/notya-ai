# Secretary (sekreter) audit — 2026-11-30

Scope: the `sekreter` staff role in the Türkiye app (`main`). Checked on `origin/main` (rebased 2026-11-30, last main commit 3b0a1954) by reading every API route's auth, the doctor-app chrome and the pages a secretary can open, plus a read-only count on the production database. Staff rules live in `lib/doktor/personelYetki.ts` and `lib/doktor/pratikOturum.ts`. All tests ran on the in-memory route harness. No real secretary login was used (open item SEKRETER-07).

Change id: **SEKRETER-DENETIM-2026-11**. This is a core change: staff belong to a doctor, not to a branş, so it applies the same way to all 30 branşlar and the 10 Özel Branşlar. It ships on `main` only. The country part is queued in `docs/ULKE-TASIMA-KUYRUGU.md`.

## (a) Verdict

The single-doctor secretary works end to end for the daily desk: calendar, patient registration, messages, intake forms, Gelen Belgeler, the e-Nabız masa, El Notu (when the doctor allows it) and the konsültan defteri. Four things were wrong:

1. **A secretary who works for two doctors was broken.** This is the Notya Klinik case. She ended up in an empty practice.
2. **Invite acceptance could take over an existing login.** This is a security bug.
3. **Several front-desk tools had no way in for her.** The server allowed them, but the menu did not show them, or the route used the wrong account: billing, bulk messages, recall, portal link, NVI lookup, vaccine stock, Google calendar changes.
4. **The setup screen had wrong and unclear text.** There was also no way to renew an invite.

All four are fixed in this change. The MBYS night-entry workflow Kaan describes does **not** work in Notya today. The secretary gets only the identity part of the MBYS record. That is a design decision for Kaan (SEKRETER-01), not a bug.

Production (read-only, counts only, 2026-11-30): 1 personel row (sekreter, active), no staff working for two doctors, 0 Notya Klinik clinics. So no live user hit the multi-doctor bug yet.

## (b) How secretary setup works today, and what was wrong

**Invite.** The doctor opens Ayarlar › Personel (`app/dashboard/doktor/personel/page.tsx`) and enters ad, soyad, e-posta and a role (sekreter / asistan / hasta danışmanı). `POST /api/doktor/personel` stores a row with a one-time token and returns a link that is valid for 7 days. No e-mail is sent; the doctor sends the link himself (MOBIL-PERSONEL-03).

**Accept.** The secretary opens `/davet/personel/<token>` and sets a password. `POST /api/personel/kabul` creates her login (`user_metadata.personel = true`) and links the row (`personel.user_id`). She then signs in at `/giris/doktor` with her own e-posta and password.

**Every request.** `pratikOturum()` finds her active personel row and works on that doctor's data (`doktorId`). The role table `ROTA_YETKILERI` applies. For a sekreter, every `pratikOturum` route is open except the ones marked `sekreterKapali` and the ones that call `sadeceDoktor()` inside. Routes on `doktorOturum()` or their own `getUser()` work on *her own* user id, so for her they return nothing. That is safe, but it means the feature does not exist for her.

**Roles / change / switch off.** The doctor changes the role, sets Pasif or removes the person on the same page. Every change is written to `personel_rol_gecmisi`.

**Device naming / login history.** Hesabım › Oturumlar (`components/doktor/OturumKarti.tsx`, `lib/doktor/cihazAdi.ts`) shows the last sign-in and this device, and has "tüm cihazlardan çıkış". There is no per-device list (MOBIL-PERSONEL-05, still open). No device or IP lock exists.

**What was wrong (all fixed unless marked):**

- **Two doctors, one secretary.** The invite is unique per doctor and e-mail, so the same person can be invited by doctors A and B. `pratikOturum` read her row with `.maybeSingle()`. With two active rows that read fails, and she fell through as "the doctor of her own empty practice". Fixed: all of her rows are read. She picks the doctor in the menu ("Hekim:"). The browser sends the choice, and the server accepts it only for a doctor who employs her. An unknown id falls back to her first doctor and never selects anyone else.
- **Account takeover at acceptance.** If the invited e-mail already had a login (for example another doctor's secretary), acceptance *set the typed password* on that login. The inviting doctor holds the link, so he could take over another practice's secretary. A second doctor's invite also silently changed a shared secretary's password. Fixed: an existing login must type its current password, and the password does not change. Only a half-finished acceptance (an account made by an invite and never signed in) may still set it. Doctor accounts are still refused.
- **Switched-off staff (MOBIL-PERSONEL-08).** A secretary set to Pasif fell through as an empty "doctor" instead of being refused. Fixed: clean 403 "Personel erişiminiz kapatılmış".
- **Copy on the Personel page.** It said "send this link *to yourself*". Fixed: "send it to your staff member", plus where she signs in and what to do if the link is lost. The sekreter role text ended with "Mevcut sekreter yetkileri aynen korunur", which is a developer note. It now lists what she can and cannot do, and says plainly that she sees the e-Nabız fields of a note on the e-Nabız masa.
- **Lost or expired invite.** The only way out was Kaldır and a new invite. Fixed: a "Yeni davet linki" button on a pending invite.
- **Notya Klinik setup is unclear (not fixed: SEKRETER-03).** Klinik Ayarlar shows a "Personel yetkisi" table (role × module, read/write/delete) that is saved in `clinic_yetkileri` but used nowhere. Notya Klinik has no staff accounts of its own. A klinik secretary is invited by each doctor and now switches doctors in the menu.
- **Doctor-only settings pages typed by URL (not fixed: SEKRETER-06).** They do not refuse her on screen. Their routes save under her own id, so no cross-doctor data is exposed.

## (c) Capabilities

Status values: **Supported** · **Fixed in this change** · **Intentionally not for secretary** (why) · **Decision for Kaan**.

| Capability | Status | Notes / files |
|---|---|---|
| Randevu calendar (see, add, move, cancel), çalışma saatleri | Supported | `/api/doktor/randevular`, `calisma-saatleri` |
| Randevu v2: Google Takvim connect / disconnect | Intentionally not for secretary | It is the doctor's own Google account. Appointments she makes still sync through the cron. |
| Randevu v2: Google Takvim change proposals ("moved in Google — apply?") | Fixed in this change | `app/api/doktor/google-takvim/oneriler` → `pratikOturum`. The event log records the real role. |
| /randevu public booking: requests (onay / red) | Supported | `/api/doktor/randevu-portal/talepler` |
| /randevu booking settings | Intentionally not for secretary | The online-booking rules are the doctor's (`sadeceDoktor`). |
| Bekleme listesi (waiting list) | Decision for Kaan | It is automatic: the patient joins, the cron offers freed slots. Nobody, not even the doctor, has a screen for it (SEKRETER-04). |
| Takip (kontrol / gelmedi follow-ups) | Supported | `/api/doktor/takip` |
| Patient registration + demographics | Supported | `/api/doktor/hastalar` |
| Kimlik kartı OCR | Supported | `/api/doktor/id-card/parse` reads no stored data. |
| TC → ad/soyad (NVI/KPS) | Fixed in this change | `mernis-lookup` used her own empty id, so it never reached NVI. It now uses the doctor's connection. Türkiye-only. |
| Intake forms (create, send, read) | Supported | `/api/doktor/intake-formlari`; the intake message carries the portal link and PIN. |
| Hasta portalı link + PIN (tool) | Fixed in this change | `/api/doktor/araclar/hasta-portali` → `pratikOturum`. Ana Sayfa shortcut added. |
| Sağlığım features (Bugün, Ev verisi card, branş package tile) | Intentionally not for secretary | This is the patient's clinical home data on the doctor side. |
| "Hasta alanı paketi" template acceptance | Intentionally not for secretary | The treating doctor's clinical-governance acceptance (timestamped). |
| Mesajlar (portal threads) | Supported | `/api/doktor/mesajlar` |
| Hasta iletişimi queue / one-tap send | Supported | `/api/doktor/iletisim/*` |
| Toplu iletişim / kampanya | Fixed in this change | The API allowed it, but there was no menu entry (Araçlar is doctor-only). Added to her side menu. SMS provider settings stay the doctor's. |
| Geri çağırma (recall list + send) | Fixed in this change | Same: menu entry added. The cool-down setting stays the doctor's. |
| Hatırlatma message tool | Fixed in this change | Ana Sayfa shortcut added. |
| WhatsApp Gelen Yanıtlar / Ayşe ön büro cards | Decision for Kaan | Doctor-only today (`doktorOturum`) because replies may be clinical. Recommendation in SEKRETER-02. |
| WhatsApp ön büro practice sheet | Supported | `/api/doktor/iletisim/on-buro` |
| Ön büro fısıltısı, konsültan defteri | Supported | Secretary-only menu. |
| Konsültasyon requests (clinical question to a colleague) | Intentionally not for secretary | Clinical content. |
| Gelen Belgeler (inbox → file into the patient's Belgeler) | Supported | Only when the doctor turns on access (Ayarlar › Gelen belgeler). This is her document-upload path. |
| Patient Belgeler vault (direct upload / read) | Decision for Kaan | Closed to her (clinical documents). Upload-only is an option (SEKRETER-05). |
| Muayene ekleri / belge evaluation | Intentionally not for secretary | Part of the doctor's exam flow. |
| Foto arşivi | Intentionally not for secretary | Clinical photos (FOTO-ARSIV-01). |
| Aşı onam (consent request, paper upload) | Supported | `/api/doktor/asi-onam/*` |
| Aşı hatırlatma send | Intentionally not for secretary | Kaan: sending is the doctor's decision. She sees the list. |
| Aşı stok: list, barcode lookup | Supported | |
| Aşı stok: receive delivery into stock | Fixed in this change | `POST /api/doktor/asi-stok` was doctor-only. The page hides the module switch for her. Ana Sayfa shortcut appears when the module is on. |
| Aşı stok: apply a dose to a patient; module switch | Intentionally not for secretary | Clinical administration record; doctor setting. |
| Faturalama & tahsilat (draft, issue, payment link, collections, reminders) | Fixed in this change | The API allowed it (`lib/accounting/rbac.ts`), but her only screen was in Ayarlar and loaded the doctor's setup routes under *her* id. The panel now has a staff mode (Faturalar + Tahsilat + Raporlar). Menu entry added. |
| Faturalama setup (tax profile, e-belge, bank / iyzico credentials, catalog editing, module switch) | Intentionally not for secretary | Doctor-only by the accounting design. |
| e-Nabız masa (copy-paste desk) | Supported | Shows her the note's complaint, exam, diagnosis, ICD-10, plan and medicines (design NOTYA-ENABIZ-MASA-01). See (d). |
| MBYS gün sonu kuyruğu | Supported (identity part only) | See (d). Fixed a dead "Notu aç" link for staff. |
| MBYS "Muayeneyi Bildir" | Decision for Kaan | Doctor-only (MBYS-BILDIR-01). SEKRETER-01. |
| El Notu drafting / finalising | Supported | Only when the doctor chose "el notlarımı sekreterim hazırlasın". |
| Muayene notu screen, note delete | Intentionally not for secretary | MOBIL-PERSONEL-04 (Kaan, 2026-10-16). |
| Rapor / reçete / epikriz printing, document numbers | Intentionally not for secretary | Signed clinical documents (`/api/belgeler/kayit` closed to staff). |
| Ayşe (assistant), Araçlar, Raporlar, Kaynak kütüphanesi, Ayarlar | Intentionally not for secretary | Clinical and doctor settings. |
| Personel management | Intentionally not for secretary | Doctor-only. |

## (d) MBYS night entry → e-Nabız, step by step for a secretary

1. **She opens e-Nabız in her menu, then "Gün sonu MBYS kuyruğu".** This works. She sees the day's *approved* visits with status and missing items (`GET /api/doktor/araclar/enabiz/mbys?gun=`).
2. **She completes identity (TC / passport, name, sex, birth date).** This works (`islem: 'kimlik'`).
3. **"MBYS'ye aktar".** This works, but only partly. The record handed to the browser helper or the clipboard contains **identity only**, because the server builds it with `muayeneDahil = rol === 'doktor'`. No complaint, findings, diagnoses or ICD-10.
4. **She enters the examination in MBYS.** Notya gives her no MBYS-shaped muayene part. She can copy those fields from the **e-Nabız masa**, which does show them to her. So the night entry is possible by copy-paste, but not through the helper.
5. **"Muayeneyi Bildir" (the confirmed one-click record).** Does not work for her: 403 "Muayeneyi yalnız hekim bildirebilir."
6. **She sends from MBYS to e-Nabız.** This happens inside MBYS, outside Notya. Notya has no Ministry connection by design.
7. **"Kaydettim".** This works. She can mark the visit saved, and it shows on the doctor's patient file.

Verdict: identity and status tracking work. The clinical part of the MBYS record is withheld from her in the helper but shown to her on the e-Nabız masa. That is inconsistent. Kaan decides (SEKRETER-01). Recommended: a per-doctor switch "MBYS girişini sekreterim yapar", default off and audit-logged, which gives her the full record for approved notes. The same switch would govern the masa's clinical fields. Not implemented here: it widens clinical access and needs his decision.

## (e) Bugs found and fixed

| # | Bug | Fix |
|---|---|---|
| 1 | Multi-doctor staff fell into an empty practice (`.maybeSingle()` on several rows) | `lib/doktor/pratikOturum.ts` (`personelSecimi`), `lib/doktor/hekimSecimi.ts`, `lib/doktor/oturumFetch.ts` (header), `lib/doktor/clientAuth.ts` (cleared at logout), `app/api/personel/me/route.ts` (`hekimler`), `components/doktor/HekimDegistir.tsx`, `components/doktor/DoktorChrome.tsx` |
| 2 | Invite acceptance set a new password on an existing login (takeover; a shared secretary's password silently changed) | `app/api/personel/kabul/route.ts`, `lib/doktor/personelKabul.ts`, hint on `app/davet/personel/[token]/page.tsx` |
| 3 | Switched-off or removed staff not refused (MOBIL-PERSONEL-08) | `lib/doktor/pratikOturum.ts` |
| 4 | NVI lookup never used the doctor's connection for staff | `app/api/doktor/mernis-lookup/route.ts` |
| 5 | Portal link tool refused staff (404) though the intake path already minted links for them | `app/api/doktor/araclar/hasta-portali/route.ts` |
| 6 | Google Takvim proposals invisible to the shared calendar's secretary; event log hard-coded "doktor" | `app/api/doktor/google-takvim/oneriler/route.ts`, `lib/randevu/v2/google/senk.ts` |
| 7 | Secretary could not receive vaccine stock; page showed her the doctor's module switch | `app/api/doktor/asi-stok/route.ts`, `app/dashboard/doktor/entegrasyonlar/asi-stok/page.tsx` |
| 8 | Billing panel loaded and could save setup under the secretary's own id; no menu entry | `components/accounting/FaturalamaTahsilatPaneli.tsx`, `DoktorChrome.tsx` |
| 9 | Bulk messages / recall / portal link / hatırlatma / MBYS queue had no way in for her | `DoktorChrome.tsx` (side menu), `components/doktor/SekreterMasa.tsx` (Ana Sayfa shortcuts) |
| 10 | Personel page: "send the link to yourself", no invite renewal, jargon role text | `app/dashboard/doktor/personel/page.tsx`, `app/api/doktor/personel/[id]/route.ts` (`yeniDavet`), `lib/doktor/personelYetki.ts` |
| 11 | MBYS queue: dead "Notu aç" link for staff; asistan/danışman shown as doctor in the UI | `components/doktor/MbysKuyrugu.tsx` |
| 12 | `personelYetki.test` failed on main: `/api/doktor/bildirimler` and `/api/doktor/dikte-sozlugu` were not classified | `lib/doktor/personelYetki.ts` (closed to asistan / danışman; the secretary's behaviour is unchanged) |

Isolation: every route touched still scopes by the practice's `doktorId`. New harness tests (`lib/security/personel-rol-rotalar.test.ts`) prove the following:

- The shared secretary sees A's or B's patient only for the doctor selected.
- A doctor id she does not work for never selects anything.
- A doctor's own session ignores the header.
- B's patient gives 404 on the portal-link, Google-proposal and NVI paths, and nothing is written.
- asistan and hasta danışmanı stay closed where they were.

`lib/doktor/personelKabul.test.ts` covers the acceptance rule. Inventory entries were updated in `lib/security/hastaIzolasyonEnvanteri.ts`.

## (f) Open items

Logged with owners in `docs/OPEN-COMMITMENTS.md` § SEKRETER-DENETIM-2026-11:

- **SEKRETER-01** MBYS night entry (Kaan).
- **SEKRETER-02** WhatsApp replies (Kaan).
- **SEKRETER-03** Notya Klinik staff table (Kaan).
- **SEKRETER-04** waiting-list screen (Kaan).
- **SEKRETER-05** Belgeler upload-only (Kaan).
- **SEKRETER-06** staff guard on doctor settings pages (Claude).
- **SEKRETER-07** live check with a real secretary login (Claude + a secretary).
- **SEKRETER-08** the acceptance takeover still exists on `release/au` and `release/uz`. It is queued and should be carried first (Kaan go).

Test baseline: the full `npm test` has 20 failing tests in 12 groups. They are in pazarlama, sessions/end, Ayşe read tools, KD naming, the arsiv guard and the Turkish-copy rule. All of them fail the same way on a clean export of `origin/main`, and none is in a file this change touches.

Still open from before: MOBIL-PERSONEL-03 (invite e-mail), -05 (per-device login history).

Country status: au, uz → queued (`docs/ULKE-TASIMA-KUYRUGU.md` SEKRETER-DENETIM-2026-11). us, gb, ca, nz → frozen. NVI and MBYS parts are Türkiye-only.

## 2026-11-30 follow-up — Kaan's decisions applied

Kaan approved three things on 2026-11-30. All three are done. MBYS / e-Nabız is Türkiye-only, so item 1–2 is not in the country queue.

### 1. The secretary's MBYS switch (SEKRETER-01, option b) — CLOSED

- **Where:** Ayarlar › Personel (`/dashboard/doktor/personel`). Each **sekreter** row has a checkbox "MBYS bildirimini benim adıma yapabilir". It is off by default. Turning it on asks the doctor to confirm. Asistan and hasta danışmanı rows have no switch, and the server refuses it for them (409). A role change away from sekreter turns it off.
- **Who can change it:** only the doctor of that row (`PATCH /api/doktor/personel/[id] { mbysBildirim }`, `sadeceDoktor`, id AND doktor_id). The secretary cannot change her own switch: the API refuses her (403) and RLS gives her SELECT only on her row.
- **What it opens (switch on):** the full MBYS record for that doctor (identity + muayene + tanılar), the per-item list, "Bildirildi" / "Hata" marks, and "Muayeneyi Bildir" (`/api/doktor/araclar/enabiz/mbys/bildir`). Nothing else changes. Notes, reçete writing, Belgeler and the note screen stay closed as before. The rule is in `lib/enabiz/mbys/yetki.ts` and is read on every request, so turning it off works on the next request.
- **Switch off:** behaviour is exactly as before. She gets the identity part only. She can still use Aktarıldı and Kaydettim on the muayene. Everything new returns 403.
- **Shared secretary:** the switch is per doctor. If doctor A turns it on, that does nothing for doctor B. This is tested.
- **Audit:**
  - Every switch change is written to `personel_rol_gecmisi` (`mbys_yetkisi_degisti`, old/new, who). The direct-change trigger logs it too.
  - Every status change and every bildirim step is written to `mbys_bildirim_gunlugu`. Each row records who did it (`yapan_id`, `yapan_rol`), for which doctor (`doctor_id`), which visit and item, which status, and when. The audit row is written before the status changes; if it cannot be written, the status does not change. No free text and no clinical data go into the trail.
- **The doctor stays responsible:** wherever the status of a sent record is shown, it reads "Dr. X adına, Y tarafından": on each item of the list, on the patient file's MBYS badge, and in the bildirim history.
- **Migration 222** `222_sekreter_mbys_bildirimi` was applied to production `anjayzospuurymjmmtim` on 2026-11-30 and verified. It adds:
  - `personel.mbys_bildirim`
  - `mbys_aktarimlar.kalem` / `hata_notu` / `hata_at` / `yapan_*`, with the unique key changed to (doctor_id, note_id, kalem)
  - `mbys_bildirim_gunlugu.yapan_*` / `kalem` / `durum` and the event `durum_degisti`
  - `personel_rol_gecmisi.eski_mbys` / `yeni_mbys`
  
  RLS stays as it was: staff reach these tables through the API only, and the restrictive hasta_izolasyon policies remain. No production data was changed. Before the migration, `mbys_aktarimlar` and `mbys_bildirim_gunlugu` held 0 rows.

### 2. Günün MBYS listesi — the evening flow

- **Where:**
  - `/doktor-tools/enabiz/mbys`. This is the existing Gün sonu MBYS kuyruğu, extended, not a second system.
  - For a secretary with the switch on: the side-menu item "Günün MBYS listesi" with today's count badge, and an Ana Sayfa card "Bugün bildirilmemiş N MBYS kaydı".
  - For the doctor: e-Nabız › Günün MBYS listesi.
- **What lands there:** every approved visit of the day, with no extra step. Each visit lists its items:
  - **Muayene:** always.
  - **Reçete:** when the note has medicines or a reçete was printed.
  - **Rapor / Epikriz / Görüntüleme / Gebe:** when such a document was registered (BELGE-NO) for that patient that day.
  
  This is the same for all 30 branşlar and 10 Özel Branşlar, because it reads the shared note and document registry.
- **Per item:** a status (Bekliyor / Aktarıldı / Bildirildi / Hata, with an optional short reason for Hata) and who did it, with the time. "Alanları kopyala" shows the field groups in MBYS order, each with a group copy and a field copy:
  - **Muayene:** Hasta Kayıt → Muayene → Tanılar (ICD-10).
  - **Other items:** the e-Nabız masa fields.
  
  The first copy marks the item Aktarıldı. "Bildirildi olarak işaretle" closes it. For the muayene, "MBYS'ye aktar" (browser helper) and "Muayeneyi Bildir" also stay.
- **Page controls:** a date picker (default today), a doctor selector for a shared secretary, and the banner "Bugün bildirilmemiş N kayıt" / "Bugünün bütün kayıtları bildirildi". The doctor sees the same list and statuses.
- **Honest scope:** Notya has no MBYS API. The flow is copy into MBYS, then mark. The server-side adapter is still the stub that reports nothing sent.
- **Isolation:** every read is scoped by `doktorId`. A note, patient or item that belongs to another doctor returns 404, and nothing is written. Tests: `lib/security/sekreter-mbys.test.ts` (13, real route handlers) and `lib/enabiz/mbys/gunlukListe.test.ts` (17, pure rules). Both were added to `npm test`.
- **Performance:**
  - The day list reads notes → sessions → (patients, documents, statuses) in parallel. There is no per-visit query.
  - The badge is the same batched read without decryption, and only a secretary calls it.
  - The patient file gains one state field and no new import.
  - There are no external calls.

### 3. Invite-acceptance fix carried to the country branches (SEKRETER-08) — CLOSED

- release/au `5d8c8fa6` and release/uz `059e7975` now have the fix:
  - `lib/doktor/personelKabul.ts` and its test
  - `app/api/personel/kabul`
  - the hint on the invite page
  
  Each branch kept its own wording.
- Finding: in the au and uz builds only `*.ulke.*` files are routes (`pageExtensions` in next.config.mjs), so this route was not served there. The port keeps the shared code safe. The queue entry is marked carried.

### 4. SEKRETER-09 and SEKRETER-10 (Kaan approved, 2026-11-30) — CLOSED

- **SEKRETER-09:** the switch now also governs the e-Nabız masa. With it off, the secretary sees identity and administrative fields only (T.C., ad soyad, muayene tarihi, tesis kodu, diploma no). The clinical columns are not read for her and there is no technical package; the screen tells her the doctor can open the rest in Ayarlar › Personel. The doctor and a secretary with the switch on are unchanged. Other paths that served note content to the secretary were closed in the same change: the Günün programı briefing (diagnosis, plan and medicine count only for roles that read notes or a secretary with the switch — this also corrects the hasta danışmanı, whose role excludes note content) and `/api/doktor/konsult`, `/api/doktor/not-konsult`, `/api/sessions/ses-yukle` (secretary 403). Already safe: the MBYS list / record / bildir routes (switch-gated), the patient-file visit list and the epikriz / SGK rapor tools (they use the caller's own id), the voice assistant routes (doctor only).
- **SEKRETER-10:** "Önceki günlerden N bildirilmemiş kayıt" over the previous **30 days** with an "En eskisine git" jump, on the list banner, the menu badge (one number: today + earlier) and the Ana Sayfa card — for the doctor and for a secretary with the switch on. One batched read per request (notes by `idx_notes_doctor_id`, then sessions, then patients / documents / statuses in parallel); EXPLAIN on production shows an Index Scan.
- Tests: `lib/security/sekreter-mbys.test.ts` 20/20 (masa switch off / on / doctor, A↔B, Günün programı, closed consult and audio routes, earlier-days count with the 30-day bound and the oldest day), `lib/enabiz/mbys/gunlukListe.test.ts`, `lib/doktor/personelYetki.test.ts`.

### Open after this follow-up

- **SEKRETER-11:** live check with a real secretary (Claude + a secretary).
- **SEKRETER-12:** the secretary's patient-file read (chronic diseases, allergies, medicines) is not governed by the switch (Kaan).
- **SEKRETER-13:** visits older than 30 days are outside the reminder (Claude, revisit if needed).
