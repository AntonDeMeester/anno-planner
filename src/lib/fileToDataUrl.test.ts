import { describe, expect, it } from 'vitest'

import { readFileAsDataUrl } from './fileToDataUrl'

describe('readFileAsDataUrl', () => {
  it('returns a data URL for a PNG file', async () => {
    const pngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
    const bytes = Uint8Array.from(atob(pngBase64), (char) => char.charCodeAt(0))
    const file = new File([bytes], 'pixel.png', { type: 'image/png' })

    const dataUrl = await readFileAsDataUrl(file)
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true)
    expect(dataUrl.length).toBeGreaterThan(30)
  })
})
