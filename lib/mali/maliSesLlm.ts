/**
 * NOTYA-DERYA-SES-BEYIN-01 (Kaan FOUNDER VOICE-LOCK GO, 2026-12-08) — Derya'nın (mali müşavir) sesli
 * Custom-LLM ucu. Ayşe'nin ses beynini (lib/asistan/sesLlm.ts) BİREBİR taklit eder ama MALI beyne
 * (maliPersonaEngine + lib/mali/derya/beyin + mali bilgi/yardım KB) yönlendirir — Ayşe'nin KLİNİK beynine
 * (ayseCevapla) DEĞİL. Ayşe'nin yolu hiç çağrılmaz, hiç değişmez.
 *
 * Mimari (Ayşe ile aynı): ElevenLabs mali Derya ajanı LLM olarak bu ucu çağırır (OpenAI Chat Completions
 * uyumlu, text/event-stream). Beyin burada; konuşmanın SON müşavir cümlesi mali beyne gider.
 *
 * Güvenlik: iki kilit (lib/asistan/sesJetonu.ts, Ayşe ile ORTAK) — sunucu sırrı başlığı (NOTYA_SES_LLM_SECRET)
 * VE imzalı konuşma jetonu (elevenlabs_extra_body.notya_jeton). Müşavir, oturum, mükellef YALNIZ jetondan
 * okunur. Jeton şeması Ayşe ile aynı: d=müşavir (users.id), o=mali_sessions.id, s='mali_musavirlik',
 * p=mükellef (mali_musteriler.id), pe=persona, c=çağrı anahtarı.
 *
 * NOTYA-AYSE-SES-GERI-01 paritesi (Derya için): net bir uygulama/nasıl sorusu → YALNIZ mali yardım KB'sinden
 * temellendirilmiş cevap (ekran/yol uydurma yok); uygulama geri bildirimi → sabit sesli onay
 * (GERI_BILDIRIM_ACK "Not aldım. Teşekkür ederim.") ve gözlemci (istemci tarafı) iletir; diğer her şey →
 * Derya'nın normal mali cevabı, değişmeden. PHI/KVKK: mükellef/müvekkil verisi Telegram'a GÖNDERİLMEZ
 * (geri bildirim yazımı + Telegram istemci gözlemcisinde, kendi sanitizer'ıyla — bu uç yalnız konuşur).
 *
 * Günlüğe mali/mükellef içerik yazılmaz — yalnız hata türü. Her akış `data: [DONE]` ile biter.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import { sesJetonuDogrula, sesSirriGecerliMi } from '@/lib/asistan/sesJetonu'
// Ayşe ses beyninden dışa verilen, ALANA-NÖTR yardımcılar (kilitli dosya düzenlenmez — yalnız import).
import { sonDoktorCumlesi, sonAracMetni, vedaMi, SES_TAMPON, SESLENEBILIR } from '@/lib/asistan/sesLlm'
import { SesYayKapisi, sesEtiketTemizle } from '@/lib/asistan/sesYay'
import { elevenMetni } from '@/lib/asistan/elevenMetni'
import { sesOnKapisi } from '@/lib/asistan/sesTurKapisi'
import { sesTuruKarsila, elTurNo, elSonAsistan, type SesTurKaydi } from '@/lib/asistan/sesTurYoneticisi'
import { asistaniKapatMi } from '@/lib/asistan/uyandirSoz'
import { aiAkis, iptalMi } from '@/lib/ai/cagir'
import { gecmisiKirp } from '@/lib/ai/modeller'
// MALI beyin (fork değil): persona + paylaşılan Ayşe hafıza/meslektaş bloğu, mali domaine enjekte.
import { MALI_PERSONAS, getMaliPersona, type MaliPersona } from '@/lib/mali/maliPersonaEngine'
import { DERYA_UZMAN_KURALLARI, deryaBeyinBlogu } from '@/lib/mali/derya/beyin'
import { maliYardimNiyeti, maliNavRehberBlogu } from '@/lib/mali/derya/rehber'
import { yardimCevapla } from '@/lib/asistan/yardim/yardimCevapla'
import { feedbackSinifla } from '@/lib/mali/feedback/siniflandir'
import { GERI_BILDIRIM_ACK } from '@/lib/asistan/geriBildirim/sabit'
import { hafizaYukle, seansIsle, type HafizaOzeti } from '@/lib/doktor/hafiza'

const getSupabase = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } }
)

/** The voice turn never runs longer than this; the screen answer is not bound by it. */
const SES_BEKCI_MS = 22_000
/** No spoken content yet after this long → ONE neutral holding sentence (well inside ElevenLabs' 10 s cascade). */
const ILK_SOZ_BEKCI_MS = 7_000
/** Native, no time-promise, no clinical "Hocam" (mali hitap = "… Bey/Hanım"). */
const ILK_SOZ_BEKLETME = 'Hemen bakıyorum.'

