// FR-02: accept PNG, JPG and WebP only. Server-side validation is still required
// later (spec §7) — this is a first, client-side gate.

export const ACCEPTED_MIME = ['image/png', 'image/jpeg', 'image/webp'] as const
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // 10 MB
export const MAX_DIMENSION = 4096

export interface LoadedImage {
  src: string
  width: number
  height: number
}

export class UploadError extends Error {}

export function readImageFile(file: File): Promise<LoadedImage> {
  if (!ACCEPTED_MIME.includes(file.type as (typeof ACCEPTED_MIME)[number])) {
    return Promise.reject(new UploadError('Please upload a PNG, JPG or WebP image.'))
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return Promise.reject(new UploadError('That file is larger than 10 MB.'))
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new UploadError('Could not read that file.'))
    reader.onload = () => {
      const src = String(reader.result)
      const img = new Image()
      img.onload = () => {
        if (img.width > MAX_DIMENSION || img.height > MAX_DIMENSION) {
          reject(new UploadError(`Images must be at most ${MAX_DIMENSION}px on each side.`))
          return
        }
        resolve({ src, width: img.width, height: img.height })
      }
      img.onerror = () => reject(new UploadError('That file is not a valid image.'))
      img.src = src
    }
    reader.readAsDataURL(file)
  })
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}
