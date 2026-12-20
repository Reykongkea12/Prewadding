# របៀប Deploy និងបើក Firebase សម្រាប់ Admin (ភាសាខ្មែរ)

គេហទំព័រនេះដំណើរការនៅលើ **Vercel** រួចហើយ។ រូបភាពទាំងអស់ត្រូវបានជួសជុលហើយ។
នៅសល់ជំហានបន្ថែម Firebase ដើម្បីឲ្យ Admin login មានសុវត្ថិភាពពិតប្រាកដ
និងឲ្យការកែរូបថត/ឈ្មោះ/ABA រក្សាទុកជាអចិន្ត្រៃយ៍នៅគ្រប់ឧបករណ៍។

---

## ជំហានទី ១ — បង្កើត Firebase Project (ឥតគិតប្រាក់)

1. ចូលទៅ https://console.firebase.google.com
2. ចុច **Create a project** → ដាក់ឈ្មោះ (ឧ. `prewaddingkh`) → បន្ត រហូតរួចរាល់។

## ជំហានទី ២ — បើក Firestore និង Storage

1. ម៉ឺនុយខាងឆ្វេង → **Firestore Database** → **Create database** →
   ជ្រើស **Start in production mode** → រួចរាល់។
2. ម៉ឺនុយខាងឆ្វេង → **Storage** → **Get started** → **Start in production mode** → រួចរាល់។

## ជំហានទី ៣ — បង្កើត Admin User សម្រាប់ Login

1. ម៉ឺនុយខាងឆ្វេង → **Authentication** → **Get started** →
   ផ្ទាំង **Sign-in method** → បើក **Email/Password** → **Enable** → Save។
2. ផ្ទាំង **Users** → **Add user** → ដាក់អ៊ីមែលរបស់អ្នក និងពាក្យសម្ងាត់រឹងមាំ
   (នេះជាអ៊ីមែល និងពាក្យសម្ងាត់សម្រាប់ចូល Admin នៅ `/admin/login`)។
3. ចងចាំអ៊ីមែលនេះ និង **User UID** របស់គណនីនោះ (ជួរឈរ UID ក្នុងផ្ទាំង Users) — ត្រូវប្រើនៅជំហានទី ៤ និង ៥។

## ជំហានទី ៤ — ដាក់ Rules (ការពារទិន្នន័យ)

នៅក្នុងប្រូជែក្តនេះមានឯកសារ ២៖ `firestore.rules` និង `storage.rules`។
Rules ទាំងពីរនេះផ្ទៀងផ្ទាត់សិទ្ធិ Admin តាម **UID** (`thaehEVFolXeXkyfRytXmLYpcli2`) ដែលត្រូវដូចគ្នានឹង
`VITE_ADMIN_UID` ក្នុង `.env.local` និង Vercel (ដែល `src/lib/firebase.js` អានជា `ADMIN_UID` — គ្មានតម្លៃ fallback ក្នុងកូដ)។ បន្ទាប់មក៖

1. នៅ Firebase Console → **Firestore Database** → ផ្ទាំង **Rules** →
   លុបអត្ថបទចាស់ ចម្លងអត្ថបទពី `firestore.rules` ដែលបានកែរួច → **Publish**។
2. នៅ Firebase Console → **Storage** → ផ្ទាំង **Rules** →
   លុបអត្ថបទចាស់ ចម្លងអត្ថបទពី `storage.rules` ដែលបានកែរួច → **Publish**។
   (បើមិនទាន់ឃើញ Storage ទេ សូមចុច **Get started** មុន — អាចត្រូវដំឡើងទៅ Blaze plan។)

## ជំហានទី ៥ — យក Firebase Keys ដាក់ក្នុង Vercel

1. នៅ Firebase Console → ⚙️ **Project settings** → ផ្ទាំង **General** →
   ផ្នែក **Your apps** → ចុចរូប **Web `</>`** → ដាក់ឈ្មោះ app (ឧ. `website`) → **Register app**។
2. Firebase នឹងបង្ហាញកូដ `firebaseConfig` — ចម្លងតម្លៃ ៦ នេះ៖
   `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`។
