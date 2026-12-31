'use client'
import { useEffect, useState } from 'react'
import AdminShell from '@/components/AdminShell'
import { listAllCommentsAdmin, deleteComment, getBadwords, saveBadwords } from '@/lib/db'
import { fmtDate } from '@/lib/constants'

export default function AdminBinhLuanPage() {
  const [tab, setTab]         = useState('comments')
  const [comments, setComms]  = useState([])
  const [wordsText, setWords] = useState('')
  const [enabled, setEnabled] = useState(true)
  const [msg, setMsg]         = useState('')

  async function load() {
    const [c, bw] = await Promise.all([listAllCommentsAdmin(120), getBadwords()])
    setComms(c)
    setWords((bw.words || []).join('\n'))
    setEnabled(bw.enabled !== false)
  }
  useEffect(() => { load() }, [])

  async function handleSaveBw() {
    const list = wordsText.split('\n').map(s => s.trim()).filter(Boolean)
    await saveBadwords(list, enabled)
    setMsg(`✅ Đã lưu ${list.length} từ cấm`)
  }

  return (
    <AdminShell title="💬 Quản lý Bình luận, Review & Từ cấm">
      <div className="space-y-4">
        <div className="flex gap-2">
          <button onClick={() => setTab('comments')} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'comments' ? 'bg-green-600 text-white' : 'bg-white border'}`}>
            💬 Review &amp; Bình luận ({comments.length})
          </button>
          <button onClick={() => setTab('badwords')} className={`px-4 py-2 rounded-xl text-xs font-extrabold ${tab === 'badwords' ? 'bg-green-600 text-white' : 'bg-white border'}`}>
            🚫 Bộ lọc Từ cấm
          </button>
        </div>

        {msg && <div className="bg-green-50 border border-green-200 text-green-800 text-xs font-bold p-3 rounded-xl">{msg}</div>}

        {tab === 'comments' ? (
          <div className="bg-white rounded-2xl border border-gray-200 divide-y">
            {comments.length === 0 ? <p className="p-8 text-center text-gray-400 text-sm">Chưa có bình luận nào.</p>
            : comments.map(c => (
              <div key={c.id} className="p-4 flex items-start justify-between gap-3">
                <div className="text-sm">
                  <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-700 font-bold">{c.targetType}</span>
                    <strong className="text-gray-800">{c.userName}</strong>
                    {c.rating > 0 && <span className="text-amber-500 font-bold">★ {c.rating}</span>}
                    <span>{fmtDate(c.createdAt)}</span>
                  </div>
                  <p className="text-gray-800">{c.content}</p>
                </div>
                <button onClick={() => confirm('Xoá bình luận này?') && deleteComment(c.id, c.targetType, c.targetId).then(load)}
                  className="px-3 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-bold flex-shrink-0">Xoá</button>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 max-w-xl">
            <label className="flex items-center gap-2 text-sm font-bold">
              <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} />
              Bật bộ lọc từ cấm khi thành viên viết review / bình luận
            </label>
            <textarea value={wordsText} onChange={e => setWords(e.target.value)} rows={10}
              placeholder="Mỗi dòng 1 từ cấm..."
              className="w-full rounded-xl border border-gray-200 p-3 text-sm" />
            <button onClick={handleSaveBw} className="bg-green-600 text-white font-black text-sm px-6 py-2.5 rounded-xl">💾 Lưu danh sách từ cấm</button>
          </div>
        )}
      </div>
    </AdminShell>
  )
}
