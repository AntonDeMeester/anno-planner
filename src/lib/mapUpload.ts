export type MapUploadValidation = { ok: true } | { ok: false; message: string }

export function validateMapUploadFile(file: File): MapUploadValidation {
  if (!file.type.startsWith('image/')) {
    return {
      ok: false,
      message: 'That file is not an image. Use PNG, JPG, WebP, or another image format.',
    }
  }
  return { ok: true }
}
