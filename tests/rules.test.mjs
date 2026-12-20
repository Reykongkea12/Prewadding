// Emulator tests for firestore.rules and storage.rules.
//
// Run with:  npm run test:rules
// (starts the Firestore + Storage emulators from firebase.test.json and runs
//  this file with the Node test runner — nothing touches the real project).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, describe, it } from 'node:test';

import firebase from 'firebase/compat/app';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

// Must match the admin UID in firestore.rules / storage.rules.
const ADMIN_UID = 'thaehEVFolXeXkyfRytXmLYpcli2';
const OTHER_UID = 'someOtherUserUid1234567890abcd';
const GUEST_ID = 'AbCdEf123456'; // 12-char invitationId that exists
const MISSING_ID = 'ZzYyXx987654'; // valid shape, no guest document
const NEW_GUEST_ID = 'NewGuest1234';
const GIFT_ID = 'giftDocument001';

const ts = () => firebase.firestore.FieldValue.serverTimestamp();

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-prewaddingkh-test',
    firestore: { rules: readFileSync(path.join(root, 'firestore.rules'), 'utf8') },
    storage: { rules: readFileSync(path.join(root, 'storage.rules'), 'utf8') },
  });
});

after(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.clearStorage();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().collection('guests').doc(GUEST_ID).set({
      invitationId: GUEST_ID,
      id: GUEST_ID,
      invitationToken: GUEST_ID,
      invitationUrl: `https://example.com/invitation/${GUEST_ID}`,
      invitationLink: `https://example.com/invitation/${GUEST_ID}`,
      guestId: GUEST_ID,
      name: 'Sokha',
      guestName: 'Sokha',
      phone: '012345678',
      category: 'Family',
      rsvpStatus: 'pending',
      createdAt: ts(),
      updatedAt: ts(),
      lastSharedAt: null,
      lastSharedVia: null,
      shareHistory: [],
    });
  });
});

const guestDb = () => testEnv.unauthenticatedContext().firestore();
const adminDb = () => testEnv.authenticatedContext(ADMIN_UID, { email: 'admin@example.com' }).firestore();
const otherDb = () => testEnv.authenticatedContext(OTHER_UID, { email: 'visitor@example.com' }).firestore();

const newGuestDoc = (id = NEW_GUEST_ID, overrides = {}) => ({
  invitationId: id,
  id,
  invitationToken: id,
  invitationUrl: `https://example.com/invitation/${id}`,
  invitationLink: `https://example.com/invitation/${id}`,
  guestId: id,
  name: 'Dara',
  guestName: 'Dara',
  phone: '098765432',
  category: 'Friend',
  rsvpStatus: 'pending',
  createdAt: ts(),
  updatedAt: ts(),
  lastSharedAt: null,
  lastSharedVia: null,
  shareHistory: [],
  ...overrides,
});

const validRsvp = (overrides = {}) => ({
  guestId: GUEST_ID,
  invitationId: GUEST_ID,
  guestName: 'Sokha',
  attendance: 'confirmed',
  status: 'attending',
  guestCount: 2,
  numberOfGuests: 2,
  message: 'See you there!',
  submittedAt: ts(),
  createdAt: ts(),
  updatedAt: ts(),
  ...overrides,
});

const declinedRsvp = (overrides = {}) =>
  validRsvp({
    attendance: 'declined',
    status: 'cannot_attend',
    guestCount: 0,
    numberOfGuests: 0,
    ...overrides,
  });

const validWish = (overrides = {}) => ({
  guestId: GUEST_ID,
  invitationId: GUEST_ID,
  guestName: 'Sokha',
  wish: 'Wishing you a lifetime of happiness',
  message: 'Wishing you a lifetime of happiness',
  isApproved: false,
  createdAt: ts(),
  ...overrides,
});

const validGift = (id = GIFT_ID, overrides = {}) => ({
  guestId: id,
  guestName: 'Sokha',
  phone: '012345678',
  amount: 50,
  currency: 'USD',
  message: 'Congratulations!',
  attendanceType: 'cannot_attend',
  paymentStatus: 'pending_verification',
  receiptImageUrl: '',
  createdAt: ts(),
  updatedAt: ts(),
  ...overrides,
});

/* ------------------------------------------------------------------ guests */