/** Background work after the stream (Vercel freezes the function otherwise). Tracked so tests can await it. */
const arkaIsler = new Set<Promise<unknown>>()
function arkaPlandaSurdur(p: Promise<unknown>): void {
  const izli = p.catch(() => {}).finally(() => { arkaIsler.delete(izli) })
  arkaIsler.add(izli)
  try {
    const mod = require('@vercel/functions') as { waitUntil?: (x: Promise<unknown>) => void }
    if (mod.waitUntil) mod.waitUntil(izli)
  } catch { /* yerel çalışma: söz zaten sürer */ }
}
/** Test helper: every background write of finished turns has settled. */
export async function maliSesArkaPlaniBekle(): Promise<void> {
  while (arkaIsler.size) await Promise.allSettled([...arkaIsler])
}

type ElMesaj = { role?: string; content?: unknown }
type ElArac = { type?: string; function?: { name?: string }; name?: string }

function aracVarMi(araclar: unknown, ad: string): boolean {
  return Array.isArray(araclar) && (araclar as ElArac[]).some((a) => (a?.function?.name || a?.name) === ad)
}

/** Mali SESLİ sistem promptu (JSON DEĞİL — düz, konuşulan Türkçe). sabit=kimlik+kurallar (önbellekli),
 *  degisken=hafıza+aktif mükellef. Kaynak bloklar maliPersonaEngine/beyin'den (fork yok). */
export function deryaSesPromptParcalari(
  persona: MaliPersona,
  prefs: { sessionsCompleted?: number } | null,
  musteri: Record<string, unknown> | null,
  musavir: { id: string; name: string } | null,
  beyin: HafizaOzeti | null,
): { sabit: string; degisken: string } {
  const addr = musavir?.name ? `${musavir.name.split(' ')[0]} Bey/Hanım` : 'Müşavirim'
  let s = `Kimliğin: Sen ${persona.name} — ${persona.title}. ${persona.oda}, ${persona.yil} yıl deneyim. ŞU AN SESLİ görüşmedesin.`
  s += `\nKişilik: ${persona.personality}`
  s += `\nBağlı mevzuat: ${persona.mevzuat.join(', ')}`
  s += `\nMutlak kurallar:`
  s += `\n- ${addr} diye hitap et.`
  for (const r of DERYA_UZMAN_KURALLARI) s += `\n- ${r}`
  // SESLİ konuşma kuralları (Ayşe ses yolundaki ruhla birebir — ama mali hitap/sözcükler):
  s += `\n- SESLİ konuşuyorsun: kısa, doğal, akıcı cümleler kur. Madde işareti, markdown, başlık, emoji ya da JSON / "speech"/"action" gibi teknik biçim ASLA kullanma — yalnızca konuş.`
  s += `\n- Uzun bir listeyi veya tabloyu sesli dökme; "ekranınıza yazdım" de ve en fazla iki-üç maddeyle özetle.`
  s += `\n- Cevabın kısa olsun; müşavir daha fazlasını isterse açarsın.`
  // Grounding (NOTYA-AYSE-SES-GERI-01 paritesi): gerçek menü/rotalar + "uydurma" kuralı.
  const sabit = `${s}\n${maliNavRehberBlogu()}`
  let d = ''
  const bb = deryaBeyinBlogu(beyin)
  if (bb) d += `\n${bb}\n`
  if (musteri) d += `\n=== AKTİF MÜKELLEF === ${JSON.stringify(musteri)}`
  return { sabit, degisken: d }
}

