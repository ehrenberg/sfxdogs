import { maxDogPhotoBytes } from '@/data'

export const photoEdge = 512
export const photoMimeType = 'image/jpeg'

export interface PreparedPhoto {
  mimeType: string
  bytes: ArrayBuffer
}

export type PhotoResizer = (file: Blob) => Promise<Blob>

export function fitInto(width: number, height: number, edge: number): [number, number] {
  const scale = Math.min(1, edge / Math.max(width, height, 1))
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))]
}

export const resizeInBrowser: PhotoResizer = async (file) => {
  const bitmap = await createImageBitmap(file)
  const [width, height] = fitInto(bitmap.width, bitmap.height, photoEdge)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('Das Bild ließ sich nicht verkleinern.'))
        }
      },
      photoMimeType,
      0.85,
    )
  })
}

export async function preparePhoto(
  file: Blob,
  resize: PhotoResizer = resizeInBrowser,
): Promise<PreparedPhoto | undefined> {
  if (!file.type.startsWith('image/')) {
    return undefined
  }
  try {
    const resized = await resize(file)
    const bytes = await resized.arrayBuffer()
    if (bytes.byteLength === 0 || bytes.byteLength > maxDogPhotoBytes) {
      return undefined
    }
    return { mimeType: resized.type, bytes }
  } catch {
    return undefined
  }
}
