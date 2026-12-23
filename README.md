# Prewadding_khmer

Khmer / English wedding site with an admin dashboard and personal guest invitations.
React + Vite + Tailwind + Framer Motion + React Router + Firebase Firestore.

## Run
    npm install
    npm run dev        # http://localhost:5173
    npm run build
    npm run test:rules # emulator tests for firestore.rules + storage.rules
                       # (needs the Firebase CLI + Java; emulators download on first run)

## Routes
- `/`                          public wedding site
- `/invitation/:invitationId`  personal invitation (envelope "Dear <name>", RSVP)
- `/admin/login`               admin sign in (Firebase email + password; local dev without Firebase keys uses demo admin / admin123)
- `/admin`                     dashboard, `/admin/guests`, `/admin/history`, `/admin/rsvps`, `/admin/wishes`,
                               `/admin/photos` (guest photo moderation), `/admin/settings`

## Guest photo moderation (`/admin/photos`)
Guest photos are NOT shown on the public pages — there is no public gallery section on `/` or
`/invitation/:invitationId` any more. The backend is kept as-is:

- Upload pipeline: `src/services/userPhotos.js` (+ `usePhotoSession`, `useUserPhotos`) signs the
  visitor in anonymously, uploads to Storage `user-photos/{auth.uid}/{uniqueName}` (JPEG / PNG /
  WebP, 10 MB each, `USER_PHOTO_MAX_FILES` per batch) and writes a `userPhotos` document with
  `status: 'pending'`. The ready-made upload form / "My uploads" UI lives in
  `src/components/sections/UserPhotoSection.jsx`; it is currently not mounted on any page (mount it
  again by importing it into a page if you ever want guests to upload from the site).
- Admin moderation: **Admin > Guest Photos** (`/admin/photos`) lists every uploaded photo with
  status filters (pending / approved / rejected), approve, reject, lightbox preview and delete
  (deletes both the Firestore record and the Storage file).
- Existing photos, Storage files and Firestore documents are untouched.

## Firebase mode (required)
Guest data, RSVPs, wishes and wedding content are stored in Firebase Firestore (and Firebase
Storage for photos). When you sign in to Admin from any phone or browser, the same Firestore data
loads — it is never stored in browser localStorage. Fill the real web-app keys into `.env.local`
(and the same keys in Vercel Environment Variables) to enable it.

## Go live with Firebase
1. Create a Firebase project, add a Web app, enable **Firestore** and **Authentication > Email/Password**.
   Also enable **Authentication > Sign-in method > Anonymous** — guest photo uploads sign visitors in
   anonymously (without it uploads fail with `auth/operation-not-allowed`).
2. In Authentication, create the admin user (email + a strong password) and copy its **User UID**.
3. Copy `.env.example` to `.env.local` and fill in the web app keys. Set `VITE_ADMIN_UID` to that UID
   (`VITE_ADMIN_EMAIL` is informational only). The login checks your Firebase password and only the
   configured UID may open the dashboard; the demo admin/admin123 login is switched off.
4. Confirm the admin UID inside the `isAdmin()` functions in `firestore.rules` and `storage.rules` matches `VITE_ADMIN_UID` / `ADMIN_UID` (currently `thaehEVFolXeXkyfRytXmLYpcli2` for `reykongkea88@gmail.com`, project `prewaddingkh`).
5. In Firebase Console → **Storage → Get started** (required once per project), then deploy the rules: `npx firebase-tools deploy --only firestore:rules,storage --project prewaddingkh`
6. Restart `npm run dev`. In Admin > Settings, set the public site address used in invitation links.

### Why these rules
- Admin access is by Firebase Auth **UID** only — the UID in `VITE_ADMIN_UID` (read as `ADMIN_UID` in `src/lib/firebase.js`, no hardcoded fallback)
  and the `isAdmin()` check in both rule files must be identical. Any other Firebase account is signed
  out immediately after sign-in — anonymous guest sessions (used for photo uploads) are the only
  exception and they never grant admin access.
- The guest document ID is the 12-character invitationId. A guest can `get` one document by ID,
  but only the admin can `list` the collection, so guests cannot enumerate other invitations.
- Guests can only create an RSVP/wish for an invitationId that already exists, with validated fields
  and server timestamps, and can only change `rsvpStatus` + `updatedAt` on their own guest document.
- Guest photos: a visitor (anonymous Firebase user) may only `create` a file inside
  `user-photos/{their own uid}/` (JPEG/PNG/WebP, 1 B–10 MB, no overwrite, no update) and may only
  create a `userPhotos` document whose `userId` and `storagePath` belong to their own uid, whose
  `imageUrl` points at our Storage bucket and whose `status` is forced to `pending`. Only the admin
  may change `status` (+ `reviewedAt`, `updatedAt`). Everyone can read approved photos, the owner
  and the admin can read anything else, and only the owner or the admin can delete a file/document.
- Everything else needs the signed-in admin; unknown collections are denied.
- Demo login (`admin` / `admin123`) only works in local development builds without Firebase keys.
  Production builds with missing Firebase env vars disable admin sign-in entirely.

## Firestore data
- `guests/{invitationId}`: name + guestName, guestId, invitationId, invitationToken, invitationUrl + invitationLink,
  phone, category, rsvpStatus (pending|confirmed|declined), createdAt, updatedAt
  (+ lastSharedAt, lastSharedVia, shareHistory written by the admin for Invitation History)
- `rsvps/{invitationId}`: guestId, invitationId, guestName, attendance (confirmed|declined),
  status (attending|cannot_attend), guestCount + numberOfGuests, message, submittedAt, createdAt, updatedAt
- `wishes/{invitationId}`: guestId, invitationId, guestName, wish + message, isApproved, createdAt
- `weddingGifts/{giftId}`: guest submissions (receipt uploads in Storage `wedding/gift-receipts/`)
- `userPhotos/{photoId}`: userId, userName, imageUrl, storagePath, status (pending|approved|rejected),
  fileName, contentType, size, uploadedAt, createdAt, updatedAt (+ reviewedAt by the admin);
  files live in Storage `user-photos/{userId}/{fileName}`
- `settings/site` + `weddingSettings/*`: public wedding content, admin write only

## Images
`public/img/image.png` (hero) and `public/images/khqr-couple.png` (ABA gift card).