describe('guests/{invitationId}', () => {
  it('lets a visitor read ONE invitation when they know the exact ID', async () => {
    await assertSucceeds(guestDb().collection('guests').doc(GUEST_ID).get());
  });

  it('blocks listing the collection for visitors and non-admin accounts', async () => {
    await assertFails(guestDb().collection('guests').get());
    await assertFails(otherDb().collection('guests').get());
  });

  it('lets the admin list, create and delete guests', async () => {
    await assertSucceeds(adminDb().collection('guests').get());
    await assertSucceeds(adminDb().collection('guests').doc(NEW_GUEST_ID).set(newGuestDoc()));
    await assertSucceeds(adminDb().collection('guests').doc(NEW_GUEST_ID).delete());
  });

  it('rejects an admin create with invalid fields or a non-12-char ID', async () => {
    await assertFails(
      adminDb().collection('guests').doc(NEW_GUEST_ID).set(newGuestDoc(NEW_GUEST_ID, { category: 'Unknown' }))
    );
    await assertFails(
      adminDb().collection('guests').doc(NEW_GUEST_ID).set(newGuestDoc(NEW_GUEST_ID, { rsvpStatus: 'confirmed' }))
    );
    await assertFails(
      adminDb().collection('guests').doc(NEW_GUEST_ID).set(newGuestDoc(NEW_GUEST_ID, { name: 'Dara', guestName: 'Other' }))
    );
    await assertFails(adminDb().collection('guests').doc('short').set(newGuestDoc('short')));
  });

  it('blocks visitors and non-admin accounts from creating or deleting guests', async () => {
    await assertFails(guestDb().collection('guests').doc(NEW_GUEST_ID).set(newGuestDoc()));
    await assertFails(otherDb().collection('guests').doc(NEW_GUEST_ID).set(newGuestDoc()));
    await assertFails(guestDb().collection('guests').doc(GUEST_ID).delete());
    await assertFails(otherDb().collection('guests').doc(GUEST_ID).delete());
  });

  it('allows a visitor to change ONLY rsvpStatus + updatedAt on their own invitation', async () => {
    await assertSucceeds(
      guestDb().collection('guests').doc(GUEST_ID).update({ rsvpStatus: 'confirmed', updatedAt: ts() })
    );
    await assertFails(
      guestDb()
        .collection('guests')
        .doc(GUEST_ID)
        .update({ rsvpStatus: 'declined', updatedAt: ts(), name: 'Hacked' })
    );
    await assertFails(
      guestDb().collection('guests').doc(GUEST_ID).update({ rsvpStatus: 'pending', updatedAt: ts() })
    );
    await assertFails(
      guestDb()
        .collection('guests')
        .doc(GUEST_ID)
        .update({ rsvpStatus: 'confirmed', updatedAt: '2020-01-01T00:00:00.000Z' })
    );
  });

  it('lets the admin edit guest details but never change the invitation identity', async () => {
    await assertSucceeds(
      adminDb().collection('guests').doc(GUEST_ID).update({
        name: 'Sokha Chan',
        guestName: 'Sokha Chan',
        phone: '011222333',
        category: 'VIP',
        updatedAt: ts(),
      })
    );
    await assertFails(
      adminDb().collection('guests').doc(GUEST_ID).update({ invitationId: MISSING_ID, updatedAt: ts() })
    );
    await assertFails(
      adminDb().collection('guests').doc(GUEST_ID).update({ category: 'Unknown', updatedAt: ts() })
    );
  });
});

/* ------------------------------------------------------------------- rsvps */

