// أرقام صفحات السلايدات للربط الداخلي فقط (page وsec وcontent/)، ولا تُعرض أبدًا.
// stripPages يحذفها من أي نص قبل عرضه، وhasPageRef يكشفها في check:content.
// «ص» لا تُعد رقم صفحة إلا إن كانت كلمة مستقلة يليها رقم: «ناقص» و«خاص» لا تتأثران.

const AR = '\\u0600-\\u06FF'
const NUM = '\\d+(?:[–-]\\d+)?'

// سطر «صفحات الملف: …» في رأس كل فصل: معلومات صفحات فقط، إلا ما بين القوسين في الفصل الأول (غلاف المقرر)
function fileLine(t: string): string {
  if (!/^صفحات الملف:/.test(t)) return t
  const inner = t.match(/\(([^)]*)\)/)?.[1] ?? ''
  if (/صفحة الملف/.test(inner)) return ''
  return inner
}

export function stripPages(text: string): string {
  let t = fileLine(text.trim())
  t = t
    .replace(new RegExp(`\\s*\\((?:ص|الصفحات )${NUM}\\)`, 'g'), '') // (ص10) و(ص4–6)
    .replace(new RegExp(`\\s*(?<![${AR}])الصفحات ${NUM}`, 'g'), '') // «مخطط الصفحات 138–142»
    .replace(new RegExp(`(?<![${AR}])ص${NUM}(?::\\s*)?\\s?`, 'g'), '') // ص15 و«ص6: …» و«(ص1 غلاف…»
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\(\)/g, '')
    .replace(/\s+([:،.])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[:،\s]+/, '')
    .trim()
  // لم يبق إلا علامات ترقيم: لا شيء يُعرض
  return /[\p{L}\p{N}]/u.test(t) ? t : ''
}

const PAGE_REF = new RegExp(`(?<![${AR}])ص\\s?\\d|(?<![${AR}])الصفحات \\d|صفحات الملف|صفحة الملف`)
export const hasPageRef = (s: string) => PAGE_REF.test(s)
