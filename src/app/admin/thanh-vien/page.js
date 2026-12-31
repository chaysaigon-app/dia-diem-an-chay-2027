'use client'
import { useEffect, useState } from 'react'
import AdminShell from '@/components/AdminShell'
import { listUsersAdmin, adminUpdateUser } from '@/lib/db'
import { fmtDate } from '@/lib/constants'

export default function AdminThanhVienPage() {
  const [users, setUsers]   = useState([])
  const [search, setSearch] = useState('')

  async function load() { setUsers(await listUsersAdmin(200)) }
  useEffect(() => { load() }, [])

  const filtered = users.filter(u => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (u.displayName || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q) || (u.phone || '').includes(q)
  })

  return (
    <AdminShell title={`👥 Quản lý Thành viên (${users.length})`}>
      <div className="space-y-4">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Tìm tên, email, SĐT..."
          className="w-full max-w-sm rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm" />

        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 border-b">
              <tr>
                <th className="text-left p-3">Thành viên</th>
                <th className="text-left p-3">SĐT / Shop</th>
                <th className="text-left p-3">Quyền</th>
                <th className="text-left p-3">Ngày tạo</th>
                <th className="text-right p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(u => (
                <tr key={u.id}>
                  <td className="p-3">
                    <p className="font-bold text-gray-900">{u.displayName || '—'}</p>
                    <p className="text-xs text-gray-400">{u.email}</p>
                  </td>
                  <td className="p-3 text-xs">
                    <p>{u.phone || '—'}</p>
                    {u.shopSlug && <p className="text-green-700 font-bold">/shop/{u.shopSlug}</p>}
                  </td>
                  <td className="p-3">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : u.banned ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                      {u.banned ? 'Đã khoá' : (u.role || 'user')}
                    </span>
                  </td>
                  <td className="p-3 text-xs text-gray-500">{fmtDate(u.createdAt)}</td>
                  <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                    <button onClick={() => adminUpdateUser(u.id, { role: u.role === 'admin' ? 'user' : 'admin' }).then(load)}
                      className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700">
                      {u.role === 'admin' ? 'Hạ User' : 'Cấp Admin'}
                    </button>
                    <button onClick={() => adminUpdateUser(u.id, { banned: !u.banned }).then(load)}
                      className="text-xs font-bold px-2.5 py-1 rounded-lg bg-red-50 text-red-600">
                      {u.banned ? 'Mở khoá' : 'Khoá'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  )
}