describe('rsvps/{invitationId}', () => {
  it('accepts a validated RSVP for an existing invitation with server timestamps', async () => {
    await assertSucceeds(guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp()));
  });

  it('accepts a declined RSVP with zero guests', async () => {
    await assertSucceeds(guestDb().collection('rsvps').doc(GUEST_ID).set(declinedRsvp()));
  });

  it('rejects RSVPs for invitations that do not exist', async () => {
    await assertFails(
      guestDb()
        .collection('rsvps')
        .doc(MISSING_ID)
        .set(validRsvp({ guestId: MISSING_ID, invitationId: MISSING_ID }))
    );
  });

  it('rejects inconsistent or out-of-range RSVP fields', async () => {
    await assertFails(guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp({ status: 'cannot_attend' })));
    await assertFails(
      guestDb().collection('rsvps').doc(GUEST_ID).set(declinedRsvp({ guestCount: 1, numberOfGuests: 1 }))
    );
    await assertFails(
      guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp({ guestCount: 11, numberOfGuests: 11 }))
    );
    await assertFails(guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp({ numberOfGuests: 3 })));
    await assertFails(
      guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp({ createdAt: '2026-01-01T00:00:00.000Z' }))
    );
    await assertFails(guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp({ guestId: 'someoneElse' })));
    await assertFails(guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp({ extraField: true })));
    await assertFails(guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp({ message: 'x'.repeat(1001) })));
  });

  it('prevents visitors from overwriting, listing, editing or deleting RSVPs', async () => {
    await assertSucceeds(guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp()));
    await assertFails(guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp({ guestCount: 5, numberOfGuests: 5 })));
    await assertFails(guestDb().collection('rsvps').get());
    await assertFails(guestDb().collection('rsvps').doc(GUEST_ID).update({ guestCount: 5, numberOfGuests: 5 }));
    await assertFails(guestDb().collection('rsvps').doc(GUEST_ID).delete());
    await assertFails(otherDb().collection('rsvps').doc(GUEST_ID).delete());
    await assertFails(otherDb().collection('rsvps').get());
  });

  it('lets a visitor read back their own RSVP only when the invitation exists', async () => {
    await assertSucceeds(guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp()));
    await assertSucceeds(guestDb().collection('rsvps').doc(GUEST_ID).get());
    await assertFails(guestDb().collection('rsvps').doc(MISSING_ID).get());
  });

  it('lets the admin list, edit and delete RSVPs', async () => {
    await assertSucceeds(guestDb().collection('rsvps').doc(GUEST_ID).set(validRsvp()));
    await assertSucceeds(adminDb().collection('rsvps').get());
    await assertSucceeds(adminDb().collection('rsvps').doc(GUEST_ID).update(declinedRsvp({ updatedAt: ts() })));
    await assertSucceeds(adminDb().collection('rsvps').doc(GUEST_ID).delete());
  });
});

/* ------------------------------------------------------------------ wishes */

describe('wishes/{invitationId}', () => {
  it('accepts one unapproved wish with matching message alias + server timestamp', async () => {
    await assertSucceeds(guestDb().collection('wishes').doc(GUEST_ID).set(validWish()));
  });

  it('rejects pre-approved wishes, alias mismatches and wishes for missing invitations', async () => {
    await assertFails(guestDb().collection('wishes').doc(GUEST_ID).set(validWish({ isApproved: true })));
    await assertFails(guestDb().collection('wishes').doc(GUEST_ID).set(validWish({ message: 'different' })));
    await assertFails(guestDb().collection('wishes').doc(GUEST_ID).set(validWish({ wish: '', message: '' })));
    await assertFails(
      guestDb().collection('wishes').doc(GUEST_ID).set(validWish({ createdAt: '2026-01-01T00:00:00.000Z' }))
    );
    await assertFails(guestDb().collection('wishes').doc(GUEST_ID).set(validWish({ extraField: true })));
    await assertFails(
      guestDb().collection('wishes').doc(MISSING_ID).set(validWish({ guestId: MISSING_ID, invitationId: MISSING_ID }))
    );
  });

  it('prevents visitors from listing, editing (approving) or deleting wishes', async () => {
    await assertSucceeds(guestDb().collection('wishes').doc(GUEST_ID).set(validWish()));
    await assertFails(guestDb().collection('wishes').get());
    await assertFails(otherDb().collection('wishes').get());
    await assertFails(guestDb().collection('wishes').doc(GUEST_ID).update({ isApproved: true }));
    await assertFails(guestDb().collection('wishes').doc(GUEST_ID).delete());
    await assertFails(otherDb().collection('wishes').doc(GUEST_ID).update({ isApproved: true }));
  });

  it('lets a visitor read the wishes of an existing invitation only', async () => {
    await assertSucceeds(guestDb().collection('wishes').doc(GUEST_ID).set(validWish()));
    await assertSucceeds(guestDb().collection('wishes').doc(GUEST_ID).get());
    await assertFails(guestDb().collection('wishes').doc(MISSING_ID).get());
  });

  it('lets the admin list, approve and delete wishes', async () => {
    await assertSucceeds(guestDb().collection('wishes').doc(GUEST_ID).set(validWish()));
    await assertSucceeds(adminDb().collection('wishes').get());
    await assertSucceeds(adminDb().collection('wishes').doc(GUEST_ID).update({ isApproved: true }));
    await assertSucceeds(adminDb().collection('wishes').doc(GUEST_ID).delete());
  });
});

