/**
 * NOTYA-ASISTAN-GERI-01 (Kaan, 2026-12-08) — konuşma içi otomatik geri bildirim: ortak sabitler.
 *
 * Doktor (Ayşe) ve mali (Derya) asistanları, kullanıcı "A" butonuyla konuşurken (SES veya YAZI) bir
 * uygulama geri bildirimi söylediğinde bunu OTOMATİK yakalar; ayrı "Geri bildirim" butonu yoktur.
 * Yakalandığında kullanıcıya tam olarak bu metin gösterilir (asistanın kendi cevabı DEĞİŞTİRİLMEDEN).
 *
 * Pure — next/server importu yok; hem istemci hem sunucu güvenle import eder.
 */

/** Geri bildirim yakalandığında kullanıcıya gösterilecek TEK onay metni (Kaan, birebir). */
export const GERI_BILDIRIM_ACK = 'Not aldım. Teşekkür ederim.'
