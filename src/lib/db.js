import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, startAfter, serverTimestamp,
  getCountFromServer,
} from 'firebase/firestore'
import { db } from './firebase'
import {
  norm, slugify, detectProvince, FREE_PRODUCT_LIMIT,
  DEFAULT_VIP_FB_CONFIG, DEFAULT_VIP_SELLER_CONFIG, DEFAULT_GROUP_TIPS,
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
  if (!snap.exists()) {
    const data = {
      uid: user.uid,
      displayName: extra.displayName || user.displayName || 'Thành viên mới',
      email: user.email || '',
      photoURL: user.photoURL || '',
      phone: extra.phone || '',
      zalo: extra.zalo || '',
      role: 'user',
      banned: false,
      isVip: false,
      vipExpiry: null,
      shopId: null,
      shopSlug: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    await setDoc(ref, data)
    return { id: user.uid, ...data }
  }
  return { id: snap.id, ...snap.data() }
}

export async function updateUserSafe(uid, data) {
  const clean = {}
  for (const k of ['displayName', 'phone', 'zalo', 'photoURL', 'shopId', 'shopSlug']) {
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

// ── SHOPS (UNIFIED: NHÀ BÁN HÀNG = NHÀ HÀNG / QUÁN CHAY) ──────────────────────
export async function getShopByIdOrSlug(idOrSlug) {
  if (!idOrSlug) return null
  const byId = await getDoc(doc(db, 'shops', idOrSlug))
  if (byId.exists()) return { id: byId.id, ...byId.data() }
  const bySlug = await getDocs(query(collection(db, 'shops'), where('slug', '==', idOrSlug), limit(1)))
  if (!bySlug.empty) return { id: bySlug.docs[0].id, ...bySlug.docs[0].data() }
  return null
}

export async function getMyShop(uid) {
  if (!uid) return null
  const direct = await getDoc(doc(db, 'shops', uid))
  if (direct.exists()) return { id: direct.id, ...direct.data() }
  const q = await getDocs(query(collection(db, 'shops'), where('ownerId', '==', uid), limit(1)))
  if (!q.empty) return { id: q.docs[0].id, ...q.docs[0].data() }
  return null
}

export async function isShopSlugFree(slug, currentShopId = null) {
  if (!slug || slug.length < 2) return false
  const snap = await getDocs(query(collection(db, 'shops'), where('slug', '==', slug), limit(1)))
  return snap.empty || snap.docs[0].id === currentShopId
}

export async function listShops({ province = '', type = '', search = '', status = 'active', pageSize = 20, after = null } = {}) {
  const conds = []
  if (status && status !== 'all') conds.push(where('status', '==', status))
  if (province) conds.push(where('province', '==', province))
  else if (type) conds.push(where('type', '==', type))
  conds.push(orderBy('qualityScore', 'desc'))

  const fetchLimit = (search || (province && type)) ? 120 : pageSize
  if (after) conds.push(startAfter(after))
  conds.push(limit(fetchLimit))

  const snap = await getDocs(query(collection(db, 'shops'), ...conds))
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }))

  if (province && type) items = items.filter(s => s.type === type)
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
    (sampleMenu.length || menuPhotos.length ? 20 : 0) + (form.hours ? 10 : 0)

  const payload = {
    name: String(form.name || '').trim(),
    slug,
    type: form.type || 'restaurant',
    veganType: (form.veganType || 'thuần chay').toLowerCase().trim(),
    priceRange: parseInt(form.priceRange) || 2,
    address: String(form.address || '').trim(),
    province,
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
        ...payload,
        ownerId: ownerId || null,
        avgRating: 0,
        reviewCount: 0,
        verified: isAdmin ? Boolean(form.verified) : false,
        status: 'active',
        createdAt: serverTimestamp(),
      })
    }
  } else {
    const ref = await addDoc(collection(db, 'shops'), {
      ...payload,
      ownerId: ownerId || null,
      avgRating: 0,
      reviewCount: 0,
      verified: isAdmin ? Boolean(form.verified) : false,
      status: 'active',
      createdAt: serverTimestamp(),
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

export async function deleteShop(shopId) {
  await deleteDoc(doc(db, 'shops', shopId))
}

export async function submitClaimRequest({ shopId, shopName, userId, ownerName, ownerPhone, proofImage }) {
  const ref = await addDoc(collection(db, 'claim_requests'), {
    shopId, shopName, userId, ownerName, ownerPhone,
    proofImage: proofImage || '',
    status: 'pending',
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function listClaimRequests() {
  const snap = await getDocs(query(collection(db, 'claim_requests'), orderBy('createdAt', 'desc'), limit(100)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function resolveClaimRequest(claim, approved) {
  await updateDoc(doc(db, 'claim_requests', claim.id), {
    status: approved ? 'approved' : 'rejected',
    updatedAt: serverTimestamp(),
  })
  if (approved && claim.shopId && claim.userId) {
    await updateDoc(doc(db, 'shops', claim.shopId), {
      ownerId: claim.userId,
      verified: true,
      updatedAt: serverTimestamp(),
    })
    const shopSnap = await getDoc(doc(db, 'shops', claim.shopId))
    await updateDoc(doc(db, 'users', claim.userId), {
      shopId: claim.shopId,
      shopSlug: shopSnap.data()?.slug || null,
      updatedAt: serverTimestamp(),
    }).catch(() => {})
  }
}

// ── PRODUCTS (FREE LIMIT = 10; >10 REQUIRES VIP) ──────────────────────────────
export async function countSellerProducts(sellerId) {
  if (!sellerId) return 0
  const snap = await getCountFromServer(query(collection(db, 'products'), where('sellerId', '==', sellerId)))
  return snap.data().count
}

export async function listProducts({ category = '', province = '', shipping = '', search = '', sellerId = '', shopId = '', status = 'active', pageSize = 20, after = null } = {}) {
  const conds = []
  if (shopId) {
    conds.push(where('shopId', '==', shopId))
    if (status && status !== 'all') conds.push(where('status', '==', status))
    conds.push(orderBy('createdAt', 'desc'))
  } else if (sellerId) {
    conds.push(where('sellerId', '==', sellerId))
    if (status && status !== 'all') conds.push(where('status', '==', status))
    conds.push(orderBy('createdAt', 'desc'))
  } else {
    if (status && status !== 'all') conds.push(where('status', '==', status))
    if (shipping) conds.push(where('shippingMethods', 'array-contains', shipping))
    else if (category) conds.push(where('category', '==', category))
    else if (province) conds.push(where('province', '==', province))
    if (!shipping && !category && !province && status === 'active') conds.push(orderBy('featured', 'desc'))
    conds.push(orderBy('createdAt', 'desc'))
  }

  const needsClientFilter = Boolean(search || (shipping && (category || province)) || (category && province))
  const fetchLimit = needsClientFilter ? Math.max(pageSize * 4, 80) : pageSize
  if (after) conds.push(startAfter(after))
  conds.push(limit(fetchLimit))

  const snap = await getDocs(query(collection(db, 'products'), ...conds))
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }))

  if (shipping && category) items = items.filter(p => p.category === category)
  if ((shipping || category) && province) items = items.filter(p => p.province === province)
  if (search) {
    const kw = norm(search)
    items = items.filter(p => (p.searchText || norm(`${p.name} ${p.shopName}`)).includes(kw))
  }

  return {
    items,
    lastDoc: snap.docs[snap.docs.length - 1] || null,
    hasMore: snap.docs.length === fetchLimit,
  }
}

export async function getProduct(id) {
  const snap = await getDoc(doc(db, 'products', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function createProduct(sellerId, shop, form, autoActive = true, isVip = false) {
  if (!isVip && sellerId && sellerId !== 'admin') {
    const currentCount = await countSellerProducts(sellerId)
    if (currentCount >= FREE_PRODUCT_LIMIT) {
      throw new Error(`Tài khoản thường chỉ được đăng tối đa ${FREE_PRODUCT_LIMIT} sản phẩm miễn phí. Vui lòng đăng ký VIP để đăng không giới hạn.`)
    }
  }

  const price = form.priceNegotiable ? 0 : (parseInt(String(form.price || 0).replace(/\D/g, '')) || 0)
  const originalPrice = parseInt(String(form.originalPrice || 0).replace(/\D/g, '')) || 0
  const rawMethods = Array.isArray(form.shippingMethods) && form.shippingMethods.length
    ? form.shippingMethods
    : ['pickup', 'delivery']
  const methods = [...new Set(rawMethods.map(m => (m === 'express' || m === 'standard') ? 'delivery' : m))]
  const tags = Array.isArray(form.tags)
    ? form.tags
    : String(form.tags || '').split(',').map(s => s.trim()).filter(Boolean)

  const shopName = shop?.name || form.shopName || 'Nhà hàng chay'
  const ref = await addDoc(collection(db, 'products'), {
    sellerId,
    shopId: shop?.id || sellerId,
    shopName,
    shopSlug: shop?.slug || null,
    shopPhone: shop?.phone || form.shopPhone || '',
    name: String(form.name || '').trim(),
    description: String(form.description || '').trim(),
    images: (form.images || []).filter(u => typeof u === 'string' && u.startsWith('http')),
    category: form.category || 'food',
    unit: String(form.unit || '').trim(),
    price,
    originalPrice: originalPrice > price ? originalPrice : 0,
    priceNegotiable: price === 0,
    shippingMethods: methods, // ['pickup', 'delivery']
    province: form.province || shop?.province || 'Chưa phân loại',
    isVegan: form.isVegan !== false,
    tags,
    rating: 0,
    reviewCount: 0,
    soldCount: 0,
    featured: false,
    status: autoActive ? 'active' : 'pending',
    searchText: norm(`${form.name} ${shopName} ${tags.join(' ')}`),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateProduct(id, data) {
  const upd = { ...data, updatedAt: serverTimestamp() }
  if (data.name !== undefined) {
    upd.searchText = norm(`${data.name} ${data.shopName || ''} ${(data.tags || []).join(' ')}`)
  }
  await updateDoc(doc(db, 'products', id), upd)
}

export async function deleteProduct(id) {
  await deleteDoc(doc(db, 'products', id))
}

// ── ORDERS (2-WAY QUOTE WORKFLOW: PICKUP FREE | DELIVERY QUOTE -> CONFIRM) ────
function makeOrderCode() {
  const d = new Date()
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `DH${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}

export async function createOrder({
  buyerId, buyerName, buyerPhone, buyerAddress, buyerNote = '',
  sellerId, shopId, shopName, shopPhone,
  items, shippingMethod = 'delivery', // 'pickup' | 'delivery'
  paymentMethod = 'cash',             // 'cash' | 'transfer'
  bankInfo = null,
}) {
  const subtotal = items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 1), 0)
  const orderCode = makeOrderCode()

  const ref = await addDoc(collection(db, 'orders'), {
    orderCode,
    buyerId, buyerName, buyerPhone, buyerAddress, buyerNote,
    sellerId, shopId: shopId || sellerId, shopName, shopPhone: shopPhone || '',
    items,
    subtotal,
    shippingMethod, // pickup (miễn phí) | delivery (nhà hàng báo giá)
    shippingFee: 0,
    shippingQuoteNote: '',
    totalVnd: subtotal,
    paymentMethod,  // cash | transfer (các bên tự thoả thuận)
    bankInfo: paymentMethod === 'transfer' ? bankInfo : null,
    status: 'pending',
    cancelReason: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return { orderId: ref.id, orderCode }
}

// Bước 2 (Giao tận nơi): Nhà hàng nhập phí giao hàng & gửi báo giá cho khách xác nhận
export async function sendShippingQuote(orderId, subtotal, shippingFee, quoteNote = '') {
  const fee = Math.max(0, parseInt(String(shippingFee || 0).replace(/\D/g, '')) || 0)
  await updateDoc(doc(db, 'orders', orderId), {
    shippingFee: fee,
    shippingQuoteNote: String(quoteNote || '').trim(),
    totalVnd: (Number(subtotal) || 0) + fee,
    status: 'quoted',
    quotedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

// Bước 3 (Giao tận nơi): Khách xác nhận đồng ý phí ship -> Nhà hàng chuẩn bị hàng
export async function buyerConfirmShippingQuote(orderId) {
  await updateDoc(doc(db, 'orders', orderId), {
    status: 'preparing',
    buyerConfirmedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function listOrdersByBuyer(buyerId) {
  const snap = await getDocs(query(collection(db, 'orders'), where('buyerId', '==', buyerId), orderBy('createdAt', 'desc'), limit(50)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function listOrdersBySeller(sellerId) {
  const snap = await getDocs(query(collection(db, 'orders'), where('sellerId', '==', sellerId), orderBy('createdAt', 'desc'), limit(100)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function listAllOrdersAdmin(limitN = 150) {
  const snap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(limitN)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function updateOrderStatus(orderId, status, cancelReason = '') {
  const upd = { status, updatedAt: serverTimestamp() }
  if (cancelReason) upd.cancelReason = cancelReason
  if (status === 'shipping') upd.shippedAt = serverTimestamp()
  if (status === 'completed') upd.completedAt = serverTimestamp()
  await updateDoc(doc(db, 'orders', orderId), upd)
}

export async function deleteOrder(orderId) {
  await deleteDoc(doc(db, 'orders', orderId))
}

// ── COMMENTS / REVIEWS ────────────────────────────────────────────────────────
export async function listComments(targetType, targetId, limitN = 50) {
  const snap = await getDocs(query(
    collection(db, 'comments'),
    where('targetType', '==', targetType),
    where('targetId', '==', targetId),
    where('status', '==', 'active'),
    orderBy('createdAt', 'desc'),
    limit(limitN)
  ))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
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

// ── ARTICLES ──────────────────────────────────────────────────────────────────
export async function listArticles({ status = 'published', pageSize = 20 } = {}) {
  const conds = []
  if (status && status !== 'all') conds.push(where('status', '==', status))
  conds.push(orderBy('createdAt', 'desc'))
  conds.push(limit(pageSize))
  const snap = await getDocs(query(collection(db, 'articles'), ...conds))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function getArticleBySlugOrId(slugOrId) {
  const byId = await getDoc(doc(db, 'articles', slugOrId))
  if (byId.exists()) return { id: byId.id, ...byId.data() }
  const bySlug = await getDocs(query(collection(db, 'articles'), where('slug', '==', slugOrId), limit(1)))
  if (!bySlug.empty) return { id: bySlug.docs[0].id, ...bySlug.docs[0].data() }
  return null
}

export async function saveArticle(id, form) {
  const slug = id || slugify(form.title) + '-' + Date.now().toString(36).slice(-4)
  const tags = Array.isArray(form.tags) ? form.tags : String(form.tags || '').split(',').map(s => s.trim()).filter(Boolean)
  await setDoc(doc(db, 'articles', slug), {
    title: String(form.title || '').trim(), slug,
    summary: String(form.summary || '').trim(), contentHtml: form.contentHtml || '',
    category: 'suc-khoe-dinh-duong', coverImage: form.coverImage || '', tags,
    authorName: form.authorName || 'Ban biên tập', status: form.status || 'published',
    createdAt: form.createdAt || serverTimestamp(), updatedAt: serverTimestamp(),
  }, { merge: true })
  return slug
}

export async function deleteArticle(id) {
  await deleteDoc(doc(db, 'articles', id))
}

// ── CONFIG & VIP ──────────────────────────────────────────────────────────────
export async function getVipFbConfig() {
  try {
    const snap = await getDoc(doc(db, 'config', 'vip_facebook'))
    if (!snap.exists()) return DEFAULT_VIP_FB_CONFIG
    const d = snap.data()
    return {
      ...DEFAULT_VIP_FB_CONFIG, ...d,
      pricing: { ...DEFAULT_VIP_FB_CONFIG.pricing, ...(d.pricing || {}) },
      payment: { ...DEFAULT_VIP_FB_CONFIG.payment, ...(d.payment || {}) },
      messages: { ...DEFAULT_VIP_FB_CONFIG.messages, ...(d.messages || {}) },
    }
  } catch { return DEFAULT_VIP_FB_CONFIG }
}

export async function saveVipFbConfig(data) {
  await setDoc(doc(db, 'config', 'vip_facebook'), { ...data, updatedAt: serverTimestamp() }, { merge: true })
}

export async function getGroupTips() {
  try {
    const snap = await getDoc(doc(db, 'config', 'group_tips'))
    if (!snap.exists() || !snap.data().tips?.length) return DEFAULT_GROUP_TIPS
    return snap.data().tips
  } catch { return DEFAULT_GROUP_TIPS }
}

export async function saveGroupTips(tips) {
  await setDoc(doc(db, 'config', 'group_tips'), { tips, updatedAt: serverTimestamp() }, { merge: true })
}

export async function getBadwords() {
  try {
    const snap = await getDoc(doc(db, 'config', 'badwords'))
    return snap.exists() ? snap.data() : { words: [], enabled: true }
  } catch { return { words: [], enabled: true } }
}

export async function saveBadwords(words, enabled = true) {
  await setDoc(doc(db, 'config', 'badwords'), { words, enabled, updatedAt: serverTimestamp() }, { merge: true })
}

export async function submitVipFbRequest(data) {
  const ref = await addDoc(collection(db, 'vip_fb_requests'), {
    hoTen: String(data.hoTen || '').trim(),
    zalo: String(data.zalo || '').trim(),
    sdt: String(data.sdt || data.zalo || '').trim(),
    linkFacebook: String(data.linkFacebook || '').trim(),
    email: String(data.email || '').trim(),
    ghiChu: String(data.ghiChu || '').trim(),
    duration: data.duration || '1thang',
    price: Number(data.price) || 0,
    billUrl: data.billUrl || '',
    status: 'pending',
    adminReply: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function getVipFbRequest(id) {
  const snap = await getDoc(doc(db, 'vip_fb_requests', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}


// ── VIP MEMBER WEBSITE (>10 SẢN PHẨM) — TÁCH BIỆT HOÀN TOÀN VIP FACEBOOK ─────

export async function getAdminContact() {
  try {
    const [sellerSnap, fbSnap] = await Promise.all([
      getDoc(doc(db, 'config', 'vip_seller')).catch(() => null),
      getDoc(doc(db, 'config', 'vip_facebook')).catch(() => null),
    ])
    const sPay = sellerSnap?.exists() ? (sellerSnap.data().payment || {}) : {}
    const fPay = fbSnap?.exists() ? (fbSnap.data().payment || {}) : {}
    return {
      zaloAdmin:  sPay.zaloAdmin  || fPay.zaloAdmin  || '',
      phoneAdmin: sPay.phoneAdmin || (sPay.zaloAdmin || fPay.zaloAdmin || '').replace(/\D/g, '') || '',
      note:       sellerSnap?.exists() ? (sellerSnap.data().note || '') : '',
    }
  } catch {
    return { zaloAdmin: '', phoneAdmin: '', note: '' }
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
    userId: data.userId,
    userName: String(data.userName || '').trim(),
    userEmail: String(data.userEmail || '').trim(),
    shopName: String(data.shopName || '').trim(),
    phone: String(data.phone || '').trim(),
    duration: data.duration || '1thang',
    price: Number(data.price) || 0,
    billUrl: data.billUrl || '',
    note: String(data.note || '').trim(),
    status: 'pending',
    adminReply: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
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
  await updateDoc(doc(db, 'vip_seller_requests', req.id), {
    status: approved ? 'approved' : 'rejected',
    adminReply: reply,
    updatedAt: serverTimestamp(),
  })
  if (approved && req.userId) {
    const { Timestamp } = await import('firebase/firestore')
    await updateDoc(doc(db, 'users', req.userId), {
      isVip: true,
      vipExpiry: expiryDate ? Timestamp.fromDate(new Date(expiryDate)) : null,
      updatedAt: serverTimestamp(),
    })
  }
}

// ── ADMIN OVERVIEW COUNTS ─────────────────────────────────────────────────────
export async function getAdminOverviewCounts() {
  const [products, pendingProducts, shops, articles, orders, pendingOrders, users, vipFbMembers, pendingVipFbReqs, pendingVipSellerReqs, claims] = await Promise.all([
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
  ])
  return { products, pendingProducts, shops, articles, orders, pendingOrders, users, vipFbMembers, pendingVipFbReqs, pendingVipSellerReqs, claims }
}

// ── BULK PARSER ───────────────────────────────────────────────────────────────
function parseCSVLine(line) {
  const out = []
  let cur = '', inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++ }
    else if (ch === '"') inQuotes = !inQuotes
    else if (ch === ',' && !inQuotes) { out.push(cur.trim()); cur = '' }
    else cur += ch
  }
  out.push(cur.trim())
  return out
}

export async function parseBulkFile(input) {
  if (typeof input === 'string') {
    const parsed = JSON.parse(input.trim())
    return Array.isArray(parsed) ? parsed : [parsed]
  }
  const name = input.name.toLowerCase()
  if (name.endsWith('.json')) {
    const parsed = JSON.parse(await input.text())
    return Array.isArray(parsed) ? parsed : [parsed]
  }
  if (name.endsWith('.csv')) {
    const lines = (await input.text()).split(/\r?\n/).filter(l => l.trim())
    if (lines.length < 2) return []
    const headers = parseCSVLine(lines[0])
    return lines.slice(1).map(l => {
      const vals = parseCSVLine(l)
      const obj = {}
      headers.forEach((h, i) => { obj[h] = vals[i] || '' })
      return obj
    })
  }
  if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
    const XLSX = await import('xlsx')
    const wb = XLSX.read(await input.arrayBuffer(), { type: 'array' })
    const ws = wb.Sheets[wb.SheetNames[0]]
    return XLSX.utils.sheet_to_json(ws, { defval: '' })
  }
  throw new Error('Chỉ hỗ trợ file .json, .csv hoặc .xlsx')
}
