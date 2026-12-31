import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, startAfter, serverTimestamp, Timestamp,
  getCountFromServer,
} from 'firebase/firestore'
import { db } from './firebase'
import {
  norm, slugify, detectProvince,
  DEFAULT_VIP_FB_CONFIG, DEFAULT_GROUP_TIPS,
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
  for (const k of ['displayName', 'phone', 'zalo', 'photoURL', 'shopSlug']) {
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

// ── SHOPS (docId = uid, public storefront) ────────────────────────────────────
export async function getShopByUid(uid) {
  if (!uid) return null
  const snap = await getDoc(doc(db, 'shops', uid))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export async function getShopBySlug(slug) {
  if (!slug) return null
  const snap = await getDocs(query(collection(db, 'shops'), where('slug', '==', slug), limit(1)))
  if (snap.empty) return null
  return { id: snap.docs[0].id, ...snap.docs[0].data() }
}

export async function isShopSlugFree(slug, currentUid) {
  if (!slug || slug.length < 3) return false
  const snap = await getDocs(query(collection(db, 'shops'), where('slug', '==', slug), limit(1)))
  return snap.empty || snap.docs[0].id === currentUid
}

export async function saveShop(uid, data) {
  const slug = slugify(data.slug || data.name || uid.slice(0, 8))
  const ok = await isShopSlugFree(slug, uid)
  if (!ok) throw new Error('Đường dẫn shop này đã có người dùng, hãy chọn tên khác')

  const ref = doc(db, 'shops', uid)
  const existing = await getDoc(ref)
  const payload = {
    uid,
    slug,
    name: String(data.name || '').trim(),
    type: data.type || 'shop', // restaurant | shop | personal
    bio: String(data.bio || '').trim(),
    logo: data.logo || '',
    cover: data.cover || '',
    phone: String(data.phone || '').trim(),
    zalo: String(data.zalo || data.phone || '').trim(),
    facebook: String(data.facebook || '').trim(),
    province: data.province || '',
    address: String(data.address || '').trim(),
    deliveryNation: Boolean(data.deliveryNation),
    bankName: String(data.bankName || '').trim(),
    bankAccount: String(data.bankAccount || '').trim(),
    bankOwner: String(data.bankOwner || '').trim(),
    updatedAt: serverTimestamp(),
  }

  if (!existing.exists()) {
    await setDoc(ref, { ...payload, verified: false, status: 'active', createdAt: serverTimestamp() })
  } else {
    await updateDoc(ref, payload)
  }
  await updateUserSafe(uid, { shopSlug: slug }).catch(() => {})
  return { id: uid, ...payload }
}

export async function listShopsAdmin(limitN = 200) {
  const snap = await getDocs(query(collection(db, 'shops'), orderBy('createdAt', 'desc'), limit(limitN)))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function adminUpdateShop(uid, data) {
  await updateDoc(doc(db, 'shops', uid), { ...data, updatedAt: serverTimestamp() })
}

// ── PRODUCTS ──────────────────────────────────────────────────────────────────
export async function listProducts({ category = '', province = '', search = '', sellerId = '', status = 'active', pageSize = 20, after = null } = {}) {
  const conds = []
  if (sellerId) {
    conds.push(where('sellerId', '==', sellerId))
    if (status && status !== 'all') conds.push(where('status', '==', status))
    conds.push(orderBy('createdAt', 'desc'))
  } else {
    if (status && status !== 'all') conds.push(where('status', '==', status))
    if (category) conds.push(where('category', '==', category))
    else if (province) conds.push(where('province', '==', province))
    if (!category && !province && status === 'active') conds.push(orderBy('featured', 'desc'))
    conds.push(orderBy('createdAt', 'desc'))
  }

  const fetchLimit = (search || (category && province)) ? Math.max(pageSize * 4, 80) : pageSize
  if (after) conds.push(startAfter(after))
  conds.push(limit(fetchLimit))

  const snap = await getDocs(query(collection(db, 'products'), ...conds))
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }))

  if (category && province) items = items.filter(p => p.province === province)
  if (search) {
    const kw = norm(search)
    items = items.filter(p =>
      (p.searchText || norm(`${p.name} ${p.sellerName}`)).includes(kw)
    )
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

export async function createProduct(sellerId, shop, form, autoActive = true) {
  const price = form.priceNegotiable ? 0 : (parseInt(String(form.price || 0).replace(/\D/g, '')) || 0)
  const originalPrice = parseInt(String(form.originalPrice || 0).replace(/\D/g, '')) || 0
  const shippingFee = parseInt(String(form.shippingFee || 0).replace(/\D/g, '')) || 0
  const tags = Array.isArray(form.tags)
    ? form.tags
    : String(form.tags || '').split(',').map(s => s.trim()).filter(Boolean)

  const ref = await addDoc(collection(db, 'products'), {
    sellerId,
    sellerName: shop?.name || form.sellerName || 'Người bán',
    sellerSlug: shop?.slug || null,
    sellerPhone: shop?.phone || form.sellerPhone || '',
    restaurantId: form.restaurantId || null,
    name: String(form.name || '').trim(),
    description: String(form.description || '').trim(),
    images: (form.images || []).filter(u => typeof u === 'string' && u.startsWith('http')),
    category: form.category || 'food',
    unit: String(form.unit || '').trim(),
    price,
    originalPrice: originalPrice > price ? originalPrice : 0,
    priceNegotiable: price === 0,
    shippingFee,
    deliveryMode: form.deliveryMode || 'both',
    province: form.province || shop?.province || 'Chưa phân loại',
    isVegan: form.isVegan !== false,
    tags,
    rating: 0,
    reviewCount: 0,
    soldCount: 0,
    featured: false,
    status: autoActive ? 'active' : 'pending',
    searchText: norm(`${form.name} ${shop?.name || ''} ${tags.join(' ')}`),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateProduct(id, data) {
  const upd = { ...data, updatedAt: serverTimestamp() }
  if (data.name !== undefined) {
    upd.searchText = norm(`${data.name} ${data.sellerName || ''} ${(data.tags || []).join(' ')}`)
  }
  await updateDoc(doc(db, 'products', id), upd)
}

export async function deleteProduct(id) {
  await deleteDoc(doc(db, 'products', id))
}

// ── RESTAURANTS (NO MAP, NO GPS, PAGINATED 20/PAGE -> $0 FIRESTORE) ──────────
export async function listRestaurants({ province = '', type = '', search = '', status = 'active', pageSize = 20, after = null } = {}) {
  const conds = []
  if (status && status !== 'all') conds.push(where('status', '==', status))
  if (province) conds.push(where('province', '==', province))
  else if (type) conds.push(where('type', '==', type))
  conds.push(orderBy('qualityScore', 'desc'))

  const fetchLimit = (search || (province && type)) ? 120 : pageSize
  if (after) conds.push(startAfter(after))
  conds.push(limit(fetchLimit))

  const snap = await getDocs(query(collection(db, 'restaurants'), ...conds))
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }))

  if (province && type) items = items.filter(r => r.type === type)
  if (search) {
    const kw = norm(search)
    items = items.filter(r => (r.searchText || norm(`${r.name} ${r.address}`)).includes(kw))
  }

  return {
    items,
    lastDoc: snap.docs[snap.docs.length - 1] || null,
    hasMore: snap.docs.length === fetchLimit,
  }
}

export async function getRestaurantBySlugOrId(slugOrId) {
  if (!slugOrId) return null
  const byId = await getDoc(doc(db, 'restaurants', slugOrId))
  if (byId.exists()) return { id: byId.id, ...byId.data() }
  const bySlug = await getDocs(query(collection(db, 'restaurants'), where('slug', '==', slugOrId), limit(1)))
  if (!bySlug.empty) return { id: bySlug.docs[0].id, ...bySlug.docs[0].data() }
  return null
}

export async function createRestaurant(form, ownerId = null) {
  const baseSlug = slugify(form.name)
  const dup = await getDocs(query(collection(db, 'restaurants'), where('slug', '==', baseSlug), limit(1)))
  const slug = dup.empty ? baseSlug : `${baseSlug}-${Date.now().toString(36)}`
  const province = form.province || detectProvince(form.address)
  const images = (form.images || []).filter(u => typeof u === 'string' && u.startsWith('http'))
  const menuPhotos = (form.menuPhotos || []).filter(u => typeof u === 'string' && u.startsWith('http'))
  const spaceImages = (form.spaceImages || []).filter(u => typeof u === 'string' && u.startsWith('http'))
  const sampleMenu = Array.isArray(form.sampleMenu) ? form.sampleMenu.filter(m => m.name?.trim()) : []
  const tags = Array.isArray(form.tags)
    ? form.tags
    : String(form.tags || '').split(',').map(s => s.trim()).filter(Boolean)

  const qualityScore =
    (images.length ? 30 : 0) + (form.phone ? 20 : 0) +
    (sampleMenu.length || menuPhotos.length ? 20 : 0) + (form.hours ? 10 : 0)

  const ref = await addDoc(collection(db, 'restaurants'), {
    name: String(form.name || '').trim(),
    slug,
    address: String(form.address || '').trim(),
    province,
    phone: String(form.phone || '').trim(),
    zalo: String(form.zalo || form.phone || '').trim(),
    facebookPage: String(form.facebookPage || '').trim(),
    website: String(form.website || '').trim(),
    hours: String(form.hours || '').trim(),
    type: (form.type || 'thuần chay').toLowerCase().trim(),
    priceRange: parseInt(form.priceRange) || 2,
    description: String(form.description || '').trim(),
    tags,
    coverImage: images[0] || '',
    images,
    spaceImages,
    menuPhotos,
    sampleMenu,
    lat: form.lat ? parseFloat(form.lat) : null,
    lng: form.lng ? parseFloat(form.lng) : null,
    avgRating: 0,
    reviewCount: 0,
    verified: false,
    ownerId: ownerId || null,
    status: 'active',
    qualityScore,
    searchText: norm(`${form.name} ${form.address} ${province} ${tags.join(' ')}`),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return { id: ref.id, slug }
}

export async function updateRestaurant(id, data) {
  const upd = { ...data, updatedAt: serverTimestamp() }
  if (data.images && data.images.length) upd.coverImage = data.images[0]
  if (data.name !== undefined || data.address !== undefined) {
    upd.searchText = norm(`${data.name || ''} ${data.address || ''} ${data.province || ''} ${(data.tags || []).join(' ')}`)
  }
  await updateDoc(doc(db, 'restaurants', id), upd)
}

export async function deleteRestaurant(id) {
  await deleteDoc(doc(db, 'restaurants', id))
}

export async function submitClaimRequest({ restaurantId, restaurantName, userId, ownerName, ownerPhone, proofImage }) {
  const ref = await addDoc(collection(db, 'claim_requests'), {
    restaurantId, restaurantName, userId, ownerName, ownerPhone,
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
  if (approved && claim.restaurantId && claim.userId) {
    await updateDoc(doc(db, 'restaurants', claim.restaurantId), {
      ownerId: claim.userId,
      verified: true,
      updatedAt: serverTimestamp(),
    })
  }
}

// ── RECIPES (Món chay / Công thức) ────────────────────────────────────────────
export async function listRecipes({ category = '', search = '', authorId = '', status = 'active', pageSize = 20, after = null } = {}) {
  const conds = []
  if (authorId) conds.push(where('authorId', '==', authorId))
  else if (status && status !== 'all') conds.push(where('status', '==', status))
  if (category) conds.push(where('category', '==', category))
  conds.push(orderBy('createdAt', 'desc'))

  const fetchLimit = search ? 100 : pageSize
  if (after) conds.push(startAfter(after))
  conds.push(limit(fetchLimit))

  const snap = await getDocs(query(collection(db, 'recipes'), ...conds))
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }))
  if (search) {
    const kw = norm(search)
    items = items.filter(r => (r.searchText || norm(`${r.title} ${r.subtitle}`)).includes(kw))
  }
  return {
    items,
    lastDoc: snap.docs[snap.docs.length - 1] || null,
    hasMore: snap.docs.length === fetchLimit,
  }
}

export async function getRecipeBySlugOrId(slugOrId) {
  if (!slugOrId) return null
  const byId = await getDoc(doc(db, 'recipes', slugOrId))
  if (byId.exists()) return { id: byId.id, ...byId.data() }
  const bySlug = await getDocs(query(collection(db, 'recipes'), where('slug', '==', slugOrId), limit(1)))
  if (!bySlug.empty) return { id: bySlug.docs[0].id, ...bySlug.docs[0].data() }
  return null
}

export async function createRecipe(authorId, authorName, form) {
  const baseSlug = slugify(form.title)
  const dup = await getDoc(doc(db, 'recipes', baseSlug))
  const slug = dup.exists() ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug
  const ingredients = Array.isArray(form.ingredients)
    ? form.ingredients
    : String(form.ingredients || '').split('\n').map(s => s.trim()).filter(Boolean)
  const steps = Array.isArray(form.steps)
    ? form.steps
    : String(form.steps || '').split('\n').map(s => s.trim()).filter(Boolean)
  const tags = Array.isArray(form.tags)
    ? form.tags
    : String(form.tags || '').split(',').map(s => s.trim()).filter(Boolean)

  await setDoc(doc(db, 'recipes', slug), {
    title: String(form.title || '').trim(),
    slug,
    subtitle: String(form.subtitle || '').trim(),
    category: form.category || 'com-bun-chao',
    cookTime: String(form.cookTime || '30 phút').trim(),
    images: (form.images || []).filter(u => typeof u === 'string' && u.startsWith('http')),
    ingredients,
    steps,
    tips: String(form.tips || '').trim(),
    contentHtml: form.contentHtml || '',
    tags,
    authorId,
    authorName: authorName || 'Thành viên',
    commentCount: 0,
    status: 'active',
    searchText: norm(`${form.title} ${form.subtitle || ''} ${tags.join(' ')}`),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return slug
}

export async function updateRecipe(id, data) {
  const upd = { ...data, updatedAt: serverTimestamp() }
  if (data.title) upd.searchText = norm(`${data.title} ${data.subtitle || ''} ${(data.tags || []).join(' ')}`)
  await updateDoc(doc(db, 'recipes', id), upd)
}

export async function deleteRecipe(id) {
  await deleteDoc(doc(db, 'recipes', id))
}

// ── ARTICLES (Tin tức Sức khoẻ · Dinh dưỡng · Nấu ăn) ────────────────────────
export async function listArticles({ category = '', status = 'published', pageSize = 20 } = {}) {
  const conds = []
  if (status && status !== 'all') conds.push(where('status', '==', status))
  conds.push(orderBy('createdAt', 'desc'))
  conds.push(limit(pageSize))
  const snap = await getDocs(query(collection(db, 'articles'), ...conds))
  let items = snap.docs.map(d => ({ id: d.id, ...d.data() }))
  if (category) items = items.filter(a => a.category === category)
  return items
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
  const tags = Array.isArray(form.tags)
    ? form.tags
    : String(form.tags || '').split(',').map(s => s.trim()).filter(Boolean)
  await setDoc(doc(db, 'articles', slug), {
    title: String(form.title || '').trim(),
    slug,
    summary: String(form.summary || '').trim(),
    contentHtml: form.contentHtml || '',
    category: form.category || 'suc-khoe-dinh-duong',
    coverImage: form.coverImage || '',
    tags,
    authorName: form.authorName || 'Ban biên tập',
    status: form.status || 'published',
    createdAt: form.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true })
  return slug
}

export async function deleteArticle(id) {
  await deleteDoc(doc(db, 'articles', id))
}

// ── ORDERS (1-screen Shopee-lite: COD / Transfer) ─────────────────────────────
function makeOrderCode() {
  const d = new Date()
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `DH${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}

export async function createOrder({ buyerId, buyerName, buyerPhone, buyerAddress, buyerNote = '', sellerId, sellerName, sellerPhone, items, shippingFee = 0, paymentMethod = 'cod', bankInfo = null }) {
  const subtotal = items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 1), 0)
  const totalVnd = subtotal + (Number(shippingFee) || 0)
  const orderCode = makeOrderCode()

  const ref = await addDoc(collection(db, 'orders'), {
    orderCode,
    buyerId, buyerName, buyerPhone, buyerAddress, buyerNote,
    sellerId, sellerName, sellerPhone: sellerPhone || '',
    items,
    subtotal,
    shippingFee: Number(shippingFee) || 0,
    totalVnd,
    paymentMethod,
    bankInfo: paymentMethod === 'transfer' ? bankInfo : null,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return { orderId: ref.id, orderCode }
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

export async function updateOrderStatus(orderId, status, note = '') {
  const upd = { status, updatedAt: serverTimestamp() }
  if (note) upd.trackingNote = note
  await updateDoc(doc(db, 'orders', orderId), upd)
}

export async function deleteOrder(orderId) {
  await deleteDoc(doc(db, 'orders', orderId))
}

// ── COMMENTS & REVIEWS (Unified across Product, Restaurant, Recipe) ───────────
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

export async function createComment({ targetType, targetId, userId, userName, rating = null, content, images = [] }) {
  // Check badwords nhẹ
  const bw = await getBadwords()
  if (bw.enabled && bw.words?.length) {
    const lower = content.toLowerCase()
    const hit = bw.words.find(w => w && lower.includes(w.toLowerCase()))
    if (hit) throw new Error(`Nội dung chứa từ không phù hợp: "${hit}"`)
  }

  const ref = await addDoc(collection(db, 'comments'), {
    targetType,
    targetId,
    userId,
    userName: userName || 'Thành viên',
    rating: rating ? parseInt(rating) : null,
    content: content.trim(),
    images: (images || []).filter(u => typeof u === 'string' && u.startsWith('http')),
    status: 'active',
    createdAt: serverTimestamp(),
  })

  // Cập nhật số liệu tổng hợp cho mục tiêu
  await recalcTargetStats(targetType, targetId).catch(() => {})
  return ref.id
}

export async function deleteComment(commentId, targetType, targetId) {
  await deleteDoc(doc(db, 'comments', commentId))
  if (targetType && targetId) await recalcTargetStats(targetType, targetId).catch(() => {})
}

async function recalcTargetStats(targetType, targetId) {
  const list = await listComments(targetType, targetId, 200)
  if (targetType === 'product') {
    const rated = list.filter(c => c.rating > 0)
    const avg = rated.length ? Math.round((rated.reduce((s, c) => s + c.rating, 0) / rated.length) * 10) / 10 : 0
    await updateDoc(doc(db, 'products', targetId), { rating: avg, reviewCount: rated.length, updatedAt: serverTimestamp() })
  } else if (targetType === 'restaurant') {
    const rated = list.filter(c => c.rating > 0)
    const avg = rated.length ? Math.round((rated.reduce((s, c) => s + c.rating, 0) / rated.length) * 10) / 10 : 0
    await updateDoc(doc(db, 'restaurants', targetId), { avgRating: avg, reviewCount: rated.length, updatedAt: serverTimestamp() })
  } else if (targetType === 'recipe') {
    await updateDoc(doc(db, 'recipes', targetId), { commentCount: list.length, updatedAt: serverTimestamp() })
  }
}

// ── CONFIG: VIP FACEBOOK, GROUP TIPS, BADWORDS ────────────────────────────────
export async function getVipFbConfig() {
  try {
    const snap = await getDoc(doc(db, 'config', 'vip_facebook'))
    if (!snap.exists()) return DEFAULT_VIP_FB_CONFIG
    const d = snap.data()
    return {
      ...DEFAULT_VIP_FB_CONFIG,
      ...d,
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

// ── VIP GROUP FACEBOOK CRUD ───────────────────────────────────────────────────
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

// ── ADMIN COUNTS (getCountFromServer = siêu tiết kiệm lượt đọc Firestore) ─────
export async function getAdminOverviewCounts() {
  const [products, pendingProducts, restaurants, recipes, articles, orders, pendingOrders, users, vipMembers, pendingVipReqs, claims] = await Promise.all([
    getCountFromServer(collection(db, 'products')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(query(collection(db, 'products'), where('status', '==', 'pending'))).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'restaurants')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'recipes')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'articles')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'orders')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(query(collection(db, 'orders'), where('status', '==', 'pending'))).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'users')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(collection(db, 'vip_facebook_members')).then(s => s.data().count).catch(() => 0),
    getCountFromServer(query(collection(db, 'vip_fb_requests'), where('status', '==', 'pending'))).then(s => s.data().count).catch(() => 0),
    getCountFromServer(query(collection(db, 'claim_requests'), where('status', '==', 'pending'))).then(s => s.data().count).catch(() => 0),
  ])
  return { products, pendingProducts, restaurants, recipes, articles, orders, pendingOrders, users, vipMembers, pendingVipReqs, claims }
}

// ── BULK FILE PARSER (JSON / RFC4180 CSV / XLSX) ──────────────────────────────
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
