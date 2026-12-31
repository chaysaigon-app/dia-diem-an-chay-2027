// Chạy: node scripts/1-export-old-db.js
const admin = require('firebase-admin')
const fs    = require('fs')
const path  = require('path')

const oldApp = admin.initializeApp({
  credential: admin.credential.cert(require(path.resolve(__dirname, '../serviceAccount-old.json'))),
}, 'old')
const db = oldApp.firestore()

const OUT_DIR = path.resolve(__dirname, '../backup-old-db')
fs.mkdirSync(OUT_DIR, { recursive: true })

function serialize(val) {
  if (val === null || val === undefined) return val
  if (val instanceof admin.firestore.Timestamp) return { __type: 'timestamp', iso: val.toDate().toISOString() }
  if (val instanceof admin.firestore.GeoPoint)  return { __type: 'geopoint', lat: val.latitude, lng: val.longitude }
  if (Array.isArray(val)) return val.map(serialize)
  if (typeof val === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(val)) out[k] = serialize(v)
    return out
  }
  return val
}

const COLLECTIONS = [
  'restaurants', 'menu_items', 'reviews', 'claim_requests',
  'products', 'market_products', 'cong_thuc_knowledge',
  'vegan_knowledge', 'business_knowledge', 'posts',
  'vip_facebook_members', 'vip_members', 'contact_requests',
  'config', 'users', 'sellers',
]

async function run() {
  console.log('\n📦 Đang xuất dữ liệu từ Firebase cũ...\n')
  for (const col of COLLECTIONS) {
    try {
      const snap = await db.collection(col).get()
      const docs = snap.docs.map(d => ({ id: d.id, ...serialize(d.data()) }))
      fs.writeFileSync(path.join(OUT_DIR, `${col}.json`), JSON.stringify(docs, null, 2), 'utf8')
      console.log(`✅ ${col.padEnd(22)} : ${docs.length} docs`)
    } catch (e) {
      console.log(`⚠️ ${col.padEnd(22)} : ${e.message}`)
    }
  }
  console.log(`\n🎉 Xong! Dữ liệu lưu tại: ${OUT_DIR}\n`)
  process.exit(0)
}
run()
