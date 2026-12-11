import { describe, expect, it } from 'vitest'
import { clearSiteStorage } from '../src/reset'
import { PREFIX } from '../src/storage'

// تخزين وهمي بواجهة Storage
function fakeStorage(init: Record<string, string>) {
  const m = new Map(Object.entries(init))
  return {
    get length() {
      return m.size
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    removeItem: (k: string) => void m.delete(k),
    keys: () => [...m.keys()].sort(),
  }
}

describe('تصفير التقدم', () => {
  it('يمسح مفاتيح الموقع فقط (bi-order:) من التخزينين، ولا يمس مفاتيح غيره', () => {
    expect(PREFIX).toBe('bi-order:')
    const local = fakeStorage({
      'bi-order:kitchen': '{"deck":{},"results":{},"passed":[1,2]}',
      'bi-order:paper': 'true',
      'rasin-night:done:v1': '[1]',
      'bi-order': 'بلا نقطتين: ليس مفتاح الموقع',
      'other-app:bi-order:x': 'يحتوي الاسم لكنه لا يبدأ به',
      theme: 'dark',
    })
    const session = fakeStorage({ 'bi-order:temp': '1', 'session-other': '2' })
    clearSiteStorage([local, session])
    expect(local.keys()).toEqual(['bi-order', 'other-app:bi-order:x', 'rasin-night:done:v1', 'theme'])
    expect(session.keys()).toEqual(['session-other'])
  })

  it('لا ينهار إن كان التخزين غير متاح', () => {
    const broken = {
      get length(): number {
        throw new Error('blocked')
      },
      key: () => null,
      removeItem: () => {},
    }
    expect(() => clearSiteStorage([broken, undefined])).not.toThrow()
  })
})
