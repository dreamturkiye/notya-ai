/**
 * MALI-RAPOR-01 — Raporlar dışa aktarma (saf). Mevcut rapor modelinden Excel-uyumlu CSV ve yazdırma/PDF
 * için temiz, markalı HTML üretir. Yeni bağımlılık yok; tarayıcının "PDF olarak kaydet" ve Excel'in CSV
 * açma yeteneğini kullanır. Hiçbir rakam uydurulmaz — yalnızca modeldeki gerçek veriler yazılır.
 * Türkiye'ye özel mali dikey. Testler: disaAktar.test.ts.
 */
import type { RaporModel } from './tipler'

export interface DisaAktarBaglam {
  donemEtiketi: string
  musteriAd?: string
}

function tl(n: number): string {
  return (Number(n) || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'
}

/** CSV hücresi: ayraç/tırnak/yeni satır içeriyorsa tırnakla. */
function hucre(v: string | number): string {
  const s = String(v ?? '')
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
function satir(...hucreler: (string | number)[]): string {
  return hucreler.map(hucre).join(';')
}

/** Excel-uyumlu CSV (; ayraçlı, çağıran tarafta UTF-8 BOM eklenir). */
export function raporCsv(model: RaporModel, ctx: DisaAktarBaglam): string {
  const L: string[] = []
  L.push(satir('Notya Mali — Rapor'))
  L.push(satir('Dönem', ctx.donemEtiketi))
  L.push(satir('Kapsam', ctx.musteriAd || 'Büro geneli'))
  L.push('')

  L.push(satir('ÖZET'))
  L.push(satir('Aktif mükellef', model.portfoy.aktif))
  L.push(satir('Toplam mükellef', model.portfoy.toplam))
  L.push(satir('Yaklaşan beyan (45 gün)', model.beyan.yaklasan))
  L.push(satir('Geciken beyan', model.beyan.geciken))
  L.push(satir('Açık görev', model.gorev.acik + model.gorev.geciken))
  L.push(satir('Onay bekleyen', model.onayBekleyen))
  L.push('')

  if (model.erisim.finansal && model.kdv && !model.kdv.bosMu) {
    const k = model.kdv
    L.push(satir('FİNANSAL ÖZET', ctx.donemEtiketi))
    L.push(satir('Kalem', 'Tutar'))
    L.push(satir('Toplam satış', tl(k.satisToplami)))
    L.push(satir('Toplam gider', tl(k.giderToplami)))
    L.push(satir('KDV tahsilat', tl(k.kdvTahsilat)))
    L.push(satir('KDV indirilen', tl(k.kdvIndirilen)))
    L.push(satir('Net KDV', tl(k.netKdv)))
    L.push(satir('Stopaj (kira)', tl(k.stopajToplami)))
    L.push(satir('Bordro/SGK gideri', tl(k.bordroToplami)))
    L.push(satir('İşlem sayısı', k.toplamIslem))
    L.push('')
    if (model.karsilastirma.length) {
      L.push(satir('DÖNEM KARŞILAŞTIRMA', `${model.donem} ↔ ${model.oncekiDonem}`))
      L.push(satir('Kalem', 'Cari', 'Önceki', 'Fark', 'Yüzde'))
      for (const c of model.karsilastirma) L.push(satir(c.etiket, tl(c.cari), tl(c.onceki), tl(c.delta), c.yuzde != null ? `%${c.yuzde}` : '—'))
      L.push('')
    }
  }

  L.push(satir('BEYAN DURUMU', ctx.donemEtiketi))
  L.push(satir('Beyan türü', 'Toplam', 'Tamamlandı', 'Bekleyen', 'Geciken'))
  for (const t of model.beyan.turBazli) L.push(satir(t.tur, t.toplam, t.tamamlandi, t.bekleyen, t.geciken))
  L.push(satir('TOPLAM', model.beyan.toplam, model.beyan.tamamlandi, model.beyan.bekleyen, model.beyan.geciken))
  L.push('')

  L.push(satir('MÜKELLEF PORTFÖYÜ — Şirket türü'))
  for (const d of model.portfoy.turDagilimi) L.push(satir(d.etiket, d.sayi))
  L.push('')
  L.push(satir('MÜKELLEF PORTFÖYÜ — Faaliyet tipi'))
  for (const d of model.portfoy.faaliyetDagilimi) L.push(satir(d.etiket, d.sayi))
  L.push('')

  L.push(satir('GÖREV ÖZETİ'))
  L.push(satir('Açık', model.gorev.acik), satir('Geciken', model.gorev.geciken), satir('Tamamlanan', model.gorev.tamamlanan), satir('İptal', model.gorev.iptal))
  L.push('')

  if (model.eksikBelge.length) {
    L.push(satir('EKSİK BELGE', ctx.donemEtiketi))
    L.push(satir('Mükellef', 'Eksik belgeler'))
    for (const e of model.eksikBelge) L.push(satir(e.musteriAd, e.eksikAdlari.join(' | ')))
    L.push('')
  }

  if (model.erisim.masak && model.masakIzleme.length) {
    L.push(satir('MASAK İZLEME', `${tl(model.masakSiniri)} ve üzeri — 5549 s.K.`))
    L.push(satir('Mükellef', 'Belge türü', 'Tarih', 'Tutar'))
    for (const m of model.masakIzleme) L.push(satir(m.musteriAd, m.belgeTuru, m.tarih, tl(m.tutar)))
    L.push('')
  }

  return L.join('\n')
}

function esc(v: string | number): string {
  return String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string))
}

