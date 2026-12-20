# ការដំឡើង Firebase សម្រាប់គេហទំព័រអាពាហ៍ពិពាហ៍ (Prewadding Khmer)

ឯកសារនេះពន្យល់ជាភាសាខ្មែរ អំពីរបៀបភ្ជាប់ Firebase ពិតប្រាកដ ដើម្បីឱ្យ
**Admin Dashboard, RSVP, សារជូនពរ, អំណោយពីចម្ងាយ និង Wedding Content**
ដំណើរការជាមួយគ្នាផ្ទាល់ (real-time) លើគ្រប់ទូរស័ព្ទ និងកុំព្យូទ័រ។

> សំខាន់៖ គេហទំព័រនេះ **មិនរក្សាទុកទិន្នន័យភ្ញៀវក្នុង browser (localStorage)**
> ទេ។ ទិន្នន័យទាំងអស់ស្ថិតនៅក្នុង **Cloud Firestore** ហើយភ្ជាប់ផ្ទាល់តាម
> `onSnapshot`។

---

## 1. អ្វីដែលត្រូវការ

- គណនី Google មួយ សម្រាប់ Firebase Console។
- Project Firebase៖ `prewaddingkh` (មានរួចហើយ)។
- Node.js 18 ឬថ្មីជាងនេះ សម្រាប់ `npm` / `npx firebase-tools`។
- សិទ្ធិក្នុង Vercel Project (បើដាក់គេហទំព័រលើ Vercel)។

---

## 2. បើក Email/Password Authentication

1. ចូល <https://console.firebase.google.com> ហើយជ្រើស project **prewaddingkh**។
2. ចុច **Build → Authentication → Get started** (បើមិនទាន់បើក)។
3. ចូល **Sign-in method → Email/Password → Enable → Save**។
4. ចូល **Users → Add user** បង្កើតគណនី Admin មួយ (ឧ. `reykongkea88@gmail.com`)
   ជាមួយ password ដែលខ្លួនឯងចងចាំ។
5. ចម្លង **User UID** របស់គណនីនោះ (បច្ចុប្បន្ន `thaehEVFolXeXkyfRytXmLYpcli2` សម្រាប់ project `prewaddingkh`)។
   UID នេះជាអត្តសញ្ញាណតែមួយគត់ដែលត្រូវដាក់នៅកន្លែងទាំងបី៖

| កន្លែង | ឈ្មោះអថេរ / តម្លៃ |
|---|---|
| `.env.local` និង Vercel Environment Variables | `VITE_ADMIN_UID=<UID>` |
| `src/lib/firebase.js` | `ADMIN_UID` អានពី `VITE_ADMIN_UID` (គ្មាន fallback ក្នុងកូដ) |
| `firestore.rules` និង `storage.rules` | តម្លៃក្នុង `isAdmin()` |

> `VITE_ADMIN_EMAIL` គ្រាន់តែជាកំណត់ចំណាំ (informational) ប៉ុណ្ណោះ។
> ការផ្ទៀងផ្ទាត់សិទ្ធិ Admin ប្រើ **UID** ជាចម្បង។

---

## 3. កំណត់ Environment Variables

### 3.1 ក្នុងម៉ាស៊ីន (local)

បង្កើត/កែសម្រួលឯកសារ `.env.local` នៅ root នៃ project៖

```env
VITE_FIREBASE_API_KEY=AIza...            # ចាប់ផ្តើមដោយ AIza
VITE_FIREBASE_AUTH_DOMAIN=prewaddingkh.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=prewaddingkh
VITE_FIREBASE_STORAGE_BUCKET=prewaddingkh.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=1021606443598
VITE_FIREBASE_APP_ID=1:1021606443598:web:xxxxxxxx
VITE_FIREBASE_MEASUREMENT_ID=            # បើមិនប្រើ Analytics ទុកទទេ
VITE_ADMIN_UID=thaehEVFolXeXkyfRytXmLYpcli2
VITE_ADMIN_EMAIL=reykongkea88@gmail.com
```

តម្លៃទាំងនេះចម្លងពី **Firebase Console → Project settings → Your apps → Web app → firebaseConfig**។
បើ `VITE_FIREBASE_API_KEY` មិនចាប់ផ្តើមដោយ `AIza` គេហទំព័រនឹងមិនអាចភ្ជាប់ Firestore បានទេ។
នៅ build ផលិតកម្ម (production) បើអថេរ Firebase ខ្វះ ទំព័រ Admin Login នឹងបង្ហាញថា
«Admin sign-in is disabled» — demo login ត្រូវបានបិទនៅ production។

