// ✏️ Edit your wedding details here.
export const COUPLE_CONFIG = {
  monogram: {
    firstInitial: 'S',
    secondInitial: 'B',
  },
  groom: {
    en: 'Houy Dalin',
    kh: 'ហួយ ដាលីន',
    titleEn: 'Groom',
    titleKh: 'កូនកំលោះ',
  },
  bride: {
    en: 'Lay Chrian',
    kh: 'ឡាយ ជ្រាន',
    titleEn: 'Bride',
    titleKh: 'កូនក្រមុំ',
  },
  // Wedding date & time in ISO 8601 (Cambodia, UTC+7). The countdown timer
  // and every date shown on the site are derived from this single value.
  weddingDateISO: '2027-02-11T07:00:00+07:00',
  weddingDateDisplay: {
    en: 'Thursday, February 11, 2027',
    kh: 'ថ្ងៃព្រហស្បតិ៍ ទី១១ ខែកុម្ភៈ ឆ្នាំ២០២៧',
  },
  heroSubtitle: {
    en: 'Two hearts united beneath the timeless spires of Angkor',
    kh: 'បេះដូងពីររួមតែមួយ ក្រោមម្លប់ប្រាង្គប្រាសាទអង្គរដ៏រុងរឿង',
  },
  // File lives at public/images/special-memories.png -> served at /images/...
  heroImage: '/images/special-memories.png',
  venue: {
    nameEn: 'Angkor Grand Pavilion',
    nameKh: 'វិមានអង្គរហ្គ្រេន',
    addressEn: 'Kep, Kep Province, CAMBODIA',
    addressKh: 'ក្រុងកែប ខេត្តកែប ព្រះរាជាណាចក្រកម្ពុជា',
    // Venue coordinates shown by the interactive map (marker position).
    // Resolved from the venue Google Maps link (googleMapsUrl below):
    // https://maps.app.goo.gl/gk8QXUEmE1JMfUXw8 -> @10.562927,104.283491 (Kep)
    // Update these two values together with the address above if the venue moves.
    latitude: 10.562927,
    longitude: 104.283491,
    googleMapsUrl: 'https://maps.app.goo.gl/gk8QXUEmE1JMfUXw8',
    // Fallback embed, used only if latitude/longitude above are removed.
    googleMapsEmbedUrl:
      'https://www.openstreetmap.org/export/embed.html?bbox=104.279491%2C10.560427%2C104.287491%2C10.565427&layer=mapnik&marker=10.562927%2C104.283491',
  },

  // ABA Pay gift card. Shown only when a guest declines the RSVP.
  gift: {
    accountName: 'Houy Dalin & Lay Chrian',
    bankName: 'ABA Bank',
    accountNumber: '', // e.g. '000 123 456' (row hidden while empty)
    abaPayLink: '', // paste your ABA payment link (button hidden while empty)
    qrImage: '/images/khmer-qr.png', // KHQR image at public/images/khmer-qr.png (served at /images/khmer-qr.png)
  },

  // YouTube video ID used by the music player
  musicUrl: 'KW-vH_qfL-k',
  musicTitle: {
    en: 'All3rgy - Mongkol Kar (មង្គលការ)',
    kh: 'All3rgy - មង្គលការ',
  },
  story: [
    {
      id: 'first-meeting',
      dateEn: 'November 2021',
      dateKh: 'ខែវិច្ឆិកា ឆ្នាំ២០២១',
      titleEn: 'First Meeting in Phnom Penh',
      titleKh: 'ជំនួបដំបូងនៅរាជធានីភ្នំពេញ',
      descEn:
        'Our paths crossed during an autumn cultural exhibition near the Royal Palace, where a shared appreciation for Khmer art sparked an effortless conversation.',
      descKh:
        'យើងបានជួបគ្នាជាលើកដំបូងក្នុងពិព័រណ៍សិល្បៈវប្បធម៌ក្បែរព្រះបរមរាជវាំង ដែលជាចំណុចចាប់ផ្តើមនៃនិស្ស័យស្នេហ៍របស់យើង។',
      image: '/images/first-meeting.png',
    },
    {
      id: 'first-date',
      dateEn: 'January 2022',
      dateKh: 'ខែមករា ឆ្នាំ២០២២',
      titleEn: 'Sunset Along the Tonle Sap',
      titleKh: 'ថ្ងៃលិចក្បែរដងទន្លេសាប',
      descEn:
        'Over warm jasmine tea as golden reflections danced across the water, we talked for hours and realized we had found a rare sense of home in one another.',
      descKh:
        'ក្រោមពន្លឺថ្ងៃលិចពណ៌មាសចាំងលើផ្ទៃទឹក យើងបានសន្ទនាគ្នាយ៉ាងជ្រាលជ្រៅ និងយល់ពីបេះដូងគ្នាទៅវិញទៅមក។',
      image:
        '/images/first-date.png',
    },
    {
      id: 'special-memories',
      dateEn: 'April 2024',
      dateKh: 'ខែមេសា ឆ្នាំ២០២៤',
      titleEn: 'Khmer New Year in Siem Reap',
      titleKh: 'ពិធីបុណ្យចូលឆ្នាំថ្មីនៅខេត្តសៀមរាប',
      descEn:
        'Celebrating Choul Chnam Thmey surrounded by family, temple blessings, and lantern-lit evenings deepened our bond and our devotion to our heritage.',
      descKh:
        'ការអបអរពិធីបុណ្យចូលឆ្នាំថ្មីប្រពៃណីជាតិជុំគ្នាជាមួយក្រុមគ្រួសារ បានធ្វើឱ្យចំណងស្នេហ៍របស់យើងកាន់តែរឹងមាំ។',
      image:
        '/images/special-memories.png',
    },
    {
      id: 'engagement',
      dateEn: 'December 2025',
      dateKh: 'ខែធ្នូ ឆ្នាំ២០២៥',
      titleEn: 'The Proposal at Dawn',
      titleKh: 'ពាក្យសន្យាស្នេហ៍នាពេលព្រឹកព្រលឹម',
      descEn:
        'As the first rays of dawn illuminated the ancient stone towers of Angkor, a heartfelt promise was spoken—and answered with a joyful "Yes" forever.',
      descKh:
        'នៅពេលពន្លឺព្រះអាទិត្យរះចាំងលើកំពូលប្រាសាទបុរាណ ពាក្យសន្យាស្មោះស្ម័គ្រត្រូវបានពោលឡើង ដើម្បីរួមដំណើរជីវិតជាមួយគ្នាជារៀងរហូត។',
      image:
        '/images/engagement.png',
    },
  ],
  schedule: [
    {
      timeEn: '06:30 AM',
      timeKh: 'ម៉ោង ០៦:៣០ ព្រឹក',
      titleEn: 'Groom’s Procession (He Chamnoun)',
      titleKh: 'ពិធីហែជំនួន',
      descEn:
        'Traditional ceremonial procession accompanied by classical Khmer wedding musicians and offerings.',
      descKh:
        'ពិធីហែជំនួនតាមប្រពៃណីខ្មែរ អមដោយភ្លេងការបុរាណ និងគ្រឿងបណ្ណាការ។',
    },
    {
      timeEn: '08:00 AM',
      timeKh: 'ម៉ោង ០៨:០០ ព្រឹក',
      titleEn: 'Ring Exchange & Dowry Presentation',
      titleKh: 'ពិធីបំពាក់ចិញ្ចៀន និងរៀបរាប់ផ្លែឈើ',
      descEn: 'Formal introduction of elders, dowry blessing, and exchange of wedding rings.',
      descKh: 'ពិធីជួបជុំចាស់ទុំទាំងសងខាង និងពិធីបំពាក់ចិញ្ចៀនភ្ជាប់និស្ស័យ។',
    },
    {
      timeEn: '09:30 AM',
      timeKh: 'ម៉ោង ០៩:៣០ ព្រឹក',
      titleEn: 'Monk Blessing Ceremony (Sot Mun)',
      titleKh: 'ពិធីសូត្រមន្តលើករាសី',
      descEn:
        'Sacred Buddhist chanting and holy water blessing for lifelong peace and prosperity.',
      descKh:
        'និមន្តព្រះសង្ឃសូត្រមន្តប្រសិទ្ធពរជ័យ សិរីមង្គលដល់គូស្វាមីភរិយាថ្មី។',
    },
    {
      timeEn: '10:30 AM',
      timeKh: 'ម៉ោង ១០:៣០ ព្រឹក',
      titleEn: 'Symbolic Hair Cutting (Kat Sak)',
      titleKh: 'ពិធីកាត់សក់បង្កក់សិរី',
      descEn: 'Joyful traditional ceremony symbolizing a fresh beginning together.',
      descKh: 'ពិធីកាត់សក់បង្កក់សិរី ដើម្បីផ្តល់ពរជ័យ និងភាពត្រជាក់ត្រជុំ។',
    },
    {
      timeEn: '11:30 AM',
      timeKh: 'ម៉ោង ១១:៣០ ព្រឹក',
      titleEn: 'Knot Tying & Jasmine Blessing (Chong Dai)',
      titleKh: 'ពិធីសំពះផ្ទឹម និងចងដៃ',
      descEn:
        'Parents and honored guests tie blessed cotton threads around the couple’s wrists.',
      descKh:
        'មាតាបិតា និងភ្ញៀវកិត្តិយសចងអំបោះសីមា និងបាចផ្កាស្លាប្រសិទ្ធពរ។',
    },
    {
      timeEn: '05:30 PM',
      timeKh: 'ម៉ោង ០៥:៣០ ល្ងាច',
      titleEn: 'Evening Royal Banquet Reception',
      titleKh: 'ពិធីពិសាភោជនាហារពេលល្ងាច',
      descEn: 'Candlelit dinner celebration, Apsara welcome dance, and evening festivities.',
      descKh:
        'អញ្ជើញភ្ញៀវកិត្តិយសពិសាភោជនាហារពេលល្ងាច និងរាំលេងកម្សាន្តប្រពៃណីខ្មែរ។',
    },
  ],
  gallery: [
    {
      id: 7,
      category: 'angkor',
      titleEn: 'Houy Dalin & Lay Chrian',
      titleKh: 'ហួយ ដាលីន និង ឡាយ ជ្រាន',
      url: '/images/first-date.png',
      aspect: 'tall',
    },
    {
      id: 1,
      category: 'angkor',
      titleEn: 'Golden Dawn at the Ancient Gallery',
      titleKh: 'ពន្លឺថ្ងៃរះនាថែវប្រាសាទបុរាណ',
      url: '/images/first-meeting.png',
      aspect: 'tall',
    },
    {
      id: 2,
      category: 'silk',
      titleEn: 'Royal Khmer Silk & Gold Brocade',
      titleKh: 'សម្លៀកបំពាក់ប្រពៃណីខ្មែរហូលផាមួង',
      url: '/images/image-copy.png',
      aspect: 'tall',
    },
    {
      id: 3,
      category: 'courtyard',
      titleEn: 'Whispers Beneath Sandstone Arches',
      titleKh: 'ពាក្យសច្ចាក្រោមខ្លោងទ្វារថ្មភក់',
      url: '/images/image-copy-2.png',
      aspect: 'tall',
    },
    {
      id: 4,
      category: 'angkor',
      titleEn: 'Lotus Reflection at Sunrise',
      titleKh: 'ស្រមោលផ្កាឈូកនាពេលព្រឹកព្រលឹម',
      url: '/images/image-copy-4.png',
      aspect: 'tall',
    },
    {
      id: 5,
      category: 'silk',
      titleEn: 'Handwoven Heritage',
      titleKh: 'សិល្បៈតម្បាញប្រពៃណីដូនតា',
      url: '/images/image-copy-3.png',
      aspect: 'tall',
    },
    {
      id: 6,
      category: 'courtyard',
      titleEn: 'Timeless Devotion',
      titleKh: 'ក្តីស្រឡាញ់អមតៈ',
      url: '/images/image-copy-5.png',
      aspect: 'wide',
    },
  ],
};
