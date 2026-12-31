'use client'
import { useEffect, useState } from 'react'
import { Timestamp } from 'firebase/firestore'
import AdminShell from '@/components/AdminShell'
import { listUsersAdmin, adminUpdateUser } from '@/lib/db'
import { fmtDate, isUserVip, addMonths, FREE_PRODUCT_LIMIT } from '@/lib/constants'

export default function AdminThanhVienPage() {
  const [users, setUsers]   = useState([])
  const [search, setSearch] = useState('')
  async function load() { setUsers(await listUsersAdmin(200)) }
  useEffect(() => { load() }, [])

  async function toggleVip(u) {
    if (isUserVip(u) && u.role !== 'admin') {
      await adminUpdateUser(u.id, { isVip: false, vipExpiry: null })
    } else {
      const exp = Timestamp.fromDate(addMonths(new Date(), 1))
      await adminUpdateUser(u.id, { isVip: true, vipExpiry: exp })
    }
    load()
  }

  const filtered = users.filter(u => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (u.displayName || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q) || (u.phone || '').includes(q)
  })

  return (
    <AdminShell title={`👥 Quản lý Thành viên & VIP >${FREE_PRODUCT_LIMIT} SP (${users.length})`}>
      <div className="space-y-4">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Tìm tên, email, SĐT..." className="w-full max-w-sm rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-sm" />
        <div className="bg-white rounded-2xl border border-purple-100 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-purple-50 text-xs text-purple-900 border-b">
              <tr>
                <th className="text-left p-3">Thành viên</th>
                <th className="text-left p-3">SĐT / Shop</th>
                <th className="text-left p-3">Gói đăng SP</th>
                <th className="text-left p-3">Quyền</th>
                <th className="text-right p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {filtered.map(u => {
                const vip = isUserVip(u)
                return (
                  <tr key={u.id}>
                    <td className="p-3"><p className="font-bold text-zinc-900">{u.displayName || '—'}</p><p className="text-xs text-zinc-400">{u.email}</p></td>
                    <td className="p-3 text-xs"><p>{u.phone || '—'}</p>{u.shopSlug && <p className="text-purple-700 font-bold">/shop/{u.shopSlug}</p>}</td>
                    <td className="p-3 text-xs">
                      {vip ? (
                        <span className="px-2 py-0.5 rounded-full bg-yellow-300 text-purple-950 font-black">
                          ⭐ VIP {u.vipExpiry ? `(đến ${fmtDate(u.vipExpiry)})` : '(Không giới hạn)'}
                        </span>
                      ) : (
                        <span className="text-zinc-400">Free (tối đa {FREE_PRODUCT_LIMIT} SP)</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${u.role === 'admin' ? 'bg-purple-100 text-purple-800' : u.banned ? 'bg-rose-100 text-rose-700' : 'bg-zinc-100 text-zinc-600'}`}>
                        {u.banned ? 'Đã khoá' : (u.role || 'user')}
                      </span>
                    </td>
                    <td className="p-3 text-right space-x-1 whitespace-nowrap">
                      {u.role !== 'admin' && (
                        <button onClick={() => toggleVip(u)} className={`text-xs font-bold px-2.5 py-1 rounded-lg ${vip ? 'bg-amber-100 text-amber-800' : 'bg-yellow-300 text-purple-950'}`}>
                          {vip ? 'Gỡ VIP' : '⭐ Cấp VIP 1T'}
                        </button>
                      )}
                      <button onClick={() => adminUpdateUser(u.id, { role: u.role === 'admin' ? 'user' : 'admin' }).then(load)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700">
                        {u.role === 'admin' ? 'Hạ User' : 'Cấp Admin'}
                      </button>
                      <button onClick={() => adminUpdateUser(u.id, { banned: !u.banned }).then(load)} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600">
                        {u.banned ? 'Mở khoá' : 'Khoá'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  )
}