### 3.2 នៅលើ Vercel

1. ចូល Vercel → Project → **Settings → Environment Variables**។
2. បន្ថែមអថេរដូចខាងលើទាំងអស់ ទៅ **Production** និង **Preview**។
3. ចុច **Redeploy** ដើម្បីឱ្យតម្លៃថ្មីមានប្រសិទ្ធភាព។

### 3.3 បើកម៉ាស៊ីន local

```powershell
cd "c:\Users\admin\Downloads\Prewadding_khmer (1)\Prewadding_khmer"
npm install
npm run dev
```

បើក browser ទៅ URL ដែល Vite បង្ហាញ (ឧ. `http://localhost:5173`)។

---

## 4. បោះផ្សាយ Firestore Rules និង Storage Rules

Rules ក្នុង `firestore.rules` និង `storage.rules` ត្រូវបានកែឱ្យត្រូវនឹងទម្រង់ទិន្នន័យថ្មី
(មាន `guestName`, `numberOfGuests`, `guestId`, `weddingSettings`, ថត `wedding/gift/` ។ល។)។
**បើមិនបោះផ្សាយ rules ថ្មីទេ ការសរសេរពី Admin / ភ្ញៀវនឹងត្រូវបដិសេធ (permission-denied)។**

### វិធីទី ១ — តាម Command Line (ណែនាំ)

```powershell
cd "c:\Users\admin\Downloads\Prewadding_khmer (1)\Prewadding_khmer"
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules,storage --project prewaddingkh
```

### សាកល្បង rules មុនបោះផ្សាយ (Emulator tests — មិនប៉ះ project ពិត)

```powershell
npm run test:rules
```

ពាក្យបញ្ជានេះបើក Firestore + Storage Emulator លើគម្រោង demo `demo-prewaddingkh-test`
ហើយរត់តេស្ត ៣០ ក្នុង `tests/rules.test.mjs` (Admin CRUD, ការអានដោយដឹង ID,
RSVP / សារជូនពរ / អំណោយ, ការបដិសេធការសរសេរខុសច្បាប់)។
ត្រូវការ `firebase` CLI (ឬ `npx firebase-tools`) និង Java 21+ នៅលើម៉ាស៊ីន។

### វិធីទី ២ — តាម Firebase Console

- **Firestore Rules:** Firebase Console → **Firestore Database → Rules** → ចម្លងខ្លឹមសារ
  `firestore.rules` ទាំងមូល → **Publish**។
- **Storage Rules:** Firebase Console → **Storage → Rules** → ចម្លងខ្លឹមសារ
  `storage.rules` → **Publish**។

> បើ Console បដិសេធ Storage Rules ដោយសារ project ស្ថិតលើ Spark plan សូមប្តូរទៅ
> Blaze plan ឬប្រើ CLI ខាងលើ។
>
> **សំខាន់៖** ត្រូវចូល Firebase Console → **Storage → Get started** ម្តងជាមុនសិន
> (បើមិនទាន់បានបង្កើត bucket ទេ `firebase deploy --only storage` នឹងរាយកំហុស
> «Firebase Storage has not been set up»)។ បន្ទាប់មកទើបបោះផ្សាយ `storage.rules`។

---

## 5. រចនាសម្ព័ន្ធទិន្នន័យដែលបានប្រើ

| Collection | Document ID | គោលបំណង |
|---|---|---|
| `guests` | `invitationId` (12 តួ) | ឈ្មោះភ្ញៀវ, ទូរស័ព្ទ, ប្រភេទ, `rsvpStatus`, `invitationUrl` + `invitationLink`, `createdAt`, `updatedAt`, `lastSharedAt` ។ល។ |
| `rsvps` | `invitationId` | `attendance` (`confirmed`/`declined`) + `status` (`attending`/`cannot_attend`), `guestCount` + `numberOfGuests`, `guestName`, `message`, `submittedAt`, `createdAt`, `updatedAt` (server timestamps) |
| `wishes` | `invitationId` | `wish` + `message` (អត្ថបទដូចគ្នា), `isApproved`, `guestName`, `createdAt` (server timestamp) |
| `weddingGifts` | `giftId` (បង្កើតដោយ client) | `guestId == giftId`, `guestName`, `phone`, `amount`, `currency`, `message`, `attendanceType: 'cannot_attend'`, `paymentStatus`, `receiptImageUrl`, `createdAt`, `updatedAt` |
| `settings/site` | `site` | ខ្លឹមសារគេហទំព័រ (Wedding Content) អានដោយសាធារណៈ |
| `weddingSettings` | `weddingInfo`, `abaKhqr`, `giftSettings`, `websiteConfig` | ឯកសារចម្លង (mirrors) សរសេរព្រមគ្នាជាមួយ `settings/site` |

