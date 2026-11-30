/**
 * PAZARLAMA-AJAN-01 — founder outreach dashboard. Not linked from the doctor app. Never indexed.
 */
import type { Metadata } from 'next'
import PazarlamaKonsolu from '@/components/pazarlama/PazarlamaKonsolu'
import { doktorViewport } from '@/lib/doktor/chromeTheme'

export const dynamic = 'force-dynamic'
export const viewport = doktorViewport
export const metadata: Metadata = { title: 'Notya outreach CRM', robots: { index: false, follow: false, nocache: true } }

export default function PazarlamaSayfasi() {
  return <PazarlamaKonsolu />
}
