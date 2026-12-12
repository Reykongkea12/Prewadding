# Prewadding_khmer

Khmer / English wedding site with an admin dashboard and personal guest invitations.
React + Vite + Tailwind + Framer Motion + React Router + Firebase Firestore.

## Run
    npm install
    npm run dev        # http://localhost:5173
    npm run build

## Routes
- `/`                          public wedding site
- `/invitation/:invitationId`  personal invitation (envelope "Dear <name>", RSVP, wishes)
- `/admin/login`               admin sign in (demo: admin / admin123)
- `/admin`                     dashboard, `/admin/guests`, `/admin/history`, `/admin/rsvps`, `/admin/wishes`, `/admin/settings`

## Demo mode (default)
`.env.local` ships with placeholder values, so the app stores guests, RSVPs and wishes in the
browser's localStorage. You can test everything locally (open invitation links in the same browser).

## Go live with Firebase
1. Create a Firebase project, add a Web app, enable **Firestore** and **Authentication > Email/Password**.
2. In Authentication, create the admin user (email + a strong password).
3. Copy `.env.example` to `.env.local` and fill in the web app keys. Set `VITE_ADMIN_EMAIL` to the admin email.
   The login then checks your Firebase password (the demo admin/admin123 login is switched off).
4. Edit `firestore.rules`: replace `admin@example.com` with the same admin email.
5. Deploy the rules: `npx firebase-tools deploy --only firestore:rules`
6. Restart `npm run dev`. In Admin > Settings, set the public site address used in invitation links.

### Why these rules
- The guest document ID is the 12-character invitationId. A guest can `get` one document by ID,
  but only the admin can `list` the collection, so guests cannot enumerate other invitations.
- Guests can only create an RSVP/wish for an invitationId that exists, with validated fields, and can
  only change `rsvpStatus` + `updatedAt` on their own guest document.
- Everything else needs the signed-in admin.
- The localStorage admin flag only controls which screens show. The real protection is Firestore rules.

## Firestore data
- `guests/{invitationId}`: name, phone, invitationId, rsvpStatus (pending|confirmed|declined), createdAt, updatedAt
  (+ lastSharedAt, lastSharedVia written by the admin for Invitation History)
- `rsvps/{auto}`: guestId, invitationId, attendance (confirmed|declined), guestCount, message, submittedAt
- `wishes/{auto}`: guestId, invitationId, wish, isApproved, createdAt

## Images
`public/img/image.png` (hero) and `public/images/khqr-couple.png` (ABA gift card).