/** Yazdırma/PDF için bağımsız, markalı HTML belgesi. */
export function raporYazdirHtml(model: RaporModel, ctx: DisaAktarBaglam): string {
  const bugun = new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' })
  const bolumler: string[] = []

  const ozetTablo = `
    <table><tbody>
      <tr><td>Aktif mükellef</td><td>${model.portfoy.aktif} / ${model.portfoy.toplam}</td></tr>
      <tr><td>Yaklaşan beyan (45 gün)</td><td>${model.beyan.yaklasan}</td></tr>
      <tr><td>Geciken beyan</td><td>${model.beyan.geciken}</td></tr>
      <tr><td>Açık görev</td><td>${model.gorev.acik + model.gorev.geciken}</td></tr>
      <tr><td>Onay bekleyen</td><td>${model.onayBekleyen}</td></tr>
      ${model.erisim.finansal && model.kdv && !model.kdv.bosMu ? `<tr><td>Net KDV</td><td>${esc(tl(model.kdv.netKdv))}</td></tr>` : ''}
    </tbody></table>`
  bolumler.push(`<section><h2>Özet</h2>${ozetTablo}</section>`)

  if (model.erisim.finansal && model.kdv && !model.kdv.bosMu) {
    const k = model.kdv
    bolumler.push(`<section><h2>Finansal Özet — ${esc(ctx.donemEtiketi)}</h2>
      <table><thead><tr><th>Kalem</th><th>Tutar</th></tr></thead><tbody>
      <tr><td>Toplam satış</td><td>${esc(tl(k.satisToplami))}</td></tr>
      <tr><td>Toplam gider</td><td>${esc(tl(k.giderToplami))}</td></tr>
      <tr><td>KDV tahsilat</td><td>${esc(tl(k.kdvTahsilat))}</td></tr>
      <tr><td>KDV indirilen</td><td>${esc(tl(k.kdvIndirilen))}</td></tr>
      <tr><td><b>Net KDV</b></td><td><b>${esc(tl(k.netKdv))}</b></td></tr>
      <tr><td>Stopaj (kira)</td><td>${esc(tl(k.stopajToplami))}</td></tr>
      <tr><td>Bordro/SGK gideri</td><td>${esc(tl(k.bordroToplami))}</td></tr>
      <tr><td>İşlem sayısı</td><td>${k.toplamIslem}</td></tr>
      </tbody></table></section>`)
    if (model.karsilastirma.length) {
      const sat = model.karsilastirma.map((c) => `<tr><td>${esc(c.etiket)}</td><td>${esc(tl(c.cari))}</td><td>${esc(tl(c.onceki))}</td><td>${esc(tl(c.delta))}${c.yuzde != null ? ` (%${c.yuzde})` : ''}</td></tr>`).join('')
      bolumler.push(`<section><h2>Dönem Karşılaştırma</h2><table><thead><tr><th>Kalem</th><th>Cari</th><th>Önceki</th><th>Fark</th></tr></thead><tbody>${sat}</tbody></table></section>`)
    }
  }

  const beyanSat = model.beyan.turBazli.map((t) => `<tr><td>${esc(t.tur)}</td><td>${t.toplam}</td><td>${t.tamamlandi}</td><td>${t.bekleyen}</td><td>${t.geciken}</td></tr>`).join('')
  bolumler.push(`<section><h2>Beyan Durumu — ${esc(ctx.donemEtiketi)}</h2>
    <table><thead><tr><th>Beyan türü</th><th>Toplam</th><th>Tamamlandı</th><th>Bekleyen</th><th>Geciken</th></tr></thead>
    <tbody>${beyanSat || '<tr><td colspan="5">Kayıt yok</td></tr>'}</tbody></table></section>`)

  const portSat = model.portfoy.turDagilimi.map((d) => `<tr><td>${esc(d.etiket)}</td><td>${d.sayi}</td></tr>`).join('')
  bolumler.push(`<section><h2>Mükellef Portföyü</h2><table><thead><tr><th>Şirket türü</th><th>Adet</th></tr></thead><tbody>${portSat || '<tr><td colspan="2">Kayıt yok</td></tr>'}</tbody></table></section>`)

  if (model.eksikBelge.length) {
    const sat = model.eksikBelge.map((e) => `<tr><td>${esc(e.musteriAd)}</td><td>${esc(e.eksikAdlari.join(', '))}</td></tr>`).join('')
    bolumler.push(`<section><h2>Eksik Belge — ${esc(ctx.donemEtiketi)}</h2><table><thead><tr><th>Mükellef</th><th>Eksik belgeler</th></tr></thead><tbody>${sat}</tbody></table></section>`)
  }

  bolumler.push(`<section><h2>Görev Özeti</h2><table><tbody>
    <tr><td>Açık</td><td>${model.gorev.acik}</td></tr>
    <tr><td>Geciken</td><td>${model.gorev.geciken}</td></tr>
    <tr><td>Tamamlanan</td><td>${model.gorev.tamamlanan}</td></tr>
    <tr><td>İptal</td><td>${model.gorev.iptal}</td></tr></tbody></table></section>`)

  if (model.erisim.masak && model.masakIzleme.length) {
    const sat = model.masakIzleme.map((m) => `<tr><td>${esc(m.musteriAd)}</td><td>${esc(m.belgeTuru)}</td><td>${esc(m.tarih)}</td><td>${esc(tl(m.tutar))}</td></tr>`).join('')
    bolumler.push(`<section><h2>MASAK İzleme</h2><p class="not">${esc(tl(model.masakSiniri))} ve üzeri tek işlemler — bildirim MASAK portalından manuel yapılır (5549 s.K.).</p><table><thead><tr><th>Mükellef</th><th>Belge</th><th>Tarih</th><th>Tutar</th></tr></thead><tbody>${sat}</tbody></table></section>`)
  }

  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Notya Mali — Rapor ${esc(ctx.donemEtiketi)}</title>
  <style>
    *{box-sizing:border-box} body{font-family:'Source Sans 3',system-ui,sans-serif;color:#2e251d;margin:32px;background:#fff}
    header{border-bottom:3px solid #2f4334;padding-bottom:12px;margin-bottom:20px}
    h1{font-size:22px;margin:0 0 4px;color:#2f4334} .meta{font-size:12px;color:#8b7d70}
    h2{font-size:15px;color:#2f4334;margin:22px 0 8px;border-inline-start:3px solid #B4832F;padding-inline-start:8px}
    table{width:100%;border-collapse:collapse;font-size:12.5px} th,td{text-align:start;padding:6px 8px;border-bottom:1px solid #e7ddcb}
    th{background:#f4eee3;font-weight:700} td:nth-child(n+2){text-align:end;font-variant-numeric:tabular-nums}
    .not{font-size:11.5px;color:#8b7d70;margin:0 0 8px} footer{margin-top:28px;font-size:10.5px;color:#a99e90;border-top:1px solid #e7ddcb;padding-top:10px}
    section{page-break-inside:avoid}
    @media print{body{margin:14mm}}
  </style></head><body>
  <header><h1>Notya Mali · Rapor</h1><div class="meta">Dönem: ${esc(ctx.donemEtiketi)} · Kapsam: ${esc(ctx.musteriAd || 'Büro geneli')} · Oluşturma: ${esc(bugun)}</div></header>
  ${bolumler.join('\n')}
  <footer>Bu rapor büronuzun gerçek verilerinden oluşturulmuştur. © ${new Date().getFullYear()} Notya AI · KVKK uyumlu · Saat dilimi: Türkiye (TRT)</footer>
  </body></html>`
}
