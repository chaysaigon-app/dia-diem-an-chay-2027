// Chạy: node scripts/2-import-new-db.js
const admin = require('firebase-admin')
const fs    = require('fs')
const path  = require('path')

const newApp = admin.initializeApp({
  credential: admin.credential.cert(require(path.resolve(__dirname, '../serviceAccount-new.json'))),
}, 'new')
const db = newApp.firestore()

const IN_DIR = path.resolve(__dirname, '../backup-old-db')
const loadJson = name => {
  const p = path.join(IN_DIR, `${name}.json`)
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : []
}

function toTs(val) {
  if (!val) return null
  if (val.__type === 'timestamp' && val.iso) return admin.firestore.Timestamp.fromDate(new Date(val.iso))
  const d = new Date(val)
  return isNaN(d.getTime()) ? null : admin.firestore.Timestamp.fromDate(d)
}

function norm(str = '') {
  return String(str).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

function slugify(str = '') {
  return norm(str).replace(/\s+/g, '-').slice(0, 70) || 'item'
}

function cleanImages(arr) {
  if (!Array.isArray(arr)) return []
  return arr
    .map(item => (typeof item === 'string' ? item.trim() : item?.url?.trim() || ''))
    .filter(u => u.startsWith('http'))
}

const PROVINCE_RULES = [
  ['TP. Hồ Chí Minh', ['ho chi minh','tp hcm','tphcm','hcm','sai gon','saigon','binh duong','thu dau mot','di an','thuan an','ba ria','vung tau','phu my','thu duc','binh thanh','phu nhuan','tan binh','tan phu','go vap','binh tan','hoc mon','binh chanh','nha be','cu chi','can gio','quan 1','quan 2','quan 3','quan 4','quan 5','quan 6','quan 7','quan 8','quan 9','quan 10','quan 11','quan 12','q1','q3','q5','q7','q10']],
  ['Hà Nội',          ['ha noi','hanoi','hoan kiem','ba dinh','dong da','hai ba trung','cau giay','thanh xuan','hoang mai','long bien','tay ho','nam tu liem','bac tu liem','ha dong','son tay','gia lam','dong anh']],
  ['Đà Nẵng',         ['da nang','danang','quang nam','hoi an','tam ky','hai chau','son tra','ngu hanh son','thanh khe','lien chieu','cam le','hoa vang']],
  ['Hải Phòng',       ['hai phong','haiphong','hai duong','chi linh']],
  ['Huế',             ['thua thien hue','tp hue','hue']],
  ['Cần Thơ',         ['can tho','cantho','soc trang','hau giang','vi thanh','ninh kieu']],
  ['Khánh Hòa',       ['khanh hoa','nha trang','cam ranh','ninh thuan','phan rang']],
  ['Lâm Đồng',        ['lam dong','da lat','dalat','bao loc','dak nong','gia nghia','binh thuan','phan thiet','mui ne']],
  ['Đồng Nai',        ['dong nai','bien hoa','long khanh','nhon trach','long thanh','binh phuoc','dong xoai']],
  ['Tây Ninh',        ['tay ninh','long an','tan an','ben luc','duc hoa']],
  ['Vĩnh Long',       ['vinh long','ben tre','tra vinh']],
  ['Đồng Tháp',       ['dong thap','cao lanh','sa dec','tien giang','my tho','cai be']],
  ['An Giang',        ['an giang','long xuyen','chau doc','kien giang','rach gia','phu quoc','ha tien']],
  ['Bạc Liêu',        ['bac lieu','ca mau']],
  ['Gia Lai',         ['gia lai','pleiku','binh dinh','quy nhon']],
  ['Đắk Lắk',         ['dak lak','buon ma thuot','phu yen','tuy hoa']],
  ['Quảng Ngãi',      ['quang ngai','kon tum']],
  ['Quảng Trị',       ['quang tri','dong ha','quang binh','dong hoi']],
  ['Hà Tĩnh',         ['ha tinh']],
  ['Nghệ An',         ['nghe an','tp vinh','cua lo']],
  ['Thanh Hóa',       ['thanh hoa','sam son']],
  ['Ninh Bình',       ['ninh binh','ha nam','phu ly','nam dinh','thai binh']],
  ['Bắc Giang',       ['bac giang','bac ninh','tu son']],
  ['Phú Thọ',         ['phu tho','viet tri','vinh phuc','vinh yen','hoa binh']],
  ['Thái Nguyên',     ['thai nguyen','bac kan']],
  ['Quảng Ninh',      ['quang ninh','ha long','cam pha','uong bi','mong cai']],
  ['Tuyên Quang',     ['tuyen quang','ha giang']],
  ['Lào Cai',         ['lao cai','sa pa','sapa','yen bai']],
  ['Lạng Sơn',        ['lang son']],
  ['Cao Bằng',        ['cao bang']],
  ['Sơn La',          ['son la','moc chau']],
  ['Điện Biên',       ['dien bien']],
  ['Lai Châu',        ['lai chau']],
  ['Hưng Yên',        ['hung yen']],
]

function detectProvince(address = '', city = '') {
  const hay = ` ${norm(city)} ${norm(address)} `
  for (const [province, keys] of PROVINCE_RULES) {
    for (const k of keys) {
      if (hay.includes(` ${k} `) || (k.length >= 6 && hay.includes(k))) return province
    }
  }
  return 'Chưa phân loại'
}

async function batchWrite(colName, items) {
  let count = 0
  for (let i = 0; i < items.length; i += 400) {
    const batch = db.batch()
    for (const { id, data } of items.slice(i, i + 400)) {
      const ref = id ? db.collection(colName).doc(id) : db.collection(colName).doc()
      batch.set(ref, data)
      count++
    }
    await batch.commit()
  }
  console.log(`✅ Ghi ${colName.padEnd(22)} : ${count} docs`)
}

async function run() {
  console.log('\n🚀 Đang chuẩn hoá & import sang Firebase mới...\n')
  const now = admin.firestore.FieldValue.serverTimestamp()

  // 1. Quán chay + gộp menu_items
  const rawRestaurants = loadJson('restaurants')
  const rawMenus       = loadJson('menu_items')
  const menuByRest     = {}
  for (const m of rawMenus) {
    if (m.active === false || !m.restaurantId || !m.name) continue
    ;(menuByRest[m.restaurantId] = menuByRest[m.restaurantId] || []).push({
      name: String(m.name).trim(),
      price: parseInt(m.price) || 0,
      category: m.category || 'Món chính',
      description: String(m.description || '').trim(),
    })
  }

  const usedSlugs = new Set()
  const provinceStats = {}
  const restaurantsOut = rawRestaurants.map(r => {
    const baseSlug = r.slug || slugify(r.name)
    let slug = baseSlug
    if (usedSlugs.has(slug)) slug = `${baseSlug}-${r.id.slice(0, 5)}`
    usedSlugs.add(slug)

    const imgs        = cleanImages(r.images)
    const spaceImages = cleanImages(r.spaceImages)
    const menuPhotos  = cleanImages(r.menuPhotos)
    const sampleMenu  = menuByRest[r.id] || []
    const province    = detectProvince(r.address, r.city)
    provinceStats[province] = (provinceStats[province] || 0) + 1

    const lat = r.location?.lat ?? (typeof r.lat === 'number' ? r.lat : parseFloat(r.lat) || null)
    const lng = r.location?.lng ?? (typeof r.lng === 'number' ? r.lng : parseFloat(r.lng) || null)

    const qualityScore =
      (imgs.length ? 30 : 0) +
      (r.phone ? 20 : 0) +
      (sampleMenu.length || menuPhotos.length ? 20 : 0) +
      (r.hours ? 10 : 0) +
      (r.verified ? 20 : 0) +
      Math.round((Number(r.avgRating) || 0) * 4)

    return {
      id: r.id,
      data: {
        name: String(r.name || '').trim(),
        slug,
        address: String(r.address || '').trim(),
        province,
        phone: String(r.phone || '').trim(),
        zalo: String(r.zalo || '').trim(),
        facebookPage: String(r.facebookPage || '').trim(),
        website: String(r.website || '').trim(),
        hours: String(r.hours || '').trim(),
        type: (r.type || 'thuần chay').toLowerCase().trim(),
        priceRange: parseInt(r.priceRange) || 2,
        description: String(r.description || '').trim(),
        tags: Array.isArray(r.tags) ? r.tags : [],
        coverImage: imgs[0] || spaceImages[0] || '',
        images: imgs,
        spaceImages,
        menuPhotos,
        sampleMenu,
        lat,
        lng,
        avgRating: Number(r.avgRating) || 0,
        reviewCount: Number(r.reviewCount) || 0,
        verified: Boolean(r.verified),
        ownerId: r.claimedBy || r.ownerId || null,
        status: r.status === 'hidden' ? 'hidden' : 'active',
        qualityScore,
        searchText: norm(`${r.name} ${r.address} ${province} ${(r.tags || []).join(' ')}`),
        createdAt: toTs(r.createdAt) || now,
        updatedAt: toTs(r.updatedAt) || now,
      },
    }
  })
  await batchWrite('restaurants', restaurantsOut)
  fs.writeFileSync(path.join(IN_DIR, 'report-provinces.json'), JSON.stringify(provinceStats, null, 2))

  // 2. Sản phẩm chay
  const CAT_FIX = {
    'thuc-pham': 'food', 'gia-vi': 'seasoning', 'do-kho': 'dry',
    'banh-keo': 'cake', 'do-uong': 'drink', 'my-pham': 'cosmetic', 'khac': 'other',
  }
  const rawProds  = loadJson('products')
  const rawMarket = loadJson('market_products')
  const productsOut = [
    ...rawProds.map(p => ({
      id: p.id,
      data: {
        sellerId: p.sellerId || '',
        sellerName: p.sellerName || 'Người bán',
        sellerSlug: p.sellerSlug || null,
        sellerPhone: p.sellerPhone || p.contact || '',
        restaurantId: p.restaurantId || null,
        name: String(p.name || '').trim(),
        description: String(p.description || '').trim(),
        images: cleanImages(p.images),
        category: CAT_FIX[p.category] || p.category || 'food',
        unit: p.unit || '',
        price: Number(p.price) || 0,
        originalPrice: Number(p.originalPrice) || 0,
        priceNegotiable: !Number(p.price),
        shippingFee: Number(p.shippingFee) || 0,
        deliveryMode: p.deliveryMode || 'both',
        province: detectProvince('', p.city || p.location || ''),
        isVegan: p.isVegan !== false,
        tags: Array.isArray(p.tags) ? p.tags : [],
        rating: Number(p.rating) || 0,
        reviewCount: Number(p.reviewCount) || 0,
        soldCount: Number(p.soldCount) || 0,
        featured: (Number(p.displayPriority) || 0) >= 60,
        status: p.status || 'active',
        searchText: norm(`${p.name} ${p.sellerName || ''} ${(p.tags || []).join(' ')}`),
        createdAt: toTs(p.createdAt) || now,
        updatedAt: toTs(p.updatedAt) || now,
      },
    })),
    ...rawMarket.filter(m => m.status !== 'deleted').map(m => {
      const priceNum = parseInt(String(m.price || 0).replace(/\D/g, '')) || 0
      return {
        id: `mkt_${m.id}`,
        data: {
          sellerId: m.authorId || '',
          sellerName: m.seller || m.authorName || 'Người bán',
          sellerSlug: null,
          sellerPhone: m.contact || '',
          restaurantId: null,
          name: String(m.name || '').trim(),
          description: String(m.description || '').trim(),
          images: cleanImages(m.images),
          category: CAT_FIX[m.category] || 'food',
          unit: m.unit || '',
          price: priceNum,
          originalPrice: 0,
          priceNegotiable: priceNum === 0,
          shippingFee: 0,
          deliveryMode: m.delivery || 'both',
          province: detectProvince('', m.location || ''),
          isVegan: true,
          tags: [],
          rating: 0,
          reviewCount: 0,
          soldCount: 0,
          featured: false,
          status: m.status === 'published' ? 'active' : 'pending',
          searchText: norm(`${m.name} ${m.seller || ''} ${m.location || ''}`),
          createdAt: toTs(m.createdAt) || now,
          updatedAt: toTs(m.updatedAt) || now,
        },
      }
    }),
  ]
  await batchWrite('products', productsOut)

  // 3. Món chay (Công thức)
  const rawCT    = loadJson('cong_thuc_knowledge')
  const rawVegan = loadJson('vegan_knowledge')
  const rawPosts = loadJson('posts')
  const recipesOut = []
  const seenR = new Set()

  function pushRecipe(t, category = 'com-bun-chao') {
    if (!t?.title) return
    let slug = t.id || slugify(t.title)
    if (seenR.has(slug)) slug = `${slug}-${recipesOut.length}`
    seenR.add(slug)
    recipesOut.push({
      id: slug,
      data: {
        title: String(t.title).trim(),
        slug,
        subtitle: String(t.subtitle || t.summary || '').trim(),
        category,
        cookTime: t.cookTime || '30 phút',
        contentHtml: t.content || '',
        ingredients: Array.isArray(t.ingredients) ? t.ingredients : [],
        steps: Array.isArray(t.steps) ? t.steps : [],
        tips: t.tips || '',
        images: cleanImages(t.images || (t.image ? [t.image] : [])),
        tags: Array.isArray(t.tags) ? t.tags : [],
        authorId: t.authorId || 'admin',
        authorName: t.author || 'Ban biên tập',
        commentCount: 0,
        status: 'active',
        searchText: norm(`${t.title} ${t.subtitle || ''} ${(t.tags || []).join(' ')}`),
        createdAt: toTs(t.createdAt) || now,
        updatedAt: now,
      },
    })
  }
  for (const mod of rawCT) for (const t of (mod.topics || [])) pushRecipe(t, mod.id)
  const vRec = rawVegan.find(m => m.id === 'cong-thuc-nau-an')
  if (vRec) for (const t of (vRec.topics || [])) pushRecipe(t, 'com-bun-chao')
  for (const p of rawPosts.filter(x => x.chuyen_muc === 'cong-thuc')) pushRecipe(p, 'com-bun-chao')
  await batchWrite('recipes', recipesOut)

  // 4. Tin tức (Sức khoẻ · Dinh dưỡng · Nấu ăn)
  const articlesOut = []
  const KEEP_VEGAN = {
    'khoa-hoc': 'suc-khoe-dinh-duong',
    'loi-song': 'kinh-nghiem-nau-chay',
    'faq-an-chay': 'suc-khoe-dinh-duong',
  }
  for (const mod of rawVegan) {
    const cat = KEEP_VEGAN[mod.id]
    if (!cat) continue
    for (const t of (mod.topics || [])) {
      const slug = t.id || slugify(t.title)
      articlesOut.push({
        id: slug,
        data: {
          title: String(t.title || '').trim(),
          slug,
          summary: String(t.subtitle || '').trim(),
          contentHtml: t.content || '',
          category: cat,
          coverImage: '',
          tags: Array.isArray(t.tags) ? t.tags : [],
          authorName: 'Ban biên tập',
          status: 'published',
          createdAt: now,
          updatedAt: now,
        },
      })
    }
  }
  for (const p of rawPosts.filter(x => x.chuyen_muc === 'dinh-duong')) {
    const slug = p.slug || slugify(p.title)
    articlesOut.push({
      id: `post_${p.id}`,
      data: {
        title: String(p.title || '').trim(),
        slug,
        summary: String(p.summary || '').trim(),
        contentHtml: p.content || '',
        category: 'suc-khoe-dinh-duong',
        coverImage: p.coverImage || '',
        tags: Array.isArray(p.tags) ? p.tags : [],
        authorName: p.author || 'Ban biên tập',
        status: 'published',
        createdAt: toTs(p.createdAt) || now,
        updatedAt: toTs(p.updatedAt) || now,
      },
    })
  }
  await batchWrite('articles', articlesOut)

  // 5. Reviews -> comments
  const rawReviews = loadJson('reviews').filter(r => r.status !== 'hidden')
  await batchWrite('comments', rawReviews.map(r => ({
    id: r.id,
    data: {
      targetType: 'restaurant',
      targetId: r.restaurantId || '',
      userId: r.userId || '',
      userName: r.userName || 'Thành viên',
      rating: Number(r.rating) || 5,
      content: String(r.content || '').trim(),
      images: cleanImages(r.imageUrls),
      status: 'active',
      createdAt: toTs(r.createdAt) || now,
    },
  })))

  // 6. VIP Group Facebook + Requests + Config + Group Tips
  const rawVipFb  = loadJson('vip_facebook_members')
  const rawVipOld = loadJson('vip_members').filter(m => m.vipType === 'vip2')
  const seenOrig  = new Set(rawVipFb.map(m => m.originalId).filter(Boolean))
  await batchWrite('vip_facebook_members', [
    ...rawVipFb.map(m => ({
      id: m.id,
      data: {
        hoTen: m.hoTen || '', zalo: m.zalo || '', sdt: m.sdt || m.zalo || '',
        linkFacebook: m.linkFacebook || '', email: m.email || '', ghiChu: m.ghiChu || '',
        duration: m.duration || '1thang', price: m.price ?? null,
        startedAt: toTs(m.startedAt) || toTs(m.createdAt) || now,
        expiresAt: toTs(m.expiresAt), status: m.status || 'active',
        fbVipInstalled: Boolean(m.fbVipInstalled), fbVipAt: toTs(m.fbVipAt),
        billUrl: m.billUrl || null, source: m.source || 'migrated',
        createdAt: toTs(m.createdAt) || now, updatedAt: toTs(m.updatedAt) || now,
      },
    })),
    ...rawVipOld.filter(o => !seenOrig.has(o.id)).map(o => ({
      id: `legacy_${o.id}`,
      data: {
        hoTen: o.tenNick || o.userName || o.tenFacebook || '',
        zalo: o.sdtZalo || o.userZalo || o.userPhone || '',
        sdt: o.sdtZalo || o.userPhone || '',
        linkFacebook: o.linkFacebook || o.userFacebook || o.linkNick || '',
        email: o.email || o.userEmail || '', ghiChu: o.ghiChu || '',
        duration: o.duration || '1thang', price: o.price ?? null,
        startedAt: toTs(o.startedAt) || toTs(o.createdAt) || now,
        expiresAt: toTs(o.expiresAt), status: o.status || 'active',
        fbVipInstalled: Boolean(o.fbVipInstalled), fbVipAt: toTs(o.fbVipAt),
        billUrl: o.billUrl || null, source: 'migrated_vip_members',
        createdAt: toTs(o.createdAt) || now, updatedAt: now,
      },
    })),
  ])

  const rawReqs = loadJson('contact_requests').filter(r => r.service === 'vip2' || r.service === 'vip_facebook')
  await batchWrite('vip_fb_requests', rawReqs.map(r => ({
    id: r.id,
    data: {
      hoTen: r.hoTen || r.tenNick || r.userName || '',
      zalo: r.zalo || r.tenZalo || '', sdt: r.sdt || r.sdtZalo || '',
      linkFacebook: r.linkFacebook || r.userFacebook || '',
      email: r.email || '', ghiChu: r.ghiChu || '',
      duration: r.duration || '1thang', price: r.price ?? 0,
      billUrl: r.billUrl || null, status: r.status || 'pending',
      adminReply: r.adminReply || '',
      createdAt: toTs(r.createdAt) || now, updatedAt: toTs(r.updatedAt) || now,
    },
  })))

  const rawConfig  = Object.fromEntries(loadJson('config').map(c => [c.id, c]))
  const rawBiz     = loadJson('business_knowledge')
  const fbTipsMod  = rawBiz.find(m => m.id === 'dang-bai-facebook-group')
  const vipInfoMod = rawBiz.find(m => m.id === 'thong-tin-vip')

  await batchWrite('config', [
    {
      id: 'vip_facebook',
      data: {
        groupUrl: 'https://www.facebook.com/groups/anchaysaigon',
        groupName: 'Ăn Chay Sài Gòn',
        pricing: rawConfig.vip_pricing?.vip2 || { '1thang': 50000, '3thang': 130000, '6thang': 230000, '1nam': 400000 },
        payment: rawConfig.vip_payment || { bank: '', account: '', name: '', zaloAdmin: '' },
        messages: rawConfig.vip_messages || {
          yellow: 'Xin chào {tenNick}! 🌿\nGói VIP Group Facebook của bạn sắp hết hạn vào ngày {ngayHetHan}.\nVui lòng gia hạn để tiếp tục được duyệt bài tự động nhé! 🙏',
          red:    'Xin chào {tenNick}! 🌿\nGói VIP Group Facebook của bạn đã hết hạn từ {ngayHetHan}.\nNếu muốn gia hạn lại vui lòng nhắn Admin qua Zalo nhé! 🙏',
        },
        updatedAt: now,
      },
    },
    {
      id: 'group_tips',
      data: {
        tips: [
          ...(fbTipsMod?.topics || []).map((t, i) => ({
            id: t.id || `tip_${i}`, group: 'Mẹo đăng bài & Duyệt bài Group',
            title: t.title || '', subtitle: t.subtitle || '',
            contentHtml: t.content || '', tags: t.tags || [],
          })),
          ...(vipInfoMod?.topics || []).map((t, i) => ({
            id: t.id || `vip_${i}`, group: 'Quy định & Thông tin VIP Group',
            title: t.title || '', subtitle: t.subtitle || '',
            contentHtml: t.content || '', tags: t.tags || [],
          })),
        ],
        updatedAt: now,
      },
    },
    {
      id: 'badwords',
      data: { words: rawConfig.badwords?.words || [], enabled: true, updatedAt: now },
    },
  ])

  console.log('\n🎉 HOÀN TẤT IMPORT SANG FIREBASE MỚI!\n')
  process.exit(0)
}
run().catch(e => { console.error(e); process.exit(1) })
