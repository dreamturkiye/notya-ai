import { NextRequest, NextResponse } from 'next/server';
import { icd10Ara } from '@/lib/doktor/icd10Katalog';

export const dynamic = 'force-dynamic';

async function authCheck(request: NextRequest): Promise<boolean> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return false;

  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, { global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } }
  );
  const { data: { user }, error } = await supabase.auth.getUser(token);
  return !error && !!user;
}

export async function POST(request: NextRequest) {
  try {
    const isAuthenticated = await authCheck(request);
    if (!isAuthenticated) {
      return NextResponse.json(
        { hata: 'Yetkilendirme başarısız. Lütfen giriş yapın.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { query } = body;

    if (!query || typeof query !== 'string' || query.trim().length < 2) {
      return NextResponse.json(
        { hata: 'Geçerli bir tanı sorgusu gönderilmelidir.' },
        { status: 400 }
      );
    }

    // ICD-ILK-REVIZYON-01: arama mantığı lib/doktor/icd10Katalog.ts'e taşındı — aynı katalog
    // Doktor Araçları, not revizyon ekranı ve Ayşe `icd_ekle` eylemi tarafından paylaşılır.
    const sonuclar = await icd10Ara(query);

    const mapped = sonuclar.map((s) => ({ code: s.kod, turkish: s.turkceAciklama, english: s.ingilizceAciklama, chapter: s.bolum, confidence: s.guven, kod: s.kod, turkceAciklama: s.turkceAciklama })); return NextResponse.json({ results: mapped, sonuclar }, { status: 200 });

  } catch (error) {
    console.error('ICD-10 API hatası:', error);
    return NextResponse.json(
      { hata: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
