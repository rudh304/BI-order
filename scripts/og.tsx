// صورة المشاركة (1200×630) وأيقونات الموقع، بألوان الموقع الداكنة والفنجان نفسه (مثل رَصين).
// الاستعمال: npx tsx --tsconfig scripts/tsconfig.json scripts/og.tsx  (يكتب في public/)
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import puppeteer from 'puppeteer-core'
import { Cup } from '../src/components/Cup'

const cup = renderToStaticMarkup(<Cup size={220} />)
const font = 'https://fonts.googleapis.com/css2?family=Alexandria:wght@400;600&display=swap'
const og = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="${font}">
<style>html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#17110D;font-family:Alexandria,sans-serif}
.wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.cup{fill:none;stroke:#E0A458;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
.cup .steam{stroke:#BCA98F;stroke-width:2;opacity:.7}
h1{margin:18px 0 0;line-height:1.25;font-size:104px;font-weight:600;color:#F1E8DC}
p{margin:22px 0 0;font-size:36px;color:#BCA98F}
.rule{width:120px;height:3px;margin-top:34px;background:#C99A6E;border-radius:2px}</style></head>
<body><div class="wrap">${cup}<h1>طلبٌ واحد</h1><p>مراجعة تفاعلية لمقرر ذكاء الأعمال</p><div class="rule"></div></div></body></html>`
const icon = readFileSync('public/favicon.svg', 'utf8')
const iconPage = (n: number) =>
  `<!doctype html><html><body style="margin:0;width:${n}px;height:${n}px;background:#17110D">${icon.replace('<svg ', `<svg width="${n}" height="${n}" `)}</body></html>`

const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
try {
  const p = await b.newPage()
  await p.setViewport({ width: 1200, height: 630 })
  await p.setContent(og, { waitUntil: 'networkidle0' })
  await p.evaluate('document.fonts.ready')
  await p.screenshot({ path: 'public/og.png' })
  for (const [n, name] of [
    [180, 'apple-touch-icon.png'],
    [512, 'icon-512.png'],
    [192, 'icon-192.png'],
  ] as const) {
    await p.setViewport({ width: n, height: n })
    await p.setContent(iconPage(n))
    await p.screenshot({ path: `public/${name}` })
  }
} finally {
  await b.close()
}
