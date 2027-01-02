import { connectDB } from '../config/db.js';
import { Zone } from '../models/Zone.js';
import { RateCard } from '../models/RateCard.js';

const pilotZones = [
  {
    city: 'Guwahati',
    zoneName: 'Bharalumukh',
    slug: 'scrap-buyer-bharalumukh-guwahati',
    pincodes: ['781009'],
    activeDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
    timeSlots: [
      { window: '10:00 AM - 1:00 PM', startHour: 10, maxCapacity: 10 },
      { window: '2:00 PM - 5:00 PM', startHour: 14, maxCapacity: 10 },
    ],
    minOrderValue: 150,
    doorstepFee: 50,
  },
  {
    city: 'Guwahati',
    zoneName: 'Kumarpara',
    slug: 'scrap-buyer-kumarpara',
    pincodes: ['781001'],
    activeDays: ['Friday', 'Saturday'],
    timeSlots: [
      { window: '10:00 AM - 1:00 PM', startHour: 10, maxCapacity: 8 },
      { window: '2:00 PM - 5:00 PM', startHour: 14, maxCapacity: 8 },
    ],
    minOrderValue: 150,
    doorstepFee: 50,
  },
  {
    city: 'Patna',
    zoneName: 'Patna Pilot Zone',
    slug: 'scrap-buyer-patna',
    pincodes: ['800001', '800002', '800013'],
    activeDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    timeSlots: [
      { window: '10:00 AM - 1:00 PM', startHour: 10, maxCapacity: 12 },
      { window: '2:00 PM - 5:00 PM', startHour: 14, maxCapacity: 12 },
    ],
    minOrderValue: 150,
    doorstepFee: 50,
  },
];

