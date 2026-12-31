const CLOUD_NAME    = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET

async function compressImage(file, maxSizeMB = 0.16) {
  const { default: imageCompression } = await import('browser-image-compression')
  return imageCompression(file, {
    maxSizeMB,
    maxWidthOrHeight: 1080,
    useWebWorker: true,
    fileType: 'image/webp',
    initialQuality: 0.82,
  })
}

export async function uploadToCloudinary(file, folder = 'general') {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error('Chưa cấu hình NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME hoặc UPLOAD_PRESET')
  }
  const compressed = await compressImage(file)
  const formData = new FormData()
  formData.append('file', compressed)
  formData.append('upload_preset', UPLOAD_PRESET)
  formData.append('folder', `diadiemanchay/${folder}`)

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || 'Upload ảnh thất bại')
  }
  const data = await res.json()
  return {
    url: data.secure_url,
    publicId: data.public_id,
    width: data.width,
    height: data.height,
  }
}

export async function uploadMultiple(files, folder = 'general', onProgress) {
  const arr = Array.from(files || []).slice(0, 8)
  const urls = []
  for (let i = 0; i < arr.length; i++) {
    const { url } = await uploadToCloudinary(arr[i], folder)
    urls.push(url)
    onProgress?.({ current: i + 1, total: arr.length })
  }
  return urls
}
