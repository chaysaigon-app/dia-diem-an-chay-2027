'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getShopBySlug, listProducts } from '@/lib/db'
import { buildZalo, buildTel } from '@/lib/constants'
import { ProductCard } from '@/components/Cards'

export default function ShopPage({ params }) {
  const { slug } = params
  const [shop, setShop]         = useState(null)
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const s = await getShopBySlug(slug)
      setShop(s)
      if (s) {
        const res = await listProducts({ sellerId: s.uid, status: 'active', pageSize: 40 })
        setProducts(res.items)
      }
      setLoading(false)
    }
    load()
  }, [slug])

  if (loading) return <div className="max-w-5xl mx-auto p-10 text-center text-gray-400">⏳ Đang tải gian hàng...</div>
  if (!shop) return (
    <div className="max-w-md mx-auto p-10 text-center">
      <p className="text-4xl mb-2">🏪</p>
      <p className="font-bold text-gray-700 mb-3">Không tìm thấy gian hàng này</p>
      <Link href="/san-pham" className="text-green-700 font-bold underline">← Về chợ sản phẩm chay</Link>
    </div>
  )

  const zalo = buildZalo(shop.zalo || shop.phone)
  const tel  = buildTel(shop.phone)

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-5 space-y-5">
      <div className="bg-white rounded-3xl border border-green-100 overflow-hidden shadow-sm">
        <div className="h-28 sm:h-36 bg-gradient-to-r from-[#052e16] to-[#16a34a] relative">
          {shop.cover && <img src={shop.cover} alt="" className="w-full h-full object-cover opacity-70" />}
        </div>
        <div className="px-5 pb-5 -mt-10 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex items-end gap-3.5">
              <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-md overflow-hidden flex items-center justify-center text-3xl">
                {shop.logo ? <img src={shop.logo} alt={shop.name} className="w-full h-full object-cover" /> : '🏪'}
              </div>
              <div className="pb-1">
                <h1 className="font-black text-xl text-gray-900">
                  {shop.name}
                  {shop.verified && <span className="ml-1.5 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">✓ Xác minh</span>}
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">
                  📍 {shop.province || 'Toàn quốc'} · {products.length} sản phẩm đang bán
                </p>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              {tel && <a href={tel} className="px-4 py-2 rounded-full bg-green-600 text-white text-xs font-extrabold">📞 {shop.phone}</a>}
              {zalo && <a href={zalo} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-full bg-blue-600 text-white text-xs font-extrabold">💬 Zalo</a>}
              {shop.facebook && <a href={shop.facebook} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-full bg-blue-50 text-blue-700 text-xs font-extrabold border border-blue-200">📘 Facebook</a>}
            </div>
          </div>
          {shop.bio && <p className="text-sm text-gray-600 mt-3 leading-relaxed">{shop.bio}</p>}
          {shop.address && <p className="text-xs text-gray-500 mt-2">🏠 Địa chỉ: {shop.address}</p>}
        </div>
      </div>

      <div>
        <h2 className="font-black text-lg text-gray-900 mb-3">🛒 Sản phẩm của {shop.name}</h2>
        {products.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-sm">Shop chưa đăng sản phẩm nào.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {products.map(p => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </div>
    </div>
  )
}
