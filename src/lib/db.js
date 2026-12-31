import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, startAfter, serverTimestamp, increment,
  getCountFromServer,
} from 'firebase/firestore'
import { db } from './firebase'
import {
  norm, slugify, detectProvince, getRegionByProvince, REGIONS, FREE_PRODUCT_LIMIT, MIN_PRODUCT_PRICE, getSaleInfo,
  ADMIN_CONTACT, isAdminAccount, DEFAULT_VIP_FB_CONFIG, DEFAULT_VIP_SELLER_CONFIG, DEFAULT_GROUP_TIPS,
} from './constants'

// ── USERS ─────────────────────────────────────────────────────────────────────
export async function getUserProfile(uid) {
  if (!uid) return null
  const snap = await getDoc(doc(db, 'users', uid))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function ensureUserProfile(user, extra = {}) {
  const ref = doc(db, 'users', user.uid)
  const snap = await getDoc(ref)
  const isRootAdmin = isAdminAccount(user, null)
  if (!snap.exists()) {
    const data = {
      uid: user.uid,
      displayName: extra.displayName || user.displayName || (isRootAdmin ? 'Admin Chợ Chay Hoa Sen' : 'Thành viên mới'),
      email: user.email || '',
      photoURL: user.photoURL || '',
      phone: extra.phone || '',
      zalo: extra.zalo || extra.phone || '',
      defaultAddress: extra.defaultAddress || '',
      defaultAddressObj: null,
      savedAddresses: [],
      role: isRootAdmin ? 'admin' : 'user',
      banned: false,
      restricted: false,
      isVip: isRootAdmin,
      vipExpiry: null,
      shopId: null,
      shopSlug: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    await setDoc(ref, data)
    return { id: user.uid, ...data }
  }
  const existing = { id: snap.id, ...snap.data() }
  if (isRootAdmin && existing.role !== 'admin') {
    await updateDoc(ref, { role: 'admin', isVip: true, updatedAt: serverTimestamp() }).catch(() => {})
    return { ...existing, role: 'admin', isVip: true }
  }
  return existing
}

export async function updateUserSafe(uid, data) {
  const clean = {}
  for (const k of ['displayName', 'phone', 'zalo', 'photoURL', 'defaultAddress', 'defaultAddressObj', 'savedAddresses', 'shopId', 'shopSlug']) {
    if (data[k] !== undefined) clean[k] = data[k]
  }
  clean.updatedAt = serverTimestamp()
  await updateDoc(doc(db, 'users', uid), clean)
}

export async function listUsersAdmin(limitN = 200) {
  const snap = await getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(limitN)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function adminUpdateUser(uid, data) {
  await updateDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() })
}

// ── SHOPS (NHÀ HÀNG & SHOP CHAY — TỰ ĐỘNG HIỂN THỊ TẠI /gian-hang) ───────────
export async function getShopByIdOrSlug(idOrSlug) {
  if (!idOrSlug) return null
  const key = decodeURIComponent(String(idOrSlug)).trim()
  // 1. Tìm theo slug với điều kiện status == 'active' (khớp Firestore Rules, KHÔNG cần Composite Index)
  try {
    const bySlugActive = await getDocs(query(
      collection(db, 'shops'),
      where('slug', '==', key),
      where('status', '==', 'active'),
      limit(1)
    ))
    if (!bySlugActive.empty) return { id: bySlugActive.docs[0].id, ...bySlugActive.docs[0].data() }
  } catch {}
  // 2. Tìm trực tiếp theo docId (khi bấm từ shopId hoặc chủ shop/admin tự xem)
  try {
    const byId = await getDoc(doc(db, 'shops', key))
    if (byId.exists()) return { id: byId.id, ...byId.data() }
  } catch {}
  // 3. Fallback cho chủ shop / Admin xem shop theo slug (kể cả khi đang ẩn)
  try {
    const bySlugAny = await getDocs(query(collection(db, 'shops'), where('slug', '==', key), limit(1)))
    if (!bySlugAny.empty) return { id: bySlugAny.docs[0].id, ...bySlugAny.docs[0].data() }
  } catch {}
  return null
}

export async function getMyShop(uid) {
  if (!uid) return null
  try {
    const direct = await getDoc(doc(db, 'shops', uid))
    if (direct.exists()) return { id: direct.id, ...direct.data() }
  } catch {}
  try {
    const q = await getDocs(query(collection(db, 'shops'), where('ownerId', '==', uid), limit(1)))
    if (!q.empty) return { id: q.docs[0].id, ...q.docs[0].data() }
  } catch {}
  try {
    const qActive = await getDocs(query(collection(db, 'shops'), where('ownerId', '==', uid), where('status', '==', 'active'), limit(1)))
    if (!qActive.empty) return { id: qActive.docs[0].id, ...qActive.docs[0].data() }
  } catch {}
  return null
}

export async function isShopSlugFree(slug, currentShopId = null) {
  if (!slug || slug.length < 2) return false
  try {
    const snap = await getDocs(query(
      collection(db, 'shops'),
      where('slug', '==', slug),
      where('status', '==', 'active'),
      limit(1)
    ))
    return snap.empty || snap.docs[0].id === currentShopId
  } catch {
    return true
  }
}

export async function listShops({ region = '', province = '', type = '', search = '', status = 'active', pageSize = 24, after = null } = {}) {
  const conds = []
  if (status && status !== 'all') conds.push(where('status', '==', status))
  const fetchLimit = Math.max(pageSize * 5, 150)
  if (after) conds.push(startAfter(after))
  conds.push(limit(fetchLimit))

  const snap = await getDocs(query(collection(db, 'shops'), ...conds))
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }))

  if (province) items = items.filter(s => s.province === province)
  if (region && !province) {
    const reg = REGIONS.find(r => r.value === region)
    if (reg) items = items.filter(s => reg.provinces.includes(s.province))
  }
  if (type) items = items.filter(s => s.type === type)
  items.sort((a, b) => (b.qualityScore || 0) - (a.qualityScore || 0) || (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
  if (search) {
    const kw = norm(search)
    items = items.filter(s => (s.searchText || norm(`${s.name} ${s.address} ${s.province}`)).includes(kw))
  }
  return {
    items,
    lastDoc: snap.docs[snap.docs.length - 1] || null,
    hasMore: snap.docs.length === fetchLimit,
  }
}

export async function saveShopProfile(shopId, ownerId, form, isAdmin = false) {
  const baseSlug = slugify(form.slug || form.name)
  let slug = baseSlug
  const free = await isShopSlugFree(slug, shopId)
  if (!free) slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`

  const province = form.province || detectProvince(form.address)
  const region   = getRegionByProvince(province)
  const sampleMenu = Array.isArray(form.sampleMenu)
    ? form.sampleMenu.filter(m => m.name?.trim()).map(m => ({
        name: m.name.trim(),
        price: parseInt(String(m.price || 0).replace(/\D/g, '')) || 0,
        category: m.category || 'Món chính',
        description: String(m.description || '').trim(),
      }))
    : []

  const logo = form.logo || form.images?.[0] || ''
  const cover = form.cover || form.spaceImages?.[0] || logo
  const menuPhotos = (form.menuPhotos || []).filter(u => typeof u === 'string' && u.startsWith('http'))
  const spaceImages = (form.spaceImages || []).filter(u => typeof u === 'string' && u.startsWith('http'))
  const qualityScore =
    (logo ? 30 : 0) + (form.phone ? 20 : 0) + (form.address ? 15 : 0) +
    (sampleMenu.length || menuPhotos.length ? 20 : 0) + (form.hours ? 10 : 0) + 5

  const payload = {
    name: String(form.name || '').trim(),
    slug,
    type: form.type || 'restaurant',
    veganType: (form.veganType || 'thuần chay').toLowerCase().trim(),
    priceRange: parseInt(form.priceRange) || 2,
    address: String(form.addressDetail?.fullAddress || form.address || '').trim(),
    addressDetail: form.addressDetail || null,
    district: form.addressDetail?.district || form.district || '',
    ward: form.addressDetail?.ward || form.ward || '',
    street: form.addressDetail?.street || form.street || '',
    province,
    region,
    phone: String(form.phone || '').trim(),
    zalo: String(form.zalo || form.phone || '').trim(),
    facebook: String(form.facebook || '').trim(),
    website: String(form.website || '').trim(),
    hours: String(form.hours || '').trim(),
    bio: String(form.bio || '').trim(),
    logo,
    cover,
    images: logo ? [logo] : [],
    spaceImages,
    menuPhotos,
    sampleMenu,
    lat: form.lat ? parseFloat(form.lat) : null,
    lng: form.lng ? parseFloat(form.lng) : null,
    pickupAvailable: form.pickupAvailable !== false,
    deliveryAvailable: form.deliveryAvailable !== false,
    bankName: String(form.bankName || '').trim(),
    bankAccount: String(form.bankAccount || '').trim(),
    bankOwner: String(form.bankOwner || '').trim(),
    qualityScore,
    searchText: norm(`${form.name} ${form.address} ${province}`),
    updatedAt: serverTimestamp(),
  }

  if (isAdmin) {
    if (form.verified !== undefined) payload.verified = Boolean(form.verified)
    if (form.status) payload.status = form.status
  }

  let finalId = shopId
  if (shopId) {
    const ref = doc(db, 'shops', shopId)
    const snap = await getDoc(ref)
    if (snap.exists()) {
      await updateDoc(ref, payload)
    } else {
      await setDoc(ref, {
        ...payload, ownerId: ownerId || null, avgRating: 0, reviewCount: 0,
        verified: isAdmin ? Boolean(form.verified) : false, status: 'active', createdAt: serverTimestamp(),
      })
    }
  } else {
    const ref = await addDoc(collection(db, 'shops'), {
      ...payload, ownerId: ownerId || null, avgRating: 0, reviewCount: 0,
      verified: isAdmin ? Boolean(form.verified) : false, status: 'active', createdAt: serverTimestamp(),
    })
    finalId = ref.id
  }

  if (ownerId && !isAdmin) {
    await updateUserSafe(ownerId, { shopId: finalId, shopSlug: slug }).catch(() => {})
  }
  return { id: finalId, slug, ...payload }
}

export async function adminUpdateShop(shopId, data) {
  await updateDoc(doc(db, 'shops', shopId), { ...data, updatedAt: serverTimestamp() })
}

export async function listMyShops(uid) {
  if (!uid) return []
  const map = new Map()
  try {
    const direct = await getDoc(doc(db, 'shops', uid))
    if (direct.exists()) map.set(direct.id, { id: direct.id, ...direct.data() })
  } catch {}
  try {
    const snap = await getDocs(query(collection(db, 'shops'), where('ownerId', '==', uid), limit(20)))
    snap.docs.forEach(d => map.set(d.id, { id: d.id, ...d.data() }))
  } catch {}
  return Array.from(map.values()).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
}

export async function deleteShop(shopId) {
  await deleteDoc(doc(db, 'shops', shopId))
}

export async function deleteShopWithProducts(shopId, ownerId = null, alsoDeleteProducts = true) {
  if (!shopId) return { remainingShops: [] }
  if (alsoDeleteProducts) {
    try {
      const snap = await getDocs(query(collection(db, 'products'), where('shopId', '==', shopId), limit(200)))
      await Promise.all(snap.docs.map(d => deleteDoc(doc(db, 'products', d.id)).catch(() => {})))
    } catch {}
  }
  await deleteDoc(doc(db, 'shops', shopId))
  let remainingShops = []
  if (ownerId) {
    remainingShops = (await listMyShops(ownerId)).filter(s => s.id !== shopId)
    const nextPrimary = remainingShops[0] || null
    await updateUserSafe(ownerId, {
      shopId: nextPrimary?.id || null,
      shopSlug: nextPrimary?.slug || null,
    }).catch(() => {})
  }
  return { remainingShops }
}

export async function submitClaimRequest({ shopId, shopName, userId, ownerName, ownerPhone, proofImage }) {
  const ref = await addDoc(collection(db, 'claim_requests'), {
    shopId, shopName, userId, ownerName, ownerPhone, proofImage: proofImage || '',
    status: 'pending', createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function listClaimRequests() {
  const snap = await getDocs(query(collection(db, 'claim_requests'), orderBy('createdAt', 'desc'), limit(100)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function resolveClaimRequest(claim, approved) {
  await updateDoc(doc(db, 'claim_requests', claim.id), { status: approved ? 'approved' : 'rejected', updatedAt: serverTimestamp() })
  if (approved && claim.shopId && claim.userId) {
    await updateDoc(doc(db, 'shops', claim.shopId), { ownerId: claim.userId, verified: true, updatedAt: serverTimestamp() })
    const shopSnap = await getDoc(doc(db, 'shops', claim.shopId))
    await updateDoc(doc(db, 'users', claim.userId), { shopId: claim.shopId, shopSlug: shopSnap.data()?.slug || null, updatedAt: serverTimestamp() }).catch(() => {})
  }
}

// ── PRODUCTS (SHOPEE-STYLE ORDERING & FILTERING) ──────────────────────────────
export async function countSellerProducts(sellerId) {
  if (!sellerId) return 0
  const snap = await getCountFromServer(query(collection(db, 'products'), where('sellerId', '==', sellerId)))
  return snap.data().count
}

export async function listProducts({
  category = '', province = '', region = '', search = '',
  minPrice = '', maxPrice = '', minRating = 0,
  sort = 'popular', // popular | newest | bestselling | rating | price_asc | price_desc
  sellerId = '', shopId = '', status = 'active', pageSize = 20, after = null,
} = {}) {
  // Chỉ dùng điều kiện bằng (==) KHÔNG kèm orderBy -> KHÔNG cần Composite Index & luôn khớp Firestore Security Rules!
  const conds = []
  if (shopId) {
    conds.push(where('shopId', '==', shopId))
    if (status && status !== 'all') conds.push(where('status', '==', status))
  } else if (sellerId) {
    conds.push(where('sellerId', '==', sellerId))
    if (status && status !== 'all') conds.push(where('status', '==', status))
  } else if (status && status !== 'all') {
    conds.push(where('status', '==', status))
  }

  const fetchLimit = Math.max(pageSize * 5, 120)
  if (after) conds.push(startAfter(after))
  conds.push(limit(fetchLimit))

  const snap = await getDocs(query(collection(db, 'products'), ...conds))
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }))

  if ((shopId || sellerId) && status && status !== 'all') {
    items = items.filter(p => p.status === status)
  }
  if (category) items = items.filter(p => p.category === category)
  if (province) items = items.filter(p => p.province === province)
  if (region && !province) {
    const reg = REGIONS.find(r => r.value === region)
    if (reg) items = items.filter(p => reg.provinces.includes(p.province))
  }
  if (minPrice !== '' && Number(minPrice) > 0) items = items.filter(p => getSaleInfo(p).finalPrice >= Number(minPrice))
  if (maxPrice !== '' && Number(maxPrice) > 0) items = items.filter(p => { const fp = getSaleInfo(p).finalPrice; return fp > 0 && fp <= Number(maxPrice) })
  if (minRating > 0) items = items.filter(p => (Number(p.rating) || 0) >= Number(minRating))
  if (search) {
    const kw = norm(search)
    items = items.filter(p => (p.searchText || norm(`${p.name} ${p.shopName} ${p.province}`)).includes(kw))
  }

  // Shopee-style deterministic ordering
  const tsOf = x => x.createdAt?.seconds || 0
  if (sort === 'newest') {
    items.sort((a, b) => tsOf(b) - tsOf(a))
  } else if (sort === 'bestselling') {
    items.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0) || (b.reviewCount || 0) - (a.reviewCount || 0))
  } else if (sort === 'rating') {
    items.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviewCount || 0) - (a.reviewCount || 0))
  } else if (sort === 'price_asc') {
    items.sort((a, b) => (getSaleInfo(a).finalPrice || 999999999) - (getSaleInfo(b).finalPrice || 999999999))
  } else if (sort === 'price_desc') {
    items.sort((a, b) => getSaleInfo(b).finalPrice - getSaleInfo(a).finalPrice)
  } else {
    // popular: featured first -> rating/sold -> newest
    items.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.soldCount || 0) - (a.soldCount || 0) || tsOf(b) - tsOf(a))
  }

  return {
    items,
    lastDoc: snap.docs[snap.docs.length - 1] || null,
    hasMore: snap.docs.length === fetchLimit,
  }
}

export async function getProduct(id) {
  if (!id) return null
  try {
    const snap = await getDoc(doc(db, 'products', id))
    return snap.exists() ? { id: snap.id, ...snap.data() } : null
  } catch { return null }
}

export async function createProduct(sellerId, shop, form, autoActive = true, isVip = false) {
  if (!isVip && sellerId && sellerId !== 'admin') {
    const currentCount = await countSellerProducts(sellerId)
    if (currentCount >= FREE_PRODUCT_LIMIT) {
      throw new Error(`Tài khoản thường chỉ được đăng tối đa ${FREE_PRODUCT_LIMIT} sản phẩm miễn phí.`)
    }
  }

  // Tự động tạo hồ sơ Nhà hàng/Shop nếu người bán chưa tạo -> tự động xuất hiện tại tab Nhà Hàng & Shop!
  let activeShop = shop
  if (!activeShop && sellerId && sellerId !== 'admin') {
    activeShop = await saveShopProfile(sellerId, sellerId, {
      name: form.shopName || 'Nhà hàng chay',
      type: 'restaurant',
      province: form.province || 'Chưa phân loại',
      phone: form.shopPhone || '',
      logo: form.images?.[0] || '',
    }).catch(() => null)
  }

  const rawPriceStr = String(form.price ?? '').replace(/\D/g, '')
  if (rawPriceStr === '') {
    throw new Error(`Vui lòng nhập giá bán (0đ cho quà tặng tri ân, hoặc từ ${MIN_PRODUCT_PRICE.toLocaleString('vi-VN')}đ trở lên).`)
  }
  const price = parseInt(rawPriceStr, 10) || 0
  if (price > 0 && price < MIN_PRODUCT_PRICE) {
    throw new Error(`Giá bán phải là 0đ (quà tặng tri ân) hoặc từ ${MIN_PRODUCT_PRICE.toLocaleString('vi-VN')}đ trở lên.`)
  }
  const rawSale = parseInt(String(form.salePrice || 0).replace(/\D/g, ''), 10) || 0
  if (price > 0 && rawSale > 0 && rawSale < MIN_PRODUCT_PRICE) {
    throw new Error(`Giá khuyến mãi phải từ ${MIN_PRODUCT_PRICE.toLocaleString('vi-VN')}đ trở lên (hoặc để trống).`)
  }
  if (price > 0 && rawSale >= price) {
    throw new Error('Giá khuyến mãi phải nhỏ hơn giá bán thường.')
  }
  const salePrice = (price > 0 && rawSale > 0) ? rawSale : 0
  const rawStockStr = form.stock === null || form.stock === undefined ? '' : String(form.stock).replace(/\D/g, '')
  const stock = rawStockStr === '' ? null : Math.max(0, parseInt(rawStockStr, 10) || 0)
  const tags = Array.isArray(form.tags)
    ? form.tags
    : String(form.tags || '').split(',').map(s => s.trim()).filter(Boolean)

  const shopName = activeShop?.name || form.shopName || 'Nhà hàng chay'
  const ref = await addDoc(collection(db, 'products'), {
    sellerId,
    shopId: activeShop?.id || sellerId,
    shopName,
    shopSlug: activeShop?.slug || null,
    shopPhone: activeShop?.phone || form.shopPhone || '',
    name: String(form.name || '').trim(),
    description: String(form.description || '').trim(),
    images: (form.images || []).filter(u => typeof u === 'string' && u.startsWith('http')),
    category: form.category || 'food',
    unit: String(form.unit || '').trim(),
    price,
    salePrice,
    originalPrice: 0,
    isFreeGift: price === 0,
    stock,
    priceNegotiable: false,
    shippingMethods: ['pickup', 'delivery'],
    province: form.province || activeShop?.province || 'Chưa phân loại',
    ward: form.ward || activeShop?.ward || '',
    isVegan: form.isVegan !== false,
    tags,
    rating: 0,
    reviewCount: 0,
    soldCount: 0,
    featured: false,
    status: 'active',
    searchText: norm(`${form.name} ${shopName} ${form.province || ''} ${tags.join(' ')}`),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateProduct(id, data) {
  const upd = { ...data, updatedAt: serverTimestamp() }
  if (data.price !== undefined) {
    const rawP = String(data.price ?? '').replace(/\D/g, '')
    if (rawP === '') throw new Error(`Vui lòng nhập giá bán (0đ hoặc tối thiểu ${MIN_PRODUCT_PRICE.toLocaleString('vi-VN')}đ).`)
    const p = parseInt(rawP, 10) || 0
    if (p > 0 && p < MIN_PRODUCT_PRICE) throw new Error(`Giá bán phải là 0đ (quà tặng tri ân) hoặc từ ${MIN_PRODUCT_PRICE.toLocaleString('vi-VN')}đ trở lên.`)
    upd.price = p
    upd.isFreeGift = p === 0
    upd.priceNegotiable = false
    upd.originalPrice = 0
    if (p === 0) upd.salePrice = 0
  }
  if (data.salePrice !== undefined && upd.price !== 0) {
    const sp = parseInt(String(data.salePrice || 0).replace(/\D/g, ''), 10) || 0
    if (sp > 0 && sp < MIN_PRODUCT_PRICE) throw new Error(`Giá khuyến mãi tối thiểu ${MIN_PRODUCT_PRICE.toLocaleString('vi-VN')}đ (hoặc để trống).`)
    if (upd.price !== undefined && sp >= upd.price) throw new Error('Giá khuyến mãi phải nhỏ hơn giá bán thường.')
    upd.salePrice = sp
    upd.originalPrice = 0
  }
  if (data.stock !== undefined) {
    const rawS = data.stock === null ? '' : String(data.stock).replace(/\D/g, '')
    upd.stock = rawS === '' ? null : Math.max(0, parseInt(rawS, 10) || 0)
  }
  if (data.images !== undefined) {
    upd.images = (data.images || []).filter(u => typeof u === 'string' && u.startsWith('http'))
  }
  if (data.tags !== undefined) {
    upd.tags = Array.isArray(data.tags)
      ? data.tags
      : String(data.tags || '').split(',').map(s => s.trim()).filter(Boolean)
  }
  if (data.name !== undefined) {
    upd.name = String(data.name).trim()
    upd.searchText = norm(`${upd.name} ${data.shopName || ''} ${data.province || ''} ${(upd.tags || []).join(' ')}`)
  }
  await updateDoc(doc(db, 'products', id), upd)
}

export async function deleteProduct(id) {
  await deleteDoc(doc(db, 'products', id))
}

// ── ORDERS (2-WAY SHIPPING QUOTE WORKFLOW) ────────────────────────────────────
function makeOrderCode() {
  const d = new Date()
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `DH${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}

export async function createOrder({
  buyerId, buyerName, buyerPhone, buyerAddress, buyerAddressDetail = null, buyerNote = '',
  sellerId, shopId, shopName, shopPhone,
  items, shippingMethod = 'delivery', paymentMethod = 'cash', bankInfo = null,
}) {
  // Kiểm tra tồn kho trước khi tạo đơn (nếu sản phẩm có cài đặt SL tồn kho)
  const stockUpdates = []
  for (const it of (items || [])) {
    if (!it.productId) continue
    const snap = await getDoc(doc(db, 'products', it.productId)).catch(() => null)
    if (snap && snap.exists()) {
      const pData = snap.data()
      if (typeof pData.stock === 'number') {
        const want = Math.max(1, Number(it.qty) || 1)
        if (pData.stock <= 0) throw new Error(`Sản phẩm "${pData.name || it.name}" hiện đã hết hàng.`)
        if (pData.stock < want) throw new Error(`Sản phẩm "${pData.name || it.name}" chỉ còn ${pData.stock} trong kho.`)
        stockUpdates.push({ productId: it.productId, nextStock: Math.max(0, pData.stock - want) })
      }
    }
  }

  const subtotal = items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 1), 0)
  const orderCode = makeOrderCode()
  const ref = await addDoc(collection(db, 'orders'), {
    orderCode,
    buyerId, buyerName, buyerPhone, buyerAddress, buyerAddressDetail, buyerNote,
    sellerId, shopId: shopId || sellerId, shopName, shopPhone: shopPhone || '',
    items, subtotal, shippingMethod, shippingFee: 0, shippingQuoteNote: '',
    totalVnd: subtotal, paymentMethod, bankInfo: paymentMethod === 'transfer' ? bankInfo : null,
    status: 'pending', cancelReason: '',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })

  // Tự động trừ tồn kho cho các sản phẩm có theo dõi SL tồn
  if (stockUpdates.length > 0) {
    await Promise.all(
      stockUpdates.map(u =>
        updateDoc(doc(db, 'products', u.productId), {
          stock: u.nextStock,
          updatedAt: serverTimestamp(),
        }).catch(() => {})
      )
    )
  }

  return { orderId: ref.id, orderCode }
}

