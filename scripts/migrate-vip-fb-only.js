/**
 * Script chuyển CHỈ dữ liệu VIP Group Facebook & Mẹo Group từ Firebase CŨ sang Firebase MỚI.
 * KHÔNG đụng vào dữ liệu quán/sản phẩm cũ và KHÔNG đè bảng giá mới 100k/300k/400k/600k.
 *
 * Cách chạy (3 bước):
 *   1. Tải 2 file Private Key (Firebase Console -> Project Settings -> Service accounts -> Generate new private key):
 *      - Lưu khoá Firebase CŨ thành:  serviceAccount-old.json  (đặt ở thư mục gốc dự án)
 *      - Lưu khoá Firebase MỚI thành: serviceAccount-new.json  (đặt ở thư mục gốc dự án)
 *   2. Mở Terminal tại thư mục gốc dự án, chạy:
 *      npm install firebase-admin
 *      node scripts/migrate-vip-fb-only.js
 *   3. Chạy xong xoá 2 file serviceAccount-*.json đi (KHÔNG push lên GitHub).
 */

const admin = require('firebase-admin')
const path  = require('path')
const fs    = require('fs')

const oldKeyPath = path.resolve(__dirname, '../serviceAccount-old.json')
const newKeyPath = path.resolve(__dirname, '../serviceAccount-new.json')

if (!fs.existsSync(oldKeyPath) || !fs.existsSync(newKeyPath)) {
  console.error('❌ Thiếu file serviceAccount-old.json hoặc serviceAccount-new.json ở thư mục gốc dự án!')
  process.exit(1)
}

const oldApp = admin.initializeApp({
  credential: admin.credential.cert(require(oldKeyPath)),
}, 'old')
const newApp = admin.initializeApp({
  credential: admin.credential.cert(require(newKeyPath)),
}, 'new')

const oldDb = oldApp.firestore()
const newDb = newApp.firestore()

function toTimestamp(val) {
  if (!val) return null
  if (val instanceof admin.firestore.Timestamp) return val
  if (typeof val.toDate === 'function') return admin.firestore.Timestamp.fromDate(val.toDate())
  if (typeof val === 'object' && typeof val._seconds === 'number') {
    return new admin.firestore.Timestamp(val._seconds, val._nanoseconds || 0)
  }
  if (typeof val === 'object' && typeof val.seconds === 'number') {
    return new admin.firestore.Timestamp(val.seconds, val.nanoseconds || 0)
  }
  const d = new Date(val)
  return Number.isNaN(d.getTime()) ? null : admin.firestore.Timestamp.fromDate(d)
}

function normalizeMember(id, raw, sourceTag) {
  const hoTen = String(raw.hoTen || raw.tenNick || raw.name || 'Thành viên VIP').trim()
  const zalo  = String(raw.zalo || raw.sdtZalo || raw.sdt || raw.tenZalo || '').trim()
  const sdt   = String(raw.sdt || raw.sdtZalo || raw.zalo || '').trim()
  const linkFacebook = String(raw.linkFacebook || raw.linkNick || raw.facebookUrl || raw.userFacebook || '').trim()
  const startedAt = toTimestamp(raw.startedAt || raw.startDate || raw.createdAt) || admin.firestore.Timestamp.now()
  const expiresAt = toTimestamp(raw.expiresAt || raw.endDate)
  const createdAt = toTimestamp(raw.createdAt) || startedAt

  return {
    hoTen,
    zalo,
    sdt,
    linkFacebook,
    email:          String(raw.email || '').trim(),
    ghiChu:         String(raw.ghiChu || raw.note || '').trim(),
    duration:       raw.duration || '1thang',
    price:          raw.price !== undefined && raw.price !== null ? Number(raw.price) : null,
    startedAt,
    expiresAt:      expiresAt || startedAt,
    status:         raw.status || 'active',
    fbVipInstalled: Boolean(raw.fbVipInstalled),
    billUrl:        raw.billUrl || null,
    source:         raw.source || sourceTag,
    originalId:     raw.originalId || id,
    createdAt,
    updatedAt:      admin.firestore.FieldValue.serverTimestamp(),
  }
}

