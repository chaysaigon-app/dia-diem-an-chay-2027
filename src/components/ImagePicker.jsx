'use client'
import { useState } from 'react'
import { uploadToCloudinary } from '@/lib/cloudinary'

export default function ImagePicker({ value = [], onChange, max = 5, folder = 'general', label = 'Hình ảnh' }) {
  const [uploading, setUploading] = useState(false)
  const [err, setErr] = useState('')

  async function handleSelect(e) {
    const files = Array.from(e.target.files || []).slice(0, max - value.length)
    if (!files.length) return
    setUploading(true); setErr('')
    try {
      const next = [...value]
      for (const f of files) {
        const { url } = await uploadToCloudinary(f, folder)
        next.push(url)
      }
      onChange(next.slice(0, max))
    } catch (ex) {
      setErr(ex.message || 'Lỗi tải ảnh')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div>
      {label && <label className="block text-xs font-bold text-zinc-600 uppercase mb-1.5">{label} ({value.length}/{max})</label>}
      <div className="flex flex-wrap gap-2">
        {value.map((url, i) => (
          <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border border-purple-200 bg-purple-50">
            <img src={url} alt="" className="w-full h-full object-cover" />
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))}
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white text-xs flex items-center justify-center">✕</button>
            {i === 0 && <span className="absolute bottom-0 inset-x-0 bg-purple-600/85 text-white text-[9px] font-bold text-center py-0.5">Ảnh chính</span>}
          </div>
        ))}
        {value.length < max && (
          <label className="w-20 h-20 rounded-xl border-2 border-dashed border-purple-300 bg-purple-50/50 hover:bg-purple-50 flex flex-col items-center justify-center cursor-pointer text-purple-700 transition-colors">
            <span className="text-xl leading-none">{uploading ? '⏳' : '+'}</span>
            <span className="text-[10px] font-bold mt-1">{uploading ? 'Đang tải' : 'Thêm ảnh'}</span>
            <input type="file" accept="image/*" multiple disabled={uploading} onChange={handleSelect} className="hidden" />
          </label>
        )}
      </div>
      {err && <p className="text-xs text-rose-600 mt-1 font-bold">❌ {err}</p>}
    </div>
  )
}