/** Müşavir bağlamını (prefs + aktif mükellef + hafıza + oturum geçmişi) jetondan yükler. En iyi gayret. */
async function maliBaglamYukle(sb: ReturnType<typeof getSupabase>, J: { d: string; o: string; p: string | null }) {
  const [userR, prefsR, musteriR, sessionR] = await Promise.all([
    sb.from('users').select('id,full_name').eq('id', J.d).maybeSingle(),
    sb.from('mali_preferences').select('*').eq('musavir_id', J.d).maybeSingle(),
    J.p ? sb.from('mali_musteriler').select('*').eq('id', J.p).eq('musavir_id', J.d).maybeSingle() : Promise.resolve({ data: null }),
    sb.from('mali_sessions').select('id,messages').eq('id', J.o).eq('musavir_id', J.d).maybeSingle(),
  ])
  let beyin: HafizaOzeti | null = null
  try { beyin = await hafizaYukle(sb as never, J.d) } catch { beyin = null }
  const u = (userR as { data?: { id?: string; full_name?: string } }).data || null
  const m = (musteriR as { data?: Record<string, unknown> | null }).data || null
  const musteri = m
    ? { sirketAdi: m.sirket_adi, vergiNo: m.vergi_no, yetkiliKisi: m.yetkili_kisi, faaliyetAlani: m.faaliyet_alani, sirketTuru: m.sirket_turu }
    : null
  const session = (sessionR as { data?: { id?: string; messages?: unknown } }).data || null
  const gecmis = Array.isArray(session?.messages) ? (session!.messages as { role: 'user' | 'assistant'; content: string }[]) : []
  return {
    musavir: u ? { id: String(u.id ?? J.d), name: String(u.full_name ?? '') } : { id: J.d, name: '' },
    prefs: (prefsR as { data?: { sessionsCompleted?: number } | null }).data || null,
    musteri,
    beyin,
    sessionId: session?.id || J.o,
    gecmis,
  }
}

