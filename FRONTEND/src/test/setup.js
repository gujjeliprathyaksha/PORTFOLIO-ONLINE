import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

vi.stubEnv('VITE_USE_MOCK', 'true')
const values = new Map()
const testStorage = {
  get length() {
    return values.size
  },
  clear() {
    values.clear()
  },
  getItem(key) {
    return values.has(String(key)) ? values.get(String(key)) : null
  },
  key(index) {
    return Array.from(values.keys())[index] || null
  },
  removeItem(key) {
    values.delete(String(key))
  },
  setItem(key, value) {
    values.set(String(key), String(value))
  },
}
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: testStorage,
})
Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: testStorage,
})

beforeEach(() => testStorage.clear())
afterEach(() => cleanup())