async function writeInBatches(ops) {
  const CHUNK = 400
  for (let i = 0; i < ops.length; i += CHUNK) {
    const batch = newDb.batch()
    for (const op of ops.slice(i, i + CHUNK)) {
      batch.set(op.ref, op.data, { merge: true })
    }
    await batch.commit()
  }
}

async function run() {
  console.log('\n📘 Bắt đầu sao chép dữ liệu VIP Group Facebook từ Firebase CŨ → MỚI...\n')

  const [fbSnap, legacyVipSnap] = await Promise.all([
    oldDb.collection('vip_facebook_members').get(),
    oldDb.collection('vip_members').where('vipType', '==', 'vip2').get().catch(() => ({ docs: [] })),
  ])

  const seenOrig = new Set()
  const memberOps = []

  for (const d of fbSnap.docs) {
    const raw = d.data()
    if (raw.originalId) seenOrig.add(raw.originalId)
    seenOrig.add(d.id)
    memberOps.push({
      ref: newDb.collection('vip_facebook_members').doc(d.id),
      data: normalizeMember(d.id, raw, 'migrated_fb'),
    })
  }

  for (const d of legacyVipSnap.docs) {
    if (seenOrig.has(d.id)) continue
    memberOps.push({
      ref: newDb.collection('vip_facebook_members').doc(`legacy_${d.id}`),
      data: normalizeMember(d.id, d.data(), 'migrated_vip2'),
    })
  }

  await writeInBatches(memberOps)
  console.log(`✅ Đã chuyển ${memberOps.length} thành viên VIP Group Facebook (vip_facebook_members)`)

  const [newReqSnap, oldContactSnap] = await Promise.all([
    oldDb.collection('vip_fb_requests').get().catch(() => ({ docs: [] })),
    oldDb.collection('contact_requests').get().catch(() => ({ docs: [] })),
  ])

  const reqOps = []
  const seenReq = new Set()

  for (const d of newReqSnap.docs) {
    seenReq.add(d.id)
    const r = d.data()
    reqOps.push({
      ref: newDb.collection('vip_fb_requests').doc(d.id),
      data: {
        ...r,
        createdAt: toTimestamp(r.createdAt) || admin.firestore.Timestamp.now(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
    })
  }

  for (const d of oldContactSnap.docs) {
    if (seenReq.has(d.id)) continue
    const r = d.data()
    if (r.service !== 'vip2' && r.service !== 'vip_facebook') continue
    reqOps.push({
      ref: newDb.collection('vip_fb_requests').doc(d.id),
      data: {
        hoTen:        String(r.hoTen || r.userName || r.name || '').trim(),
        zalo:         String(r.zalo || r.phone || r.userPhone || '').trim(),
        sdt:          String(r.sdt || r.phone || r.zalo || '').trim(),
        linkFacebook: String(r.linkFacebook || r.userFacebook || '').trim(),
        email:        String(r.email || r.userEmail || '').trim(),
        ghiChu:       String(r.ghiChu || r.message || r.note || '').trim(),
        duration:     r.duration || '1thang',
        price:        r.price !== undefined ? Number(r.price) : null,
        billUrl:      r.billUrl || '',
        status:       r.status || 'done',
        adminReply:   r.adminReply || '',
        createdAt:    toTimestamp(r.createdAt) || admin.firestore.Timestamp.now(),
        updatedAt:    admin.firestore.FieldValue.serverTimestamp(),
      },
    })
  }

  await writeInBatches(reqOps)
  console.log(`✅ Đã chuyển ${reqOps.length} yêu cầu đăng ký VIP Facebook (vip_fb_requests)`)

  const tipsSnap = await oldDb.collection('config').doc('group_tips').get().catch(() => null)
  if (tipsSnap && tipsSnap.exists && Array.isArray(tipsSnap.data()?.tips) && tipsSnap.data().tips.length > 0) {
    await newDb.collection('config').doc('group_tips').set({
      tips: tipsSnap.data().tips,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true })
    console.log(`✅ Đã chuyển ${tipsSnap.data().tips.length} mẹo chăm sóc Group (config/group_tips)`)
  }

  console.log('\n🎉 HOÀN TẤT! Mở trang /admin/vip-facebook trên web mới để kiểm tra ngay.\n')
  process.exit(0)
}

run().catch(err => {
  console.error('❌ Lỗi khi chuyển dữ liệu:', err)
  process.exit(1)
})
