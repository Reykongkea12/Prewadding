const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

// Cloud Functions for the Khmer wedding invitation app.
// No guest photo functions remain — the Guest Photo Upload and Guest Photo
// Gallery features have been removed. Cloudinary receipt upload is handled
// entirely in the browser via an unsigned preset (see src/services/cloudinaryUpload.js).