export async function sendShippingQuote(orderId, subtotal, shippingFee, quoteNote = '') {
  const fee = Math.max(0, parseInt(String(shippingFee || 0).replace(/\D/g, '')) || 0)
  await updateDoc(doc(db, 'orders', orderId), {
    shippingFee: fee, shippingQuoteNote: String(quoteNote || '').trim(),
    totalVnd: (Number(subtotal) || 0) + fee, status: 'quoted',
    quotedAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })
}

export async function buyerConfirmShippingQuote(orderId) {
  await updateDoc(doc(db, 'orders', orderId), { status: 'preparing', buyerConfirmedAt: serverTimestamp(), updatedAt: serverTimestamp() })
}

export async function listOrdersByBuyer(buyerId) {
  const snap = await getDocs(query(collection(db, 'orders'), where('buyerId', '==', buyerId), limit(80)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
}

export async function listOrdersBySeller(sellerId) {
  const snap = await getDocs(query(collection(db, 'orders'), where('sellerId', '==', sellerId), limit(120)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
}

export async function listAllOrdersAdmin(limitN = 150) {
  const snap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(limitN)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function updateOrderStatus(orderId, status, cancelReason = '', actor = '') {
  const upd = { status, updatedAt: serverTimestamp() }
  if (cancelReason) upd.cancelReason = cancelReason
  if (status === 'cancelled') {
    upd.cancelledAt = serverTimestamp()
    if (actor) upd.cancelledBy = actor
  }
  if (status === 'shipping') upd.shippedAt = serverTimestamp()
  if (status === 'completed') {
    upd.completedAt = serverTimestamp()
    if (actor) upd.completedBy = actor
  }
  await updateDoc(doc(db, 'orders', orderId), upd)
}

export async function completeOrder(order, actor = 'buyer') {
  if (!order?.id) return
  if (order.status === 'completed' || order.status === 'cancelled') return
  await updateOrderStatus(order.id, 'completed', '', actor)
  // Tự động cộng lượt đã bán (soldCount) cho từng sản phẩm trong đơn
  if (Array.isArray(order.items)) {
    await Promise.all(
      order.items
        .filter(it => it.productId)
        .map(it =>
          updateDoc(doc(db, 'products', it.productId), {
            soldCount: increment(Math.max(1, Number(it.qty) || 1)),
            updatedAt: serverTimestamp(),
          }).catch(() => {})
        )
    )
  }
}

export async function cancelOrder(orderId, reason = '', actor = 'buyer') {
  const snap = await getDoc(doc(db, 'orders', orderId)).catch(() => null)
  const ord = snap && snap.exists() ? snap.data() : null
  await updateOrderStatus(orderId, 'cancelled', String(reason || '').trim() || 'Huỷ đơn', actor)
  // Tự động hoàn lại SL tồn kho khi huỷ đơn chưa hoàn thành
  if (ord && ord.status !== 'cancelled' && ord.status !== 'completed' && Array.isArray(ord.items)) {
    await Promise.all(
      ord.items
        .filter(it => it.productId)
        .map(async it => {
          const pSnap = await getDoc(doc(db, 'products', it.productId)).catch(() => null)
          if (pSnap && pSnap.exists() && typeof pSnap.data().stock === 'number') {
            const qty = Math.max(1, Number(it.qty) || 1)
            await updateDoc(doc(db, 'products', it.productId), {
              stock: increment(qty),
              updatedAt: serverTimestamp(),
            }).catch(() => {})
          }
        })
    )
  }
}

export async function deleteOrder(orderId) { await deleteDoc(doc(db, 'orders', orderId)) }

// ── COMMENTS / REVIEWS ────────────────────────────────────────────────────────
export async function listComments(targetType, targetId, limitN = 50) {
  try {
    const snap = await getDocs(query(
      collection(db, 'comments'),
      where('targetId', '==', targetId),
      where('status', '==', 'active'),
      limit(100)
    ))
    return snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(c => c.targetType === targetType)
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
      .slice(0, limitN)
  } catch { return [] }
}

export async function listAllCommentsAdmin(limitN = 120) {
  const snap = await getDocs(query(collection(db, 'comments'), orderBy('createdAt', 'desc'), limit(limitN)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function createComment({ targetType, targetId, userId, userName, rating = 5, content, images = [] }) {
  const bw = await getBadwords()
  if (bw.enabled && bw.words?.length) {
    const lower = content.toLowerCase()
    const hit = bw.words.find(w => w && lower.includes(w.toLowerCase()))
    if (hit) throw new Error(`Nội dung chứa từ không phù hợp: "${hit}"`)
  }
  const ref = await addDoc(collection(db, 'comments'), {
    targetType, targetId, userId, userName: userName || 'Thành viên',
    rating: parseInt(rating) || 5, content: content.trim(),
    images: (images || []).filter(u => typeof u === 'string' && u.startsWith('http')),
    status: 'active', createdAt: serverTimestamp(),
  })
  await recalcTargetStats(targetType, targetId).catch(() => {})
  return ref.id
}

export async function deleteComment(commentId, targetType, targetId) {
  await deleteDoc(doc(db, 'comments', commentId))
  if (targetType && targetId) await recalcTargetStats(targetType, targetId).catch(() => {})
}

async function recalcTargetStats(targetType, targetId) {
  const list = await listComments(targetType, targetId, 200)
  const rated = list.filter(c => c.rating > 0)
  const avg = rated.length ? Math.round((rated.reduce((s, c) => s + c.rating, 0) / rated.length) * 10) / 10 : 0
  if (targetType === 'product') {
    await updateDoc(doc(db, 'products', targetId), { rating: avg, reviewCount: rated.length, updatedAt: serverTimestamp() })
  } else if (targetType === 'shop') {
    await updateDoc(doc(db, 'shops', targetId), { avgRating: avg, reviewCount: rated.length, updatedAt: serverTimestamp() })
  }
}

// ── ARTICLES (ĂN CHAY SỐNG KHOẺ — NHÀ HÀNG & THÀNH VIÊN CÓ THỂ ĐĂNG) ─────────
export async function listArticles({ topic = '', authorId = '', shopId = '', status = 'published', pageSize = 30 } = {}) {
  try {
    const conds = []
    if (shopId) {
      conds.push(where('shopId', '==', shopId))
    } else if (authorId) {
      conds.push(where('authorId', '==', authorId))
    } else if (status && status !== 'all') {
      conds.push(where('status', '==', status))
    }
    conds.push(limit(Math.max(pageSize * 3, 120)))
    const snap = await getDocs(query(collection(db, 'articles'), ...conds))
    let items = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    if ((shopId || authorId) && status && status !== 'all') {
      items = items.filter(a => a.status === status)
    }
    if (topic) items = items.filter(a => (a.topic || a.category) === topic)
    items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
    return items.slice(0, pageSize)
  } catch {
    return []
  }
}

export async function getArticleBySlugOrId(slugOrId) {
  if (!slugOrId) return null
  const key = decodeURIComponent(String(slugOrId)).trim()
  try {
    const bySlugPub = await getDocs(query(
      collection(db, 'articles'),
      where('slug', '==', key),
      where('status', '==', 'published'),
      limit(1)
    ))
    if (!bySlugPub.empty) return { id: bySlugPub.docs[0].id, ...bySlugPub.docs[0].data() }
  } catch {}
  try {
    const byId = await getDoc(doc(db, 'articles', key))
    if (byId.exists()) return { id: byId.id, ...byId.data() }
  } catch {}
  try {
    const bySlugAny = await getDocs(query(collection(db, 'articles'), where('slug', '==', key), limit(1)))
    if (!bySlugAny.empty) return { id: bySlugAny.docs[0].id, ...bySlugAny.docs[0].data() }
  } catch {}
  return null
}

// Chuyển text thường thành đoạn HTML sạch (chống chèn script khi thành viên đăng)
function plainTextToSafeHtml(raw = '') {
  const escaped = String(raw)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return escaped
    .split(/\n\s*\n/)
    .map(p => `<p>${p.trim().replace(/\n/g, '<br/>')}</p>`)
    .filter(p => p !== '<p></p>')
    .join('')
}

export function htmlToPlainText(html = '') {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<\/(li|div|h[1-6]|p)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export async function createMemberArticle(authorId, authorName, shop, form) {
  const bw = await getBadwords()
  const fullText = `${form.title || ''} ${form.summary || ''} ${form.content || ''}`.toLowerCase()
  if (bw.enabled && bw.words?.length) {
    const hit = bw.words.find(w => w && fullText.includes(w.toLowerCase()))
    if (hit) throw new Error(`Bài viết chứa từ không phù hợp: "${hit}"`)
  }
  const slug = slugify(form.title) + '-' + Date.now().toString(36).slice(-4)
  const tags = String(form.tags || '').split(',').map(s => s.trim()).filter(Boolean)
  const rawContent = String(form.content || '').trim()

  await setDoc(doc(db, 'articles', slug), {
    title: String(form.title || '').trim(),
    slug,
    topic: form.topic || 'dinh-duong',
    summary: String(form.summary || '').trim(),
    contentText: rawContent,
    contentHtml: plainTextToSafeHtml(rawContent),
    coverImage: form.coverImage || '',
    tags,
    authorId,
    authorName: shop?.name || authorName || 'Thành viên',
    shopId: shop?.id || null,
    shopSlug: shop?.slug || null,
    status: 'published',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return slug
}

export async function updateMemberArticle(id, form) {
  const bw = await getBadwords()
  const fullText = `${form.title || ''} ${form.summary || ''} ${form.content || ''}`.toLowerCase()
  if (bw.enabled && bw.words?.length) {
    const hit = bw.words.find(w => w && fullText.includes(w.toLowerCase()))
    if (hit) throw new Error(`Bài viết chứa từ không phù hợp: "${hit}"`)
  }
  const tags = Array.isArray(form.tags)
    ? form.tags
    : String(form.tags || '').split(',').map(s => s.trim()).filter(Boolean)
  const rawContent = String(form.content || '').trim()

  await updateDoc(doc(db, 'articles', id), {
    title: String(form.title || '').trim(),
    topic: form.topic || 'dinh-duong',
    summary: String(form.summary || '').trim(),
    contentText: rawContent,
    contentHtml: plainTextToSafeHtml(rawContent),
    coverImage: form.coverImage || '',
    tags,
    updatedAt: serverTimestamp(),
  })
  return id
}

export async function saveArticle(id, form) {
  const slug = id || slugify(form.title) + '-' + Date.now().toString(36).slice(-4)
  const tags = Array.isArray(form.tags) ? form.tags : String(form.tags || '').split(',').map(s => s.trim()).filter(Boolean)
  await setDoc(doc(db, 'articles', slug), {
    title: String(form.title || '').trim(),
    slug,
    topic: form.topic || 'dinh-duong',
    summary: String(form.summary || '').trim(),
    contentHtml: form.contentHtml || '',
    coverImage: form.coverImage || '',
    tags,
    authorId: form.authorId || 'admin',
    authorName: form.authorName || 'Ban biên tập',
    status: form.status || 'published',
    createdAt: form.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true })
  return slug
}

export async function updateArticleStatus(id, status) {
  await updateDoc(doc(db, 'articles', id), { status, updatedAt: serverTimestamp() })
}

export async function deleteArticle(id) { await deleteDoc(doc(db, 'articles', id)) }

// ── REPORTS (BÁO CÁO VI PHẠM / GIAN LẬN / QUẢNG CÁO TRÁ HÌNH) ────────────────
export async function createReport({ targetType, targetId, targetTitle, targetOwnerId, reporterId, reporterName, reason, detail = '' }) {
  await addDoc(collection(db, 'reports'), {
    targetType, // 'article' | 'product' | 'shop'
    targetId,
    targetTitle: String(targetTitle || '').trim(),
    targetOwnerId: targetOwnerId || null,
    reporterId,
    reporterName: reporterName || 'Thành viên',
    reason,
    detail: String(detail || '').trim(),
    status: 'pending',
    createdAt: serverTimestamp(),
  })
}

export async function listReportsAdmin(limitN = 100) {
  const snap = await getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(limitN)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function resolveReportAdmin(reportId, status = 'resolved') {
  await updateDoc(doc(db, 'reports', reportId), { status, updatedAt: serverTimestamp() })
}

// ── CONFIG & VIP ──────────────────────────────────────────────────────────────
export async function getAdminContact() {
  try {
    const [sellerSnap, fbSnap] = await Promise.all([
      getDoc(doc(db, 'config', 'vip_seller')).catch(() => null),
      getDoc(doc(db, 'config', 'vip_facebook')).catch(() => null),
    ])
    const sPay = sellerSnap?.exists() ? (sellerSnap.data().payment || {}) : {}
    const fPay = fbSnap?.exists() ? (fbSnap.data().payment || {}) : {}
    const zalo = sPay.zaloAdmin || fPay.zaloAdmin || ADMIN_CONTACT.zaloUrl
    const phone = sPay.phoneAdmin || (zalo || '').replace(/\D/g, '') || ADMIN_CONTACT.phone
    return {
      zaloAdmin:  zalo,
      phoneAdmin: phone,
      note:       sellerSnap?.exists() ? (sellerSnap.data().note || '') : '',
    }
  } catch {
    return { zaloAdmin: ADMIN_CONTACT.zaloUrl, phoneAdmin: ADMIN_CONTACT.phone, note: '' }
  }
}

export async function getVipSellerConfig() {
  try {
    const snap = await getDoc(doc(db, 'config', 'vip_seller'))
    if (!snap.exists()) return DEFAULT_VIP_SELLER_CONFIG
    const d = snap.data()
    return {
      ...DEFAULT_VIP_SELLER_CONFIG, ...d,
      pricing: { ...DEFAULT_VIP_SELLER_CONFIG.pricing, ...(d.pricing || {}) },
      payment: { ...DEFAULT_VIP_SELLER_CONFIG.payment, ...(d.payment || {}) },
    }
  } catch { return DEFAULT_VIP_SELLER_CONFIG }
}

export async function saveVipSellerConfig(data) {
  await setDoc(doc(db, 'config', 'vip_seller'), { ...data, updatedAt: serverTimestamp() }, { merge: true })
}

export async function submitVipSellerRequest(data) {
  const ref = await addDoc(collection(db, 'vip_seller_requests'), {
    userId: data.userId, userName: String(data.userName || '').trim(), userEmail: String(data.userEmail || '').trim(),
    shopName: String(data.shopName || '').trim(), phone: String(data.phone || '').trim(),
    duration: data.duration || '1thang', price: Number(data.price) || 0,
    billUrl: data.billUrl || '', note: String(data.note || '').trim(),
    status: 'pending', adminReply: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function listMyVipSellerRequests(userId) {
  if (!userId) return []
  const snap = await getDocs(query(collection(db, 'vip_seller_requests'), where('userId', '==', userId), limit(20)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
}

export async function listAllVipSellerRequests() {
  const snap = await getDocs(query(collection(db, 'vip_seller_requests'), orderBy('createdAt', 'desc'), limit(100)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function resolveVipSellerRequest(req, approved, expiryDate = null, reply = '') {
  await updateDoc(doc(db, 'vip_seller_requests', req.id), { status: approved ? 'approved' : 'rejected', adminReply: reply, updatedAt: serverTimestamp() })
  if (approved && req.userId) {
    const { Timestamp } = await import('firebase/firestore')
    await updateDoc(doc(db, 'users', req.userId), { isVip: true, vipExpiry: expiryDate ? Timestamp.fromDate(new Date(expiryDate)) : null, updatedAt: serverTimestamp() })
  }
}

export async function getVipFbConfig() {
  try {
    const snap = await getDoc(doc(db, 'config', 'vip_facebook'))
    if (!snap.exists()) return DEFAULT_VIP_FB_CONFIG
    const d = snap.data()
    const dp = d.payment || {}
    // Chặn bảng giá cũ 50k/130k/230k/400k còn lưu trên Firestore trước bản v18 đè lên bảng giá mới 100k/300k/400k/600k
    const useSavedPricing = Number(d.pricingVersion) >= 2 && d.pricing
    return {
      ...DEFAULT_VIP_FB_CONFIG, ...d,
      pricing: useSavedPricing
        ? { ...DEFAULT_VIP_FB_CONFIG.pricing, ...d.pricing }
        : { ...DEFAULT_VIP_FB_CONFIG.pricing },
      payment: {
        bank:      dp.bank      || DEFAULT_VIP_FB_CONFIG.payment.bank,
        account:   dp.account   || DEFAULT_VIP_FB_CONFIG.payment.account,
        name:      dp.name      || DEFAULT_VIP_FB_CONFIG.payment.name,
        zaloAdmin: dp.zaloAdmin || DEFAULT_VIP_FB_CONFIG.payment.zaloAdmin,
      },
      messages: {
        yellow: d.messages?.yellow || DEFAULT_VIP_FB_CONFIG.messages.yellow,
        red:    d.messages?.red    || DEFAULT_VIP_FB_CONFIG.messages.red,
      },
    }
  } catch { return DEFAULT_VIP_FB_CONFIG }
}

export async function saveVipFbConfig(data) {
  await setDoc(doc(db, 'config', 'vip_facebook'), { ...data, pricingVersion: 2, updatedAt: serverTimestamp() }, { merge: true })
}
export async function getGroupTips() {
  try {
    const snap = await getDoc(doc(db, 'config', 'group_tips'))
    if (!snap.exists() || !snap.data().tips?.length) return DEFAULT_GROUP_TIPS
    return snap.data().tips
  } catch { return DEFAULT_GROUP_TIPS }
}
export async function saveGroupTips(tips) { await setDoc(doc(db, 'config', 'group_tips'), { tips, updatedAt: serverTimestamp() }, { merge: true }) }
export async function getBadwords() {
  try {
    const snap = await getDoc(doc(db, 'config', 'badwords'))
    return snap.exists() ? snap.data() : { words: [], enabled: true }
  } catch { return { words: [], enabled: true } }
}
export async function saveBadwords(words, enabled = true) { await setDoc(doc(db, 'config', 'badwords'), { words, enabled, updatedAt: serverTimestamp() }, { merge: true }) }

export async function submitVipFbRequest(data) {
  const ref = await addDoc(collection(db, 'vip_fb_requests'), {
    hoTen: String(data.hoTen || '').trim(), zalo: String(data.zalo || '').trim(), sdt: String(data.sdt || data.zalo || '').trim(),
    linkFacebook: String(data.linkFacebook || '').trim(), email: String(data.email || '').trim(), ghiChu: String(data.ghiChu || '').trim(),
    duration: data.duration || '1thang', price: Number(data.price) || 0, billUrl: data.billUrl || '',
    status: 'pending', adminReply: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  })
  return ref.id
}
export async function getVipFbRequest(id) {
  const snap = await getDoc(doc(db, 'vip_fb_requests', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

// ── ADMIN COUNTS ──────────────────────────────────────────────────────────────
export async function getAdminOverviewCounts() {
  const [products, pendingProducts, shops, articles, orders, pendingOrders, users, vipFbMembers, pendingVipFbReqs, pendingVipSellerReqs, claims, pendingReports] = await Promise.all([
    getCountFromServer(collection(db, 'products')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(query(collection(db, 'products'), where('status', '==', 'pending'))).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'shops')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'articles')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'orders')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(query(collection(db, 'orders'), where('status', '==', 'pending'))).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'users')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'vip_facebook_members')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(query(collection(db, 'vip_fb_requests'), where('status', '==', 'pending'))).then(s => s.data().count).catch(() => 0),
    getCountFromServer(query(collection(db, 'vip_seller_requests'), where('status', '==', 'pending'))).then(s => s.data().count).catch(() => 0),
    getCountFromServer(query(collection(db, 'claim_requests'), where('status', '==', 'pending'))).then(s => s.data().count).catch(() => 0),
    getCountFromServer(query(collection(db, 'reports'), where('status', '==', 'pending'))).then(s => s.data().count).catch(() => 0),
  ])
  return { products, pendingProducts, shops, articles, orders, pendingOrders, users, vipFbMembers, pendingVipFbReqs, pendingVipSellerReqs, claims, pendingReports }
}

// ── BULK PARSER ───────────────────────────────────────────────────────────────
function parseCSVLine(line) {
  const out = []; let cur = '', inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++ }
    else if (ch === '"') inQuotes = !inQuotes
    else if (ch === ',' && !inQuotes) { out.push(cur.trim()); cur = '' }
    else cur += ch
  }
  out.push(cur.trim()); return out
}

export async function parseBulkFile(input) {
  if (typeof input === 'string') { const p = JSON.parse(input.trim()); return Array.isArray(p) ? p : [p] }
  const name = input.name.toLowerCase()
  if (name.endsWith('.json')) { const p = JSON.parse(await input.text()); return Array.isArray(p) ? p : [p] }
  if (name.endsWith('.csv')) {
    const lines = (await input.text()).split(/\r?\n/).filter(l => l.trim())
    if (lines.length < 2) return []
    const headers = parseCSVLine(lines[0])
    return lines.slice(1).map(l => { const vals = parseCSVLine(l); const o = {}; headers.forEach((h, i) => { o[h] = vals[i] || '' }); return o })
  }
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const XLSX = await import('xlsx')
    const wb = XLSX.read(await input.arrayBuffer(), { type: 'array' })
    return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' })
  }
  throw new Error('Chỉ hỗ trợ file .json, .csv hoặc .xlsx')
}
