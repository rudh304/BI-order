// localStorage داخل try/catch: الموقع يعمل بدونه
export const PREFIX = 'bi-order:'

export function load<T>(key: string, fallback: T): T {
  try {
    const v = window.localStorage.getItem(PREFIX + key)
    return v == null ? fallback : (JSON.parse(v) as T)
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // بلا تخزين: نكمل بدونه
  }
}