3. ចូល https://vercel.com → គណនីរបស់អ្នក → Project
   `prewaddingkhmer` → **Settings** → **Environment Variables** →
   បន្ថែម Key នីមួយៗខាងក្រោម (ជ្រើស **Production** និង **Preview** ទាំងពីរ):

   | Key នៅលើ Vercel | តម្លៃត្រូវដាក់ |
   |---|---|
   | `VITE_FIREBASE_API_KEY` | តម្លៃ `apiKey` |
   | `VITE_FIREBASE_AUTH_DOMAIN` | តម្លៃ `authDomain` |
   | `VITE_FIREBASE_PROJECT_ID` | តម្លៃ `projectId` |
   | `VITE_FIREBASE_STORAGE_BUCKET` | តម្លៃ `storageBucket` |
   | `VITE_FIREBASE_MESSAGING_SENDER_ID` | តម្លៃ `messagingSenderId` |
   | `VITE_FIREBASE_APP_ID` | តម្លៃ `appId` |
   | `VITE_ADMIN_UID` | User UID របស់ Admin (Authentication → Users) — ត្រូវដូច `isAdmin()` ក្នុង rules |
   | `VITE_ADMIN_EMAIL` | អ៊ីមែល Admin របស់អ្នក (ជំហានទី ៣) — សម្រាប់តែកំណត់ចំណាំ |

   > សូមប្រយ័ត្ន៖ Keys ទាំងនេះគ្រាន់តែជា «អត្តសញ្ញាណ» របស់ Firebase project
   > ប៉ុណ្ណោះ មិនមែនជាពាក្យសម្ងាត់ទេ។ សុវត្ថិភាពពិតមកពី Firebase Authentication
   > និង Rules (ជំហានទី ៤)។ **កុំដាក់ពាក្យសម្ងាត់ Admin ចូលក្នុងកូដឡើយ។**

4. ទៅ **Deployments** → ចុច **⋯** នៅលើ deployment ចុងក្រោយ → **Redeploy** — ត្រូវតែបាន deployment ថ្មី (Vite ដាក់តម្លៃ env ចូល bundle ពេល build; ការស្នើ Promote deployment ចាស់នឹងមិនមានតម្លៃថ្មីទេ)
   (ឬ push កូដថ្មីទៅ GitHub) ដើម្បីឲ្យ Vercel យក Env Vars ថ្មី។

## ជំហានទី ៦ — សាកល្បង

1. បើក https://prewaddingkhmer.vercel.app/ — រូបភាពទាំងអស់ត្រូវបង្ហាញ។
2. បើក https://prewaddingkhmer.vercel.app/admin/login —
   ចូលដោយអ៊ីមែល និងពាក្យសម្ងាត់នៅជំហានទី ៣។
3. ម៉ឺនុយ **Wedding Content** → ប្តូរឈ្មោះ ឬរូបថត → **Save** →
   ចុច **Preview** ដើម្បីមើលលទ្ធផល។ ការផ្លាស់ប្តូរនឹងរក្សាទុកជាអចិន្ត្រៃយ៍
   ហើយឃើញនៅគ្រប់ទូរស័ព្ទ/កុំព្យូទ័រទាំងអស់។
4. ផ្លូវ `/admin/...` និង `/invite/...` ត្រូវបង្ហាញទំព័រត្រឹមត្រូវ
   (ដោយសារ `vercel.json` ដែលបានបន្ថែមថ្មី)។

---

## ព័ត៌មានសំខាន់ដែលត្រូវដឹង

- **រូបភាពដែលមានស្រាប់** នៅក្នុង `public/images/` និង `public/img/`
  មិនត្រូវបានលុប ឬផ្លាស់ប្តូរឡើយ។ ផ្លូវដែលខុស `/public/img/...`
  ត្រូវបានកែទៅ `/img/...` និង `/images/...` (វិធីដែល Vercel/Vite បង្ហាញរូប)។
- **បើមិនទាន់ភ្ជាប់ Firebase** នៅ build ផលិតកម្ម (Vercel) ទំព័រ Admin Login នឹងបង្ហាញថា
  «Admin sign-in is disabled» (demo login ត្រូវបានបិទនៅ production ដើម្បីសុវត្ថិភាព)។
  សូមភ្ជាប់ Firebase តាមជំហានខាងលើ។
- **បញ្ជីភ្ញៀវ (Guests / RSVP / Wishes)** ត្រូវបានរក្សាទុកក្នុង Firestore ឥឡូវនេះ៖
  តំណអញ្ជើញផ្ទាល់ខ្លួន `/invitation/…` បើកបាននៅលើឧបករណ៍ណាមួយ ហើយចម្លើយ RSVP
  និងពាក្យជូនពររបស់ភ្ញៀវបង្ហាញក្នុង Admin គ្រប់ឧបករណ៍ទាំងអស់។
- រចនា សោ ពណ៌ មាស/ក្រែម/ផ្កាឈូក ចលនា ភ្លេង និងការរចនាសម្រាប់ទូរស័ព្ទ
  នៅរក្សាដដែលទាំងអស់ — គ្រាន់តែបន្ថែមទំព័រ Admin ថ្មីមួយ។
- ដើម្បីត្រលប់ទៅអត្ថបទ/រូបដើមវិញ៖ ចូល Admin → **Wedding Content** →
  **Reset to original**។
