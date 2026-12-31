// Script TUỲ CHỌN — CHỈ chuyển dữ liệu VIP Group Facebook & Mẹo Group từ Firebase cũ sang mới.
// KHÔNG kéo dữ liệu quán/sản phẩm cũ của web cũ (web mới chạy sạch từ đầu).
//
// Cách chạy:
//   npm install firebase-admin
//   Đặt serviceAccount-old.json và serviceAccount-new.json ở thư mục gốc
//   node scripts/migrate-vip-fb-only.js

const admin = require('firebase-admin')
const path  = require('path')

const oldApp = admin.initializeApp({
  credential: admin.credential.cert(require(path.resolve(__dirname, '../serviceAccount-old.json'))),
}, 'old')
const newApp = admin.initializeApp({
  credential: admin.credential.cert(require(path.resolve(__dirname, '../serviceAccount-new.json'))),
}, 'new')

const oldDb = oldApp.firestore()
const newDb = newApp.firestore()

async function run() {
  console.log('\n📘 Bắt đầu chuyển CHỈ dữ liệu VIP Group Facebook + Mẹo Group...\n')
  const now = admin.firestore.FieldValue.serverTimestamp()

  // 1. Thành viên VIP Facebook (gộp vip_facebook_members + vip_members có vipType == vip2)
  const [fbSnap, oldVipSnap] = await Promise.all([
    oldDb.collection('vip_facebook_members').get(),
    oldDb.collection('vip_members').where('vipType', '==', 'vip2').get(),
  ])

  const seenOrig = new Set()
  const batch1 = newDb.batch()
  let countMembers = 0

  fbSnap.docs.forEach(d => {
    const m = d.data()
    if (m.originalId) seenOrig.add(m.originalId)
    batch1.set(newDb.collection('vip_facebook_members').doc(d.id), { ...m, updatedAt: now })
    countMembers++
  })

  oldVipSnap.docs.forEach(d => {
    if (seenOrig.has(d.id)) return
    const o = d.data()
    batch1.set(newDb.collection('vip_facebook_members').doc(`legacy_${d.id}`), {
      hoTen: o.tenNick || o.userName || o.tenFacebook || '',
      zalo: o.sdtZalo || o.userZalo || o.userPhone || '',
      sdt: o.sdtZalo || o.userPhone || '',
      linkFacebook: o.linkFacebook || o.userFacebook || o.linkNick || '',
      email: o.email || o.userEmail || '',
      ghiChu: o.ghiChu || '',
      duration: o.duration || '1thang',
      price: o.price ?? null,
      startedAt: o.startedAt || o.createdAt || now,
      expiresAt: o.expiresAt || null,
      status: o.status || 'active',
      fbVipInstalled: Boolean(o.fbVipInstalled),
      fbVipAt: o.fbVipAt || null,
      billUrl: o.billUrl || null,
      source: 'migrated',
      createdAt: o.createdAt || now,
      updatedAt: now,
    })
    countMembers++
  })
  if (countMembers > 0) await batch1.commit()
  console.log(`✅ vip_facebook_members : ${countMembers} thành viên`)

  // 2. Yêu cầu đăng ký VIP Facebook
  const reqSnap = await oldDb.collection('contact_requests').get()
  const fbReqs = reqSnap.docs.filter(d => ['vip2', 'vip_facebook'].includes(d.data().service))
  const batch2 = newDb.batch()
  fbReqs.forEach(d => {
    const r = d.data()
    batch2.set(newDb.collection('vip_fb_requests').doc(d.id), {
      hoTen: r.hoTen || r.tenNick || r.userName || '',
      zalo: r.zalo || r.tenZalo || '',
      sdt: r.sdt || r.sdtZalo || '',
      linkFacebook: r.linkFacebook || r.userFacebook || '',
      email: r.email || '',
      ghiChu: r.ghiChu || '',
      duration: r.duration || '1thang',
      price: r.price ?? 0,
      billUrl: r.billUrl || null,
      status: r.status || 'pending',
      adminReply: r.adminReply || '',
      createdAt: r.createdAt || now,
      updatedAt: now,
    })
  })
  if (fbReqs.length > 0) await batch2.commit()
  console.log(`✅ vip_fb_requests      : ${fbReqs.length} yêu cầu`)

  // 3. Cấu hình giá/STK/mẫu nhắc VIP Facebook + Kho mẹo đăng bài Group
  const [pDoc, payDoc, msgDoc, tipsDoc, vipInfoDoc] = await Promise.all([
    oldDb.collection('config').doc('vip_pricing').get(),
    oldDb.collection('config').doc('vip_payment').get(),
    oldDb.collection('config').doc('vip_messages').get(),
    oldDb.collection('business_knowledge').doc('dang-bai-facebook-group').get(),
    oldDb.collection('business_knowledge').doc('thong-tin-vip').get(),
  ])

  await newDb.collection('config').doc('vip_facebook').set({
    groupUrl: 'https://www.facebook.com/groups/anchaysaigon',
    groupName: 'Ăn Chay Sài Gòn',
    pricing: pDoc.data()?.vip2 || { '1thang': 50000, '3thang': 130000, '6thang': 230000, '1nam': 400000 },
    payment: payDoc.data() || { bank: '', account: '', name: '', zaloAdmin: '' },
    messages: msgDoc.data() || { yellow: '', red: '' },
    updatedAt: now,
  })

  const tips = [
    ...(tipsDoc.data()?.topics || []).map((t, i) => ({
      id: t.id || `tip_${i}`, group: 'Mẹo đăng bài & Duyệt bài Group',
      title: t.title || '', subtitle: t.subtitle || '', contentHtml: t.content || '',
    })),
    ...(vipInfoDoc.data()?.topics || []).map((t, i) => ({
      id: t.id || `vip_${i}`, group: 'Quy định & Thông tin VIP Group',
      title: t.title || '', subtitle: t.subtitle || '', contentHtml: t.content || '',
    })),
  ]
  if (tips.length > 0) {
    await newDb.collection('config').doc('group_tips').set({ tips, updatedAt: now })
  }
  console.log(`✅ config/vip_facebook & config/group_tips (${tips.length} mẹo Group)`)
  console.log('\n🎉 Hoàn tất! Toàn bộ dữ liệu web cũ KHÔNG bị kéo sang — sàn mới chạy sạch 100%.\n')
  process.exit(0)
}

run().catch(e => { console.error('❌ Lỗi:', e); process.exit(1) })
