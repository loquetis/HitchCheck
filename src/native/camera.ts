import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
import { Capacitor } from '@capacitor/core'
import type { PhotoRecord } from '../types'

async function compressDataUrl(dataUrl: string, maxEdge = 1600): Promise<string> {
  if (typeof document === 'undefined') return dataUrl
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read photo'))
    img.src = dataUrl
  })
  const scale = Math.min(1, maxEdge / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.82)
}

function recordFromDataUrl(dataUrl: string, name: string): PhotoRecord {
  return {
    id: `photo-${Date.now()}`,
    name,
    dataUrl,
    capturedAt: new Date().toISOString(),
  }
}

export async function captureNativePhoto(source: 'camera' | 'gallery'): Promise<PhotoRecord | null> {
  if (!Capacitor.isNativePlatform()) return null
  const photo = await Camera.getPhoto({
    quality: 80,
    resultType: CameraResultType.DataUrl,
    source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
    correctOrientation: true,
    saveToGallery: false,
  })
  if (!photo.dataUrl) return null
  const compressed = await compressDataUrl(photo.dataUrl)
  return recordFromDataUrl(compressed, source === 'camera' ? 'camera.jpg' : 'gallery.jpg')
}

export async function photoFromFile(file: File): Promise<PhotoRecord> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
  const compressed = await compressDataUrl(dataUrl)
  return recordFromDataUrl(compressed, file.name)
}