/* ------------------------------------------------------------ weddingGifts */

const RECEIPT_URL =
  'https://firebasestorage.googleapis.com/v0/b/prewaddingkh.firebasestorage.app/o/wedding%2Fgift-receipts%2Fabc123.jpg?alt=media&token=abc';

describe('weddingGifts/{giftId}', () => {
  it('accepts a pending guest gift with an optional emulator receipt URL', async () => {
    await assertSucceeds(guestDb().collection('weddingGifts').doc(GIFT_ID).set(validGift()));
    await assertSucceeds(
      guestDb()
        .collection('weddingGifts')
        .doc('giftDocument002')
        .set(validGift('giftDocument002', { receiptImageUrl: RECEIPT_URL }))
    );
    await assertFails(guestDb().collection('weddingGifts').doc(GIFT_ID).get());
    await assertFails(guestDb().collection('weddingGifts').get());
  });

  it('rejects pre-verified / attending / mismatched / out-of-host gift writes', async () => {
    await assertFails(
      guestDb().collection('weddingGifts').doc(GIFT_ID).set(validGift(GIFT_ID, { paymentStatus: 'verified' }))
    );
    await assertFails(
      guestDb().collection('weddingGifts').doc(GIFT_ID).set(validGift(GIFT_ID, { attendanceType: 'attending' }))
    );
    await assertFails(
      guestDb().collection('weddingGifts').doc(GIFT_ID).set(validGift(GIFT_ID, { guestId: 'anotherGuest' }))
    );
    await assertFails(
      guestDb()
        .collection('weddingGifts')
        .doc(GIFT_ID)
        .set(validGift(GIFT_ID, { receiptImageUrl: 'https://evil.example.com/receipt.jpg' }))
    );
    await assertFails(guestDb().collection('weddingGifts').doc(GIFT_ID).set(validGift(GIFT_ID, { amount: 0 })));
    await assertFails(guestDb().collection('weddingGifts').doc(GIFT_ID).set(validGift(GIFT_ID, { currency: 'EUR' })));
    await assertFails(
      guestDb().collection('weddingGifts').doc(GIFT_ID).set(validGift(GIFT_ID, { adminNote: 'hi' }))
    );
  });

  it('keeps gift records admin-only for reads, status changes and deletes', async () => {
    await assertSucceeds(guestDb().collection('weddingGifts').doc(GIFT_ID).set(validGift()));
    await assertSucceeds(adminDb().collection('weddingGifts').get());
    await assertSucceeds(adminDb().collection('weddingGifts').doc(GIFT_ID).get());
    await assertSucceeds(
      adminDb().collection('weddingGifts').doc(GIFT_ID).update({ paymentStatus: 'verified', updatedAt: ts() })
    );
    await assertFails(otherDb().collection('weddingGifts').get());
    await assertFails(otherDb().collection('weddingGifts').doc(GIFT_ID).update({ paymentStatus: 'verified' }));
    await assertFails(otherDb().collection('weddingGifts').doc(GIFT_ID).delete());
    await assertSucceeds(adminDb().collection('weddingGifts').doc(GIFT_ID).delete());
  });
});

/* ---------------------------------------------- settings / unknown paths */

describe('settings, weddingSettings and unknown collections', () => {
  it('lets anyone read site content but only the admin write it', async () => {
    await assertSucceeds(adminDb().collection('settings').doc('site').set({ title: 'Wedding' }));
    await assertSucceeds(guestDb().collection('settings').doc('site').get());
    await assertSucceeds(otherDb().collection('settings').doc('site').get());
    await assertFails(guestDb().collection('settings').doc('site').set({ title: 'Hacked' }));
    await assertFails(otherDb().collection('settings').doc('site').update({ title: 'Hacked' }));

    await assertSucceeds(adminDb().collection('weddingSettings').doc('weddingInfo').set({ date: '2027-01-01' }));
    await assertSucceeds(guestDb().collection('weddingSettings').doc('weddingInfo').get());
    await assertFails(guestDb().collection('weddingSettings').doc('weddingInfo').set({ date: 'x' }));
  });

  it('denies everything not explicitly allowed (default deny)', async () => {
    await assertFails(guestDb().collection('unknownCollection').doc('anyDoc').set({ a: 1 }));
    await assertFails(otherDb().collection('unknownCollection').doc('anyDoc').get());
    await assertFails(adminDb().collection('unknownCollection').doc('anyDoc').set({ a: 1 }));
  });
});

