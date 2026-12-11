// «تصفير التقدم»: يمسح كل ما يخص هذا الموقع (المفاتيح التي تبدأ بـbi-order:) من localStorage وsessionStorage،
// ولا يمس مفاتيح غيره. ثم تحميل جديد من الرئيسية، فتبدأ كل الحالات في الذاكرة من الصفر.
import { PREFIX } from './storage'

type Store = Pick<Storage, 'length' | 'key' | 'removeItem'>

export function clearSiteStorage(stores: (Store | undefined)[] = [globalThis.localStorage, globalThis.sessionStorage]) {
  for (const s of stores) {
    try {
      if (!s) continue
      const keys: string[] = []
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i)
        if (k?.startsWith(PREFIX)) keys.push(k)
      }
      keys.forEach((k) => s.removeItem(k))
    } catch {
      // التخزين غير متاح: لا شيء محفوظ أصلًا
    }
  }
}

export function resetSite() {
  clearSiteStorage()
  globalThis.location?.assign('/')
}