export async function maliSesLlmPost(req: NextRequest): Promise<Response> {
  if (!sesSirriGecerliMi(req.headers)) return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  const govde = (await req.json().catch(() => null)) as { messages?: unknown; tools?: unknown; model?: string; elevenlabs_extra_body?: Record<string, unknown> } | null
  if (!govde) return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 })
  const jetonHam = sesJetonuDogrula(govde.elevenlabs_extra_body?.notya_jeton)
  if (!jetonHam) return NextResponse.json({ error: 'Geçersiz konuşma jetonu' }, { status: 401 })
  /** Non-null in every async closure below (the guard above already returned otherwise). */
  const J = jetonHam

  const ilkMesaj = sonDoktorCumlesi(govde.messages)
  const turNo = elTurNo(govde.messages)
  const cagri = J.c || `o:${J.o}`
  const kimlik = `chatcmpl-${randomUUID()}`
  const olusturma = Math.floor(Date.now() / 1000)
  const model = String(govde.model || 'notya-derya')
  const enc = new TextEncoder()
  const skipVar = aracVarMi(govde.tools, 'skip_turn')
  let kayit: SesTurKaydi | null = null

  const akis = new ReadableStream<Uint8Array>({
    async start(controller) {
      let ilk = true
      let kapali = false
      let icerikGitti = false
      let aracGitti = false
      const gonder = (nesne: unknown) => {
        if (kapali) return
        try { controller.enqueue(enc.encode(`data: ${JSON.stringify(nesne)}\n\n`)) } catch { kapali = true }
      }
      const parca = (delta: Record<string, unknown>, bitis: string | null = null) => {
        if (typeof delta.content === 'string') {
          if (!delta.content || !SESLENEBILIR.test(delta.content) || kayit?.iptalEdildi) {
            const { content: _c, ...geri } = delta
            if (!Object.keys(geri).length && !bitis) return
            delta = geri
          } else {
            icerikGitti = true
            kayit?.yay(delta.content)
          }
        }
        gonder({
          id: kimlik, object: 'chat.completion.chunk', created: olusturma, model,
          choices: [{ index: 0, delta: ilk ? { role: 'assistant', ...delta } : delta, finish_reason: bitis }],
        })
        ilk = false
      }
      const hamYay = (t: string) => parca({ content: t })
      const kapi = new SesYayKapisi((t) => { if (t) parca({ content: t }) })
      const yaz = (t: string, hemen = false) => kapi.ekle(t, hemen)
      let cevapSoylendi = false
      let turKapandi = false
      const cevapYaz = (t: string) => {
        const temiz = sesEtiketTemizle(t)
        if (!temiz.trim()) return
        const okunus = elevenMetni(temiz, {})
        if (!okunus.trim()) return
        cevapSoylendi = true
        yaz(okunus.endsWith(' ') ? okunus : `${okunus} `)
      }
      /** This turn needs no answer — ElevenLabs stays silent and keeps listening. */
      const atla = (neden: string) => {
        if (skipVar) {
          parca({ tool_calls: [{ index: 0, id: `call_${randomUUID().slice(0, 8)}`, type: 'function', function: { name: 'skip_turn', arguments: JSON.stringify({ reason: neden }) } }] })
          aracGitti = true
          bitis = 'tool_calls'
        }
      }
      let bitis = 'stop'
      let mesaj = ilkMesaj
      try {
        parca({}) // SSE açılır: role chunk ilk bayt, milisaniyeler içinde.
        const aracSonucu = !mesaj ? sonAracMetni(govde.messages) : null
        if (aracSonucu) {
          cevapYaz(aracSonucu)
        } else if (!mesaj) {
          atla('bos')
        } else if ((asistaniKapatMi(mesaj) || vedaMi(mesaj)) && aracVarMi(govde.tools, 'end_call')) {
          yaz('Görüşmek üzere, iyi çalışmalar.', true)
          parca({ tool_calls: [{ index: 0, id: `call_${randomUUID().slice(0, 8)}`, type: 'function', function: { name: 'end_call', arguments: JSON.stringify({ reason: 'Müşavir görüşmeyi bitirdi.' }) } }] })
          aracGitti = true
          bitis = 'tool_calls'
        } else {
          // Pause / filler / scrap / Derya's own echo — judged against ElevenLabs' own history, no DB (SES-OMURGA-V2 C).
          const on = sesOnKapisi(mesaj, elSonAsistan(govde.messages))
          if (on) {
            atla(on.neden)
          } else {
            // One utterance → one brain, latest wins (SES-OMURGA-V2 A).
            const k = sesTuruKarsila({ cagri, turNo, mesaj })
            if (k.karar === 'kopya') {
              await k.kayit.paylas(hamYay)
              if (!icerikGitti) atla('kopya')
            } else {
              kayit = k.kayit
              mesaj = k.metin
              await beyin(mesaj)
            }
          }
        }
      } catch (e) {
        if (!iptalMi(e)) {
          console.error('[mali-ses-llm]', e instanceof Error ? e.name : 'hata')
          if (!kayit?.iptalEdildi) cevapYaz('Şu an bir sorun oldu, bir daha söyler misiniz?')
        }
      }
      kapi.bitir()
      if (!icerikGitti && !aracGitti) {
        // Never whitespace-only: the documented buffer chunk (carries no letter → not via the guard).
        gonder({ id: kimlik, object: 'chat.completion.chunk', created: olusturma, model, choices: [{ index: 0, delta: ilk ? { role: 'assistant', content: SES_TAMPON } : { content: SES_TAMPON }, finish_reason: null }] })
        ilk = false
      }
      parca({}, bitis)
      if (!kapali) {
        try { controller.enqueue(enc.encode('data: [DONE]\n\n')); controller.close() } catch { /* bağlantı kapandı */ }
      }
      kayit?.bitir()

      /** The brain path: context → grounding/ack gate → mali expert answer (streamed). */
      async function beyin(m: string): Promise<void> {
        const supabase = getSupabase()
        // Holding sentence well inside ElevenLabs' cascade timeout, whatever the model does.
        const ilkSozBekci = setTimeout(() => {
          if (!cevapSoylendi && !turKapandi && !kapali && !kayit?.iptalEdildi) cevapYaz(ILK_SOZ_BEKLETME)
        }, ILK_SOZ_BEKCI_MS)
        try {
          // (1) Net uygulama/nasıl sorusu → YALNIZ mali yardım KB'sinden temellendirilmiş cevap (ekran/yol uydurma yok).
          if (maliYardimNiyeti({ mesaj: m }) === 'yardim') {
            const yardim = await yardimCevapla({ supabase, doktorId: J.d, mesaj: m, meslek: 'mali_musavirlik', specialty: null, asistanSessionId: J.o }).catch(() => null)
            const soz = yardim ? String((yardim.veri as { speech?: unknown }).speech || '').trim() : ''
            if (soz) { cevapYaz(soz); oturumaYaz(supabase, m, soz); return }
          }
          // (2) Uygulama geri bildirimi → sabit sesli onay (uydurulmuş adım DEĞİL). İstemci gözlemcisi yazar + Telegram'a iletir.
          if (feedbackSinifla(m).feedback) {
            cevapYaz(GERI_BILDIRIM_ACK); oturumaYaz(supabase, m, GERI_BILDIRIM_ACK); return
          }
          // (3) Normal mali cevap — MALI beyin, akışlı (Ayşe'nin aiAkis'iyle aynı taşıma; mali prompt).
          const b = await maliBaglamYukle(supabase, J).catch(() => null)
          const persona = MALI_PERSONAS[getMaliPersona()]
          const { sabit, degisken } = deryaSesPromptParcalari(persona, b?.prefs ?? null, b?.musteri ?? null, b?.musavir ?? null, b?.beyin ?? null)
          const gecmis = gecmisiKirp((b?.gecmis ?? []) as { role: 'user' | 'assistant'; content: string }[])
          let buf = ''
          const yut = (soz: string) => { // cümle sonu geldikçe söyle (eleven normalizasyonu parça başına bozulmasın).
            if (kayit?.iptalEdildi) return
            buf += soz
            for (let eslesme = buf.match(/^[\s\S]*?[.!?…]["')\]]?\s/); eslesme; eslesme = buf.match(/^[\s\S]*?[.!?…]["')\]]?\s/)) {
              cevapYaz(eslesme[0]); buf = buf.slice(eslesme[0].length)
            }
          }
          const sonucSozu = aiAkis({
            gorev: 'sohbet-uzman', doctorId: J.d,
            system: [{ metin: sabit, onbellek: true }, { metin: degisken }],
            messages: gecmis.concat([{ role: 'user', content: m }]),
            iptal: kayit?.iptal.signal, oturumKimligi: cagri,
          }, yut).then((yanit) => {
            if (kayit?.iptalEdildi) return ''
            if (buf.trim()) { cevapYaz(buf); buf = '' }
            // Birleşik tam metin (oturum geçmişine düz yazı — JSON değil).
            const bloklar = Array.isArray((yanit as { content?: unknown }).content) ? ((yanit as { content: { type?: string; text?: string }[] }).content) : []
            return bloklar.filter((c) => c?.type === 'text').map((c) => String(c.text ?? '')).join('').trim()
          }).catch((e) => {
            if (iptalMi(e) || kayit?.iptalEdildi) return ''
            console.error('[mali-ses-llm/beyin]', e instanceof Error ? e.name : 'hata')
            if (!cevapSoylendi && !turKapandi) cevapYaz('Şu an cevap veremedim, bir daha söyler misiniz?')
            return ''
          })
          const bekci = new Promise<'bekci'>((r) => setTimeout(() => r('bekci'), SES_BEKCI_MS))
          const iptalP = new Promise<'iptal'>((r) => { const s = kayit?.iptal.signal; if (s) s.addEventListener('abort', () => r('iptal'), { once: true }) })
          const kim = await Promise.race([sonucSozu.then(() => 'bitti' as const), bekci, iptalP])
          if (kim === 'bitti') {
            const tam = await sonucSozu
            if (tam) oturumaYaz(supabase, m, tam)
          } else {
            if (kim === 'bekci' && !cevapSoylendi) cevapYaz('İnceliyorum, cevabı ekranınıza yazıyorum.')
            kapi.bitir()
            turKapandi = true
            if (kim !== 'iptal') arkaPlandaSurdur(sonucSozu.then((tam) => { if (tam) oturumaYaz(supabase, m, tam) }))
          }
        } finally {
          clearTimeout(ilkSozBekci)
        }
      }

      /** Oturum geçmişi + meslektaş/hafıza seans işleme (en iyi gayret; konuşmayı asla bloklamaz). KVKK: yalnız metin. */
      function oturumaYaz(supabase: ReturnType<typeof getSupabase>, soru: string, cevap: string): void {
        arkaPlandaSurdur((async () => {
          try {
            const { data } = await supabase.from('mali_sessions').select('messages').eq('id', J.o).eq('musavir_id', J.d).maybeSingle()
            const eski = Array.isArray((data as { messages?: unknown } | null)?.messages) ? (data as { messages: unknown[] }).messages : []
            await supabase.from('mali_sessions').update({ messages: [...eski, { role: 'user', content: soru }, { role: 'assistant', content: cevap }] }).eq('id', J.o).eq('musavir_id', J.d)
          } catch { /* devamlılık en iyi çaba */ }
          try { await seansIsle(supabase as never, J.d, 'sohbet') } catch { /* hafıza en iyi çaba */ }
        })())
      }
    },
  })

  return new Response(akis, {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' },
  })
}
