import { describe, expect, it } from 'vitest'

import { validateMapUploadFile } from './mapUpload'

describe('validateMapUploadFile', () => {
  it('rejects non-image files with a message', () => {
    const file = new File(['x'], 'notes.txt', { type: 'text/plain' })
    const result = validateMapUploadFile(file)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.message.length).toBeGreaterThan(0)
    }
  })

  it('accepts image/* types', () => {
    const file = new File(['x'], 'm.png', { type: 'image/png' })
    expect(validateMapUploadFile(file)).toEqual({ ok: true })
  })
})
