import { createHmac } from 'crypto';
import type { NextRequest } from 'next/server';
import { pratikOturum } from '@/lib/doktor/pratikOturum';
import { createClient } from '@supabase/supabase-js';
import { generatePortalPin, hashPortalPin, isValidPortalPin } from '@/lib/portal/pinAuth';
import { arsivsizIlaclar, arsivsizNotlar, arsivsizSeanslar } from '@/lib/doktor/arsiv';

export const dynamic = 'force-dynamic';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } }
);

export type PortalPaylasimOzeti = {
  /** Visits the patient will see = sessions whose note is approved. */
  onayliZiyaret: number;
  /** Notes written but never approved — invisible to the patient. */
  onaysizNot: number;
  aktifIlac: number;
  /** NOTYA-RECETE-01: nottan aktarıldı, hekim kararı bekliyor — hastaya görünmez. */
  bekleyenRecete: number;
  labSonuc: number;
  goruntuleme: number;
  /** True when the patient would open the portal and find every section empty. */
  portalBos: boolean;
  /** Doctor-facing warning, or null when there is nothing to flag. */
  uyari: string | null;
};

/** What will this patient actually see when they open the portal? */
async function portalPaylasimOzeti(patientId: string, doctorId: string): Promise<PortalPaylasimOzeti> {
  // HASTA-IZOLASYON-01: counted exactly as the portal reads — patient AND linked doctor.
  // NOTYA-ARSIV-01: arşivlenmiş muayene portalda görünmediği için burada da sayılmaz.
  const { data: sessions } = await arsivsizSeanslar(supabase, 'id')
    .eq('patient_id', patientId)
    .eq('doctor_id', doctorId)
    .limit(200);
  const sessionIds = ((sessions || []) as { id: string }[]).map((s) => s.id);

  let onayliZiyaret = 0;
  let onaysizNot = 0;
  if (sessionIds.length) {
    const { data: notes } = await arsivsizNotlar(supabase, 'session_id, approved_at')
      .in('session_id', sessionIds)
      .eq('doctor_id', doctorId);
    const approvedSessions = new Set<string>();
    for (const n of notes || []) {
      if (n.approved_at) approvedSessions.add(String(n.session_id));
      else onaysizNot += 1;
    }
    onayliZiyaret = approvedSessions.size;
  }

  const countFor = async (table: string, extra?: (q: any) => any) => {
    const base = supabase.from(table).select('id', { count: 'exact', head: true }).eq('patient_id', patientId).eq('doctor_id', doctorId);
    const { count } = await (extra ? extra(base) : base);
    return count ?? 0;
  };
  // NOTYA-ARSIV-02: portal arşivlenmiş muayenenin ilaçlarını göstermez — sayım da göstermez.
  const ilacSay = async (extra: (q: any) => any) => {
    const { count } = await extra(arsivsizIlaclar(supabase, 'id', { count: 'exact', head: true }).eq('patient_id', patientId).eq('doctor_id', doctorId));
    return count ?? 0;
  };

  // Hastanın gerçekten göreceği ilaç sayısı: yalnızca hekimin onayladığı aktif
  // satırlar. 'beklemede' olanlar nottan aktarılmıştır ve portalda çıkmaz.
  const aktifIlac = await ilacSay((q) =>
    q.eq('aktif', true).eq('onay_durumu', 'onayli')
  );
  const bekleyenRecete = await ilacSay((q) => q.eq('onay_durumu', 'beklemede'));
  const labSonuc = await countFor('hasta_lab_sonuclari');
  const goruntuleme = await countFor('hasta_goruntulemeler');

  const portalBos = onayliZiyaret === 0 && aktifIlac === 0 && labSonuc === 0 && goruntuleme === 0;

  let uyari: string | null = null;
  if (onaysizNot > 0 && onayliZiyaret === 0) {
    uyari = `Bu hastanın ${onaysizNot} notu onaylanmamış. Portal yalnızca ONAYLANMIŞ notları paylaşır — hasta linki açtığında hiçbir ziyaret göremeyecek. Notları onaylayın, sonra linki paylaşın.`;
  } else if (onaysizNot > 0) {
    uyari = `${onaysizNot} not onaylanmamış ve hastaya görünmeyecek. Hasta ${onayliZiyaret} ziyaret görecek.`;
  } else if (portalBos) {
    uyari =
      'Bu hastada paylaşılacak veri yok (onaylı ziyaret, aktif ilaç, lab veya görüntüleme). Hasta boş bir portal görecek.';
  }

  if (bekleyenRecete > 0) {
    const receteUyarisi = `${bekleyenRecete} reçete nottan aktarıldı ve kararınızı bekliyor — karar verilene kadar hastanın İlaçlarım bölümünde görünmez. Hasta dosyasındaki "Nottan gelen reçeteler" bölümünden onaylayın.`;
    uyari = uyari ? `${uyari} ${receteUyarisi}` : receteUyarisi;
  }

  return { onayliZiyaret, onaysizNot, aktifIlac, bekleyenRecete, labSonuc, goruntuleme, portalBos, uyari };
}

