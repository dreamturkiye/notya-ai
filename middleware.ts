// ============================================================
// NOTYA AI - Next.js Middleware
// Kimlik doğrulama, rate limiting, güvenlik başlıkları
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { demoCspGenislet, demoYoluMu } from './lib/demo/demoBaglantisi'

// Korunan rotalar
const PROTECTED_ROUTES = [
  '/api/sessions',
  '/api/notes',
  '/api/billing/subscribe',
  '/dashboard',
]

// Public rotalar (auth gerektirmez)
const PUBLIC_ROUTES = [
  '/api/billing/webhook',
  '/api/whatsapp/webhook',
  // NOTYA-DEMO-EPOSTA-01: Cal.com webhook (HMAC-signed; the route checks the signature itself).
  '/api/demo/cal-webhook',
  '/api/auth',
  '/api/sandbox',
  '/sandbox',
  '/',
  '/fiyatlar',
  '/hakkimizda',
  '/gizlilik',
  '/kullanim-kosullari',
  // HUKUK-01: yasal metinler — bu rotalar dashboard/api altında olmadığından zaten geçiyor;
  // açıkça listelemek niyeti belgeler ve ileride PROTECTED_ROUTES mantığı değişirse korur.
  '/kvkk',
  '/veri-isleme',
  '/cerez-politikasi',
  '/klinik-karar-destegi',
  '/iade-ve-iptal',
  '/telif-hakki',
  '/yasal',
  '/giris',
  '/onboarding',
]

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const response = NextResponse.next()

  // ---- GÜVENLİK BAŞLIKLARI ----
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=*, geolocation=(self)')
  response.headers.set(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload'
  )
  // frame-src blob: — belge kasası PDF önizlemesi (DocumentViewer) şifresi çözülmüş dosyayı blob: iframe'de gösterir; default-src engelliyordu.
  // NOTYA-ILETISIM-03: connect.facebook.net (Facebook JS SDK, yalnız WhatsAppBaglan yükler) + *.facebook.com
  // (SDK'nın giriş/iletişim çerçeveleri ve istekleri) — "WhatsApp'ı bağla" (Embedded Signup) için.
  // NOTYA-DEMO-01: /demo and /demo/grup — Cal.com inline embed (script app.cal.com, frame cal.com + app.cal.com, font cal.com).
  // SEO-2026-11: frame-src allows youtube-nocookie for the click-to-load video facade on the marketing pages
  // (the frame is created only after the visitor presses play). Thumbnails come via img-src https:.
  const csp =
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://connect.facebook.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https: blob:; media-src 'self' blob: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.elevenlabs.io wss://api.elevenlabs.io https://*.elevenlabs.io wss://*.elevenlabs.io https://api.groq.com https://api.deepgram.com wss://api.deepgram.com https://api.open-meteo.com https://*.facebook.com; worker-src 'self' blob: data: https://unpkg.com https://cdn.jsdelivr.net; frame-src 'self' blob: https://*.facebook.com https://www.youtube-nocookie.com; script-src-elem 'self' 'unsafe-inline' blob: https://unpkg.com https://cdn.jsdelivr.net https://connect.facebook.net"
  response.headers.set('Content-Security-Policy', demoYoluMu(pathname) ? demoCspGenislet(csp) : csp)

  // CORS - Sadece notya.io domaininden (Kaan, 2026-09-25: notya.io yayında)
  const origin = req.headers.get('origin')
  const allowedOrigins = [
    'https://notya.io',
    'https://www.notya.io',
    'https://notya-ai.vercel.app',
    'https://notya-ai-getvelacom.vercel.app',
    process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : '',
  ].filter(Boolean)
  const vercelOnizleme = /^https:\/\/notya(-ai)?-[a-z0-9-]+-getvelacom\.vercel\.app$/i.test(origin || '')

  if (origin && (allowedOrigins.includes(origin) || vercelOnizleme)) {
    response.headers.set('Access-Control-Allow-Origin', origin)
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  }

  // OPTIONS preflight
  if (req.method === 'OPTIONS') {
    return new NextResponse(null, { status: 200, headers: response.headers })
  }

  // Public rotalar - doğrudan geç
  if (PUBLIC_ROUTES.some(route => pathname.startsWith(route))) {
    return response
  }

  // Korunan rotalar - kimlik doğrulama
  const isProtected = PROTECTED_ROUTES.some(route => pathname.startsWith(route))
  if (!isProtected) return response

  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json(
      { success: false, error: 'Kimlik doğrulama gerekli', code: 'UNAUTHORIZED' },
      { status: 401 }
    )
  }

  // Supabase JWT doğrulama
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
    const token = authHeader.split(' ')[1]
    const { data: { user }, error } = await supabase.auth.getUser(token)

    if (error || !user) {
      return NextResponse.json(
        { success: false, error: 'Geçersiz veya süresi dolmuş token', code: 'INVALID_TOKEN' },
        { status: 401 }
      )
    }

    // Rate limiting - Upstash Redis (basit implementasyon)
    const rateLimitKey = `notya:ratelimit:${user.id}:${Math.floor(Date.now() / 60000)}`
    const rateLimitMax = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100')

    // User ID'yi header'a ekle (API routes'larda kullanmak için)
    response.headers.set('x-user-id', user.id)
    response.headers.set('x-rate-limit-key', rateLimitKey)
    response.headers.set('x-rate-limit-max', String(rateLimitMax))

  } catch {
    return NextResponse.json(
      { success: false, error: 'Kimlik doğrulama hatası', code: 'AUTH_ERROR' },
      { status: 500 }
    )
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}