Storage៖

- `wedding/{hero|gallery|story|photos|gift}/...` — រូបភាពគេហទំព័រ (QR ប្រើថត `gift`)
- `wedding/gift-receipts/...` — រូបភាពបង្កាន់ដៃអំណោយ (ភ្ញៀវ upload បានតែមួយឯកសារ ≤ 5 MB, JPG/PNG/WEBP)

---

## 6. Backup និង Restore

### 6.1 Backup ងាយស្រួល (តាម Admin Reports)

1. ចូល Admin → **Reports & Export**។
2. នៅផ្នែក **Data Export (JSON / CSV)** (បង្ហាញតែពេលចូលជា Admin) ចុចទាញយក
   `JSON` ឬ `CSV` សម្រាប់ Guests, RSVPs, Wishes, Wedding Gifts។
3. រក្សាទុកឯកសារទាំងនោះក្នុង Google Drive ឬកន្លែងមានសុវត្ថិភាព។
4. CSV មាន UTF-8 BOM ដូច្នេះ Excel / Google Sheets បង្ហាញអក្សរខ្មែរត្រឹមត្រូវ។

> JSON/CSV ទាំងនេះសម្រាប់ **មើល រក្សាទុក និងបញ្ចូលដោយដៃ**។ វាមិនមែនជា
> Firestore managed export ទេ។

### 6.2 Restore ដោយដៃ

- បើត្រូវបន្ថែមភ្ញៀវឡើងវិញ៖ ប្រើ Admin → **Guest Management → Add guest**
  (បង្កើត `invitationId` ថ្មី) ឬបញ្ចូលឯកសារតាម Firebase Console → Firestore → Add document។
- សម្រាប់ `rsvps` / `wishes` សូមប្រើ Document ID = `invitationId` ដូចដើម។
- សម្រាប់ `weddingGifts` សូមរក្សា `paymentStatus` តាមឯកសារ JSON ដើម។

### 6.3 Backup/Restore ពេញលេញ (Firestore Managed Export)

ត្រូវការ Google Cloud CLI និង bucket ក្នុង Cloud Storage (អាចមានការគិតថ្លៃ)៖

```powershell
gcloud config set project prewaddingkh
# Backup
gcloud firestore export gs://prewaddingkh-backups/firestore/2026-12-17
# Restore
gcloud firestore import gs://prewaddingkh-backups/firestore/2026-12-17
```

---

## 7. បញ្ជីត្រួតពិនិត្យ (TESTS 1–6)

ធ្វើតេស្តទាំងនេះបន្ទាប់ពីបោះផ្សាយ rules ថ្មី។ **កុំគិតថា sync ដំណើរការ
រហូតដល់តេស្តទាំងអស់ជាប់។**

### TEST 1 — Admin Login និង Live Data

1. បើក `/admin` → ចូលដោយអ៊ីមែល/ពាក្យសម្ងាត់ Firebase។
2. Dashboard បង្ហាញចំនួនភ្ញៀវ, RSVP, Wishes ដោយគ្មាន error `permission-denied`។
3. បើឃើញ error សូមពិនិត្យថា rules ថ្មីបាន Publish ហើយ UID ត្រូវគ្នា។

### TEST 2 — បន្ថែមភ្ញៀវ ហើយឃើញផ្ទាល់លើឧបករណ៍ផ្សេង

1. បើក Admin លើកុំព្យូទ័រ A និងបើក Admin លើទូរស័ព្ទ B ជាមួយគណនី Admin តែមួយ។
2. លើ A ចុច **Add guest** បង្កើតភ្ញៀវថ្មី។
3. លើ B ភ្ញៀវថ្មីត្រូវបង្ហាញដោយស្វ័យប្រវត្តិដោយមិនចាំបាច់ refresh។