function buildCityRates(city, p) {
  const std = (category, itemName, fixedPrice) => ({
    city,
    category,
    itemName,
    unit: 'kg',
    condition: 'standard',
    fixedPrice,
    isAvailable: true,
  });

  const app = (itemName, condition, fixedPrice) => ({
    city,
    category: 'Appliances/E-Waste',
    itemName,
    unit: 'piece',
    condition,
    fixedPrice,
    isAvailable: true,
  });

  return [
    // Paper (kg, standard)
    std(
      'Paper',
      { en: 'Newspaper & Books', as: 'বাতৰি কাকত আৰু কিতাপ', hi: 'अखबार और किताबें', bn: 'খবরের কাগজ ও বই', bho: 'अखबार आ किताब' },
      p.newspaperBooks
    ),
    std(
      'Paper',
      { en: 'Cardboard & Cartons', as: 'কাৰ্ডবৰ্ড আৰু কাৰ্টন', hi: 'गत्ता और कार्टन', bn: 'কার্ডবোর্ড ও কার্টন', bho: 'गत्ता आ कार्टन' },
      p.cardboard
    ),
    std(
      'Paper',
      { en: 'Office White Paper', as: 'অফিচ বগা কাগজ', hi: 'ऑफिस सफेद कागज', bn: 'অফিস সাদা কাগজ', bho: 'ऑफिस सफ़ेद कागज़' },
      p.officePaper
    ),
    std(
      'Paper',
      { en: 'Magazines & Notebooks', as: 'আলোচনী আৰু বহী', hi: 'मैगजीन और कॉपी', bn: 'ম্যাগাজিন ও খাতা', bho: 'मैगजीन आ कॉपी' },
      p.magazines
    ),

    // Metals (kg, standard)
    std(
      'Metals',
      { en: 'Scrap Iron & Steel (Loha)', as: 'লোহা আৰু ষ্টীল', hi: 'लोहा और स्टील', bn: 'লোহা ও স্টিল', bho: 'लोहा आ स्टील' },
      p.ironSteel
    ),
    std(
      'Metals',
      { en: 'Pure Copper Wire (Tamba)', as: 'তামাৰ তাঁৰ', hi: 'तांबे का तार', bn: 'তামার তার', bho: 'तांबा के तार' },
      p.copper
    ),
    std(
      'Metals',
      { en: 'Brass Utensils (Pital)', as: 'পিতলৰ বাচন', hi: 'पीतल के बर्तन', bn: 'পিতলের বাসন', bho: 'पीतल के बर्तन' },
      p.brass
    ),
    std(
      'Metals',
      { en: 'Aluminium Vessels', as: 'এলুমিনিয়াম বাচন', hi: 'एल्युमीनियम बर्तन', bn: 'অ্যালুমিনিয়াম বাসন', bho: 'एल्युमीनियम बर्तन' },
      p.aluminium
    ),
    std(
      'Metals',
      { en: 'Steel Almirah / Heavy Metal', as: 'ষ্টীল আলমাৰী / গধুৰ লোহা', hi: 'स्टील अलमारी / भारी लोहा', bn: 'স্টিল আলমারি / ভারী লোহা', bho: 'स्टील अलमारी / भारी लोहा' },
      p.heavyMetal
    ),

    // Plastic (kg, standard)
    std(
      'Plastic',
      { en: 'PET Plastic Bottles', as: 'প্লাষ্টিক বটল', hi: 'पीईटी प्लास्टिक बोतलें', bn: 'পিইটি প্লাস্টিক বোতল', bho: 'प्लास्टिक बोतल' },
      p.petBottles
    ),
    std(
      'Plastic',
      { en: 'Hard Plastic (Buckets/Chairs)', as: 'কঠিন প্লাষ্টিক', hi: 'कठोर प्लास्टिक (बाल्टी/कुर्सी)', bn: 'শক্ত প্লাস্টিক (বালতি/চেয়ার)', bho: 'कड़ा प्लास्टिक (बाल्टी/कुर्सी)' },
      p.hardPlastic
    ),
    std(
      'Plastic',
      { en: 'Mixed Household Plastic', as: 'ঘৰুৱা মিহলি প্লাষ্টিক', hi: 'मिश्रित घरेलू प्लास्टिक', bn: 'মিশ্র গৃহস্থালী প্লাস্টিক', bho: 'मिक्स घरेलू प्लास्टिक' },
      p.mixedPlastic
    ),

    // Appliances/E-Waste (piece, separate working & non-working docs)
    app(
      { en: 'Split AC (1.5 Ton)', as: 'স্প্লিট এচি (১.৫ টন)', hi: 'स्प्लिट एसी (1.5 टन)', bn: 'স্প্লিট এসি (১.৫ টন)', bho: 'स्प्लिट एसी (1.5 टन)' },
      'working',
      p.splitAcW
    ),
    app(
      { en: 'Split AC (1.5 Ton)', as: 'স্প্লিট এচি (১.৫ টন)', hi: 'स्प्लिट एसी (1.5 टन)', bn: 'স্প্লিট এসি (১.৫ টন)', bho: 'स्प्लिट एसी (1.5 टन)' },
      'non-working',
      p.splitAcNW
    ),
    app(
      { en: 'Window AC', as: 'উইণ্ডো এচি', hi: 'विंडो एसी', bn: 'উইন্ডো এসি', bho: 'विंडो एसी' },
      'working',
      p.windowAcW
    ),
    app(
      { en: 'Window AC', as: 'উইণ্ডো এচি', hi: 'विंडो एसी', bn: 'উইন্ডো এসি', bho: 'विंडो एसी' },
      'non-working',
      p.windowAcNW
    ),
    app(
      { en: 'Refrigerator (Single/Double Door)', as: 'ফ্ৰীজ', hi: 'फ्रिज (सिंगल/डबल डोर)', bn: 'ফ্রিজ', bho: 'फ्रिज' },
      'working',
      p.fridgeW
    ),
    app(
      { en: 'Refrigerator (Single/Double Door)', as: 'ফ্ৰীজ', hi: 'फ्रिज (सिंगल/डबल डोर)', bn: 'ফ্রিজ', bho: 'फ्रिज' },
      'non-working',
      p.fridgeNW
    ),
    app(
      { en: 'Washing Machine', as: 'ৱাশ্বিং মেচিন', hi: 'वॉशिंग मशीन', bn: 'ওয়াশিং মেশিন', bho: 'वाशिंग मशीन' },
      'working',
      p.washingW
    ),
    app(
      { en: 'Washing Machine', as: 'ৱাশ্বিং মেচিন', hi: 'वॉशिंग मशीन', bn: 'ওয়াশিং মেশিন', bho: 'वाशिंग मशीन' },
      'non-working',
      p.washingNW
    ),
    app(
      { en: 'Microwave Oven', as: 'মাইক্ৰৱেভ অভেন', hi: 'माइक्रोवेव ओवन', bn: 'মাইক্রোওয়েভ ওভেন', bho: 'माइक्रोवेव ओवन' },
      'working',
      p.microwaveW
    ),
    app(
      { en: 'Microwave Oven', as: 'মাইক্ৰৱেভ অভেন', hi: 'माइक्रोवेव ओवन', bn: 'মাইক্রোওয়েভ ওভেন', bho: 'माइक्रोवेव ओवन' },
      'non-working',
      p.microwaveNW
    ),
    app(
      { en: 'Old Laptop / Desktop CPU', as: 'পুৰণি লেপটপ / চিপিইউ', hi: 'पुराना लैपटॉप / डेस्कटॉप सीपीयू', bn: 'পুরনো ল্যাপটপ / সিপিইউ', bho: 'पुरान लैपटॉप / सीपीयू' },
      'working',
      p.laptopW
    ),
    app(
      { en: 'Old Laptop / Desktop CPU', as: 'পুৰণি লেপটপ / চিপিইউ', hi: 'पुराना लैपटॉप / डेस्कटॉप सीपीयू', bn: 'পুরনো ল্যাপটপ / সিপিইউ', bho: 'पुरान लैपटॉप / सीपीयू' },
      'non-working',
      p.laptopNW
    ),
    app(
      { en: 'Broken Mobile Phone', as: 'ভঙা মবাইল ফোন', hi: 'टूटा मोबाइल फोन', bn: 'ভাঙা মোবাইল ফোন', bho: 'टूटल मोबाइल फोन' },
      'non-working',
      p.phoneNW
    ),
    app(
      { en: 'Inverter Battery / UPS', as: 'ইনভাৰ্টাৰ বেটাৰী / ইউপিএছ', hi: 'इन्वर्टेर बैटरी / यूपीएस', bn: 'ইনভার্টার ব্যাটারি / ইউপিএস', bho: 'इन्वर्टर बैटरी / यूपीएस' },
      'working',
      p.batteryW
    ),
    app(
      { en: 'Inverter Battery / UPS', as: 'ইনভাৰ্টাৰ বেটাৰী / ইউপিএছ', hi: 'इन्वर्टेर बैटरी / यूपीएस', bn: 'ইনভার্টার ব্যাটারি / ইউপিএস', bho: 'इन्वर्टर बैटरी / यूपीएस' },
      'non-working',
      p.batteryNW
    ),
  ];
}

