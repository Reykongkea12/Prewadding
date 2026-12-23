// Emulator tests for firestore.rules and storage.rules.

//

// Run with:  npm run test:rules

// (starts the Firestore + Storage emulators from firebase.test.json and runs

//  this file with the Node test runner â€” nothing touches the real project).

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

    firestore: {

      rules: readFileSync(path.join(root, 'firestore.rules'), 'utf8'),

      host: '127.0.0.1',

      port: 8080,

    },

    storage: {

      rules: readFileSync(path.join(root, 'storage.rules'), 'utf8'),

      host: '127.0.0.1',

      port: 9199,

    },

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
});