### TEST 3 — RSVP ពីភ្ញៀវ → Admin ឃើញផ្ទាល់

1. ចម្លង invitation link របស់ភ្ញៀវម្នាក់ ហើយបើកក្នុង browser ធម្មតា (មិនមែន admin)។
2. ជ្រើស **Attending** ឬ **Cannot attend** បំពេញចំនួនភ្ញៀវ ហើយផ្ញើ។
3. លើ Admin (ទាំង A និង B)៖ Dashboard, **RSVP Management** និងស្ថានភាពភ្ញៀវ
   ត្រូវផ្លាស់ប្តូរភ្លាម។ សាកផ្ញើ RSVP ទីពីរដោយភ្ញៀវដដែល → ត្រូវបដិសេធ
   (already submitted)។

### TEST 4 — សារជូនពរ និងការអនុម័ត

1. ភ្ញៀវផ្ញើសារជូនពរមួយ។
2. Admin → **Guest Wishes** ឃើញសារថ្មីភ្លាម។
3. ចុច **Approve** → សារបង្ហាញនៅផ្នែកសាធារណៈ។ ចុច **Unapprove** → បាត់វិញ។

### TEST 5 — អំណោយពីចម្ងាយ និងបង្កាន់ដៃ

1. ភ្ញៀវជ្រើស **Cannot attend** ហើយបំពេញទម្រង់អំណោយ ព្រមទាំងបញ្ចូលរូបភាពបង្កាន់ដៃ
   (JPG/PNG/WEBP ≤ 5 MB) រួចផ្ញើ។
2. Admin → **Wedding Gifts** ឃើញអំណោយថ្មីភ្លាម ជាមួយ `pending_verification`។
3. ចុច **Verify** ឬ **Reject** → ស្ថានភាពផ្លាស់ប្តូរភ្លាមលើគ្រប់ឧបករណ៍;
   ចុចមើលរូបបង្កាន់ដៃបាន។

### TEST 6 — Wedding Content និងការទាញយករបាយការណ៍

1. Admin → **Wedding Content**៖ កែឈ្មោះ/កាលបរិច្ឆេទ បញ្ចូលរូប QR ថ្មី
   (ថត `wedding/gift/`) រួចចុច **Save changes**។
2. បើកគេហទំព័រសាធារណៈក្នុង tab ផ្សេង → ការផ្លាស់ប្តូរត្រូវបង្ហាញ។
3. Admin → **Reports & Export**៖ ទាញយកឯកសារ PDF និង JSON/CSV សម្រាប់ Guests,
   RSVPs, Wishes, Gifts។ បើក CSV ក្នុង Excel/Google Sheets ដើម្បីផ្ទៀងផ្ទាត់អក្សរខ្មែរ។

---

## 8. បញ្ហាទូទៅ និងដំណោះស្រាយ

| បញ្ហា | មូលហេតុ / ដំណោះស្រាយ |
|---|---|
| `permission-denied` ពេល Admin បើកទំព័រ | Rules ចាស់មិនទាន់ Publish ឬ UID មិនត្រូវគ្នា។ បោះផ្សាយ `firestore.rules` និង `storage.rules` ថ្មី។ |
| គេហទំព័រនៅតែជា demo mode | `VITE_FIREBASE_API_KEY` ទទេ ឬមិនចាប់ផ្តើមដោយ `AIza`។ បើកម៉ាស៊ីនឡើងវិញ ឬ Redeploy លើ Vercel។ |
| Login បដិសេធ «This account is not authorized» | UID របស់គណនីនោះខុសពី `VITE_ADMIN_UID` / `ADMIN_UID` / `isAdmin()`។ |
| Upload រូបភាពបដិសេធ `storage/unauthorized` | សូម Publish `storage.rules` ថ្មី និងពិនិត្យប្រភេទ/ទំហំឯកសារ (≤ 5 MB, JPG/PNG/WEBP)។ |
| ភ្ញៀវផ្ញើ RSVP មិនបាន | Rules ថ្មីមិនទាន់ Publish ឬ `guestExists` មិនឃើញ guest doc (សូមបង្កើតភ្ញៀវជាមុន)។ |
| Data មិន sync ឆ្លងឧបករណ៍ | ពិនិត្យ internet, បើក Console មើល error, ចុច Retry ឬ Refresh ទំព័រ។ |