export async function POST(request: NextRequest) {
  try {
    // SEKRETER-DENETIM-2026-11: a secretary / patient liaison ('portal.baglanti') mints the link for her doctor's patient,
    // exactly as the intake message already does (lib/portal/girisUret.ts). Everything below is scoped by the PRACTICE id.
    const oturum = await pratikOturum(request as NextRequest);
    if ('hata' in oturum) return oturum.hata;
    const user = { id: oturum.doktorId };

    const body = await request.json().catch(() => ({}));
    const hastaId = String((body as { hastaId?: string }).hastaId || '');
    const customPin = String((body as { pin?: string }).pin || '').trim();

    if (!hastaId) {
      return Response.json(
        { hata: 'Hasta ID gereklidir.' },
        { status: 400 }
      );
    }

    if (customPin && !isValidPortalPin(customPin)) {
      return Response.json(
        { hata: 'PIN 6 haneli rakam olmalıdır.' },
        { status: 400 }
      );
    }

    const { data: patient, error: patientError } = await supabase
      .from('patients')
      .select('id')
      .eq('id', hastaId)
      .eq('doctor_id', user.id)
      .maybeSingle();

    if (patientError || !patient) {
      return Response.json(
        { hata: 'Hasta bulunamadı veya bu hastaya erişim yok.' },
        { status: 404 }
      );
    }

    const secret = process.env.PORTAL_TOKEN_SECRET;
    if (!secret) {
      return Response.json(
        { hata: 'Portal yapılandırılmamış.' },
        { status: 500 }
      );
    }

    const plainPin = customPin || generatePortalPin();
    let pinHash: string;
    try {
      pinHash = hashPortalPin(plainPin);
    } catch {
      return Response.json(
        { hata: 'Portal yapılandırılmamış.' },
        { status: 500 }
      );
    }

    const timestamp = Date.now();
    const hmac = createHmac('sha256', secret)
      .update(`${hastaId}${user.id}${timestamp}`)
      .digest('hex');

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const createdAt = new Date().toISOString();

    const { error: upsertError } = await supabase
      .from('hasta_portal_tokens')
      .upsert({
        token_hash: hmac,
        doctor_id: user.id,
        patient_id: hastaId,
        expires_at: expiresAt,
        created_at: createdAt,
        pin_hash: pinHash,
      }, {
        onConflict: 'token_hash'
      });

    if (upsertError) {
      return Response.json(
        { hata: 'Portal tokenı oluşturulamadı.' },
        { status: 500 }
      );
    }

    const portalUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://www.notya.io'}/portal/hasta/${hmac}`;

    // QA 2026-09-08: the portal only shares notes with approved_at set, so a
    // patient with unapproved notes opens a completely empty portal and the
    // doctor has no way to know. Report what this patient will actually see.
    const paylasim = await portalPaylasimOzeti(hastaId, user.id);

    return Response.json({
      portalUrl,
      pin: plainPin,
      expiresAt,
      note: 'PIN yalnızca bir kez gösterilir. Hastaya link ile birlikte iletin.',
      paylasim,
    });
  } catch (err) {
    return Response.json(
      { hata: 'Beklenmeyen bir hata oluştu.' },
      { status: 500 }
    );
  }
}