/* ------------------------------------------------------------------ storage */

const BUCKET = 'gs://demo-prewaddingkh-test.appspot.com';
const bytes = () => new Uint8Array([1, 2, 3, 4]);

const guestStorage = () => testEnv.unauthenticatedContext().storage(BUCKET);
const adminStorage = () => testEnv.authenticatedContext(ADMIN_UID, { email: 'admin@example.com' }).storage(BUCKET);
const otherStorage = () => testEnv.authenticatedContext(OTHER_UID, { email: 'visitor@example.com' }).storage(BUCKET);

describe('storage: wedding/gift-receipts/{fileName}', () => {
  it('lets a visitor upload a single image receipt (jpg/png/webp) of up to 5 MB', async () => {
    await assertSucceeds(
      guestStorage().ref('wedding/gift-receipts/receipt1.jpg').put(bytes(), { contentType: 'image/jpeg' })
    );
    await assertSucceeds(
      guestStorage().ref('wedding/gift-receipts/receipt2.png').put(bytes(), { contentType: 'image/png' })
    );
    await assertSucceeds(
      guestStorage().ref('wedding/gift-receipts/receipt3.webp').put(bytes(), { contentType: 'image/webp' })
    );
  });

  it('rejects non-image and empty receipt uploads', async () => {
    await assertFails(
      guestStorage().ref('wedding/gift-receipts/receipt.exe').put(bytes(), { contentType: 'application/octet-stream' })
    );
    await assertFails(
      guestStorage().ref('wedding/gift-receipts/receipt.txt').put(bytes(), { contentType: 'text/plain' })
    );
    await assertFails(
      guestStorage().ref('wedding/gift-receipts/empty.jpg').put(new Uint8Array(0), { contentType: 'image/jpeg' })
    );
  });

  it('stops visitors from overwriting, deleting or listing receipts but allows download by URL', async () => {
    await assertSucceeds(
      guestStorage().ref('wedding/gift-receipts/overwrite-me.jpg').put(bytes(), { contentType: 'image/jpeg' })
    );
    await assertSucceeds(guestStorage().ref('wedding/gift-receipts/overwrite-me.jpg').getMetadata());
    await assertFails(
      guestStorage().ref('wedding/gift-receipts/overwrite-me.jpg').put(bytes(), { contentType: 'image/jpeg' })
    );
    await assertFails(guestStorage().ref('wedding/gift-receipts/overwrite-me.jpg').delete());
    await assertFails(guestStorage().ref('wedding/gift-receipts').listAll());
    await assertFails(otherStorage().ref('wedding/gift-receipts/overwrite-me.jpg').delete());
  });

  it('lets the admin list and delete receipts', async () => {
    await assertSucceeds(
      guestStorage().ref('wedding/gift-receipts/admin-removes-me.jpg').put(bytes(), { contentType: 'image/jpeg' })
    );
    await assertSucceeds(adminStorage().ref('wedding/gift-receipts').listAll());
    await assertSucceeds(adminStorage().ref('wedding/gift-receipts/admin-removes-me.jpg').delete());
  });
});

describe('storage: wedding/{folder}/{fileName} and other paths', () => {
  it('lets public view wedding images but only the admin upload them', async () => {
    await assertSucceeds(
      adminStorage().ref('wedding/gift/qr-aba.png').put(bytes(), { contentType: 'image/png' })
    );
    await assertSucceeds(adminStorage().ref('wedding/hero/cover.jpg').put(bytes(), { contentType: 'image/jpeg' }));
    await assertSucceeds(guestStorage().ref('wedding/gift/qr-aba.png').getMetadata());
    await assertSucceeds(guestStorage().ref('wedding/hero/cover.jpg').getMetadata());
    await assertFails(
      guestStorage().ref('wedding/hero/cover.jpg').put(bytes(), { contentType: 'image/jpeg' })
    );
    await assertFails(
      otherStorage().ref('wedding/gallery/photo.jpg').put(bytes(), { contentType: 'image/jpeg' })
    );
    await assertFails(guestStorage().ref('wedding/hero/cover.jpg').delete());
  });

  it('denies anything outside the wedding/prefix', async () => {
    await assertFails(adminStorage().ref('private/secret.jpg').put(bytes(), { contentType: 'image/jpeg' }));
    await assertFails(guestStorage().ref('private/secret.jpg').getMetadata());
  });
});