const sampleRates = [
  ...buildCityRates('Guwahati', {
    newspaperBooks: 15,
    cardboard: 9,
    officePaper: 18,
    magazines: 12,
    ironSteel: 28,
    copper: 430,
    brass: 315,
    aluminium: 108,
    heavyMetal: 32,
    petBottles: 12,
    hardPlastic: 14,
    mixedPlastic: 9,
    splitAcW: 4500,
    splitAcNW: 2900,
    windowAcW: 3600,
    windowAcNW: 2400,
    fridgeW: 1600,
    fridgeNW: 950,
    washingW: 1800,
    washingNW: 900,
    microwaveW: 650,
    microwaveNW: 350,
    laptopW: 1200,
    laptopNW: 450,
    phoneNW: 120,
    batteryW: 950,
    batteryNW: 600,
  }),
  ...buildCityRates('Patna', {
    newspaperBooks: 14,
    cardboard: 8,
    officePaper: 17,
    magazines: 11,
    ironSteel: 29,
    copper: 420,
    brass: 305,
    aluminium: 105,
    heavyMetal: 31,
    petBottles: 11,
    hardPlastic: 13,
    mixedPlastic: 8,
    splitAcW: 4200,
    splitAcNW: 2700,
    windowAcW: 3400,
    windowAcNW: 2200,
    fridgeW: 1500,
    fridgeNW: 900,
    washingW: 1700,
    washingNW: 850,
    microwaveW: 600,
    microwaveNW: 320,
    laptopW: 1100,
    laptopNW: 400,
    phoneNW: 100,
    batteryW: 900,
    batteryNW: 550,
  }),
  {
    city: 'Guwahati',
    category: 'Appliances/E-Waste',
    itemName: {
      en: 'CRT Monitor (Out of Service Test)',
      as: 'চিআৰটি মনিটৰ',
      hi: 'सीआरटी मॉनिटर',
      bn: 'সিআরটি মনিটর',
      bho: 'सीआरटी मॉनिटर',
    },
    unit: 'piece',
    condition: 'non-working',
    fixedPrice: 200,
    isAvailable: false,
  },
];

async function seed() {
  await connectDB();
  for (const zone of pilotZones) {
    await Zone.findOneAndUpdate({ slug: zone.slug }, zone, { upsert: true, new: true });
  }
  for (const rate of sampleRates) {
    await RateCard.findOneAndUpdate(
      {
        city: rate.city,
        'itemName.en': rate.itemName.en,
        condition: rate.condition,
      },
      {
        $set: { isAvailable: true, ...rate },
      },
      { upsert: true, new: true }
    );
  }
  console.log(`Seed completed: ${pilotZones.length} pilot zones, ${sampleRates.length} rate cards.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
