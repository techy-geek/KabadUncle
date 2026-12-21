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

const sampleRates = [
  {
    city: 'Guwahati',
    category: 'Paper',
    itemName: { en: 'Newspaper', as: 'বাতৰি কাকত', hi: 'अखबार', bn: 'খবরের কাগজ', bho: 'अखबार' },
    unit: 'kg',
    condition: 'standard',
    fixedPrice: 14,
  },
  {
    city: 'Guwahati',
    category: 'Plastic',
    itemName: { en: 'Hard Plastic', as: 'কঠিন প্লাষ্টিক', hi: 'कठोर प्लास्टिक', bn: 'শক্ত প্লাস্টিক', bho: 'कड़ा प्लास्टिक' },
    unit: 'kg',
    condition: 'standard',
    fixedPrice: 12,
  },
  {
    city: 'Guwahati',
    category: 'Metals',
    itemName: { en: 'Iron', as: 'লোহা', hi: 'लोहा', bn: 'লোহা', bho: 'लोहा' },
    unit: 'kg',
    condition: 'standard',
    fixedPrice: 28,
  },
  {
    city: 'Guwahati',
    category: 'Appliances/E-Waste',
    itemName: { en: 'Split AC (1.5 Ton)', as: 'স্প্লিট এচি (১.৫ টন)', hi: 'स्प्लिट एसी (1.5 टन)', bn: 'স্প্লিট এসি (১.৫ টন)', bho: 'स्प्लिट एसी (1.5 टन)' },
    unit: 'piece',
    condition: 'working',
    fixedPrice: 4500,
  },
  {
    city: 'Guwahati',
    category: 'Appliances/E-Waste',
    itemName: { en: 'Split AC (1.5 Ton)', as: 'স্প্লিট এচি (১.৫ টন)', hi: 'स्प्लिट एसी (1.5 टन)', bn: 'স্প্লিট এসি (১.৫ টন)', bho: 'स्प्लिट एसी (1.5 टन)' },
    unit: 'piece',
    condition: 'non-working',
    fixedPrice: 2800,
  },
  {
    city: 'Patna',
    category: 'Paper',
    itemName: { en: 'Newspaper', as: 'বাতৰি কাকত', hi: 'अखबार', bn: 'খবরের কাগজ', bho: 'अखबार' },
    unit: 'kg',
    condition: 'standard',
    fixedPrice: 15,
  },
  {
    city: 'Patna',
    category: 'Metals',
    itemName: { en: 'Iron', as: 'লোহা', hi: 'लोहा', bn: 'লোহা', bho: 'लोहा' },
    unit: 'kg',
    condition: 'standard',
    fixedPrice: 30,
  },
    {
    city: 'Guwahati',
    category: 'Appliances/E-Waste',
    itemName: { en: 'CRT Monitor (Out of Service Test)', as: 'চিআৰটি মনিটৰ', hi: 'सीआरटी मॉनिटर', bn: 'সিআরটি মনিটর', bho: 'सीआरटी मॉनिटर' },
    unit: 'piece',
    condition: 'non-working',
    fixedPrice: 200,
    isAvailable: false,
  },
  {
    city: 'Patna',
    category: 'Plastic',
    itemName: { en: 'Hard Plastic', as: 'কঠিন প্লাষ্টিক', hi: 'कठोर प्लास्टिक', bn: 'শক্ত প্লাস্টিক', bho: 'कड़ा प्लास्टिक' },
    unit: 'kg',
    condition: 'standard',
    fixedPrice: 13,
  },
  {
    city: 'Patna',
    category: 'Appliances/E-Waste',
    itemName: { en: 'Washing Machine', as: 'ৱাশ্বিং মেচিন', hi: 'वॉशिंग मशीन', bn: 'ওয়াশিং মেশিন', bho: 'वाशिंग मशीन' },
    unit: 'piece',
    condition: 'working',
    fixedPrice: 1800,
  },
  {
    city: 'Patna',
    category: 'Appliances/E-Waste',
    itemName: { en: 'Washing Machine', as: 'ৱাশ্বিং মেচিন', hi: 'वॉशिंग मशीन', bn: 'ওয়াশিং মেশিন', bho: 'वाशिंग मशीन' },
    unit: 'piece',
    condition: 'non-working',
    fixedPrice: 900,
  },
];

async function seed() {
  await connectDB();
  for (const zone of pilotZones) {
    await Zone.findOneAndUpdate({ slug: zone.slug }, zone, { upsert: true, new: true });
  }
  for(const rate of sampleRates){
    await RateCard.findOneAndUpdate({
      city: rate.city,
      'itemName.en' : rate.itemName.en,
      condition: rate.condition
    },
    {
      $set: {isAvailable: true, ...rate}
    },
    {upsert: true,new:true}
  );
  }
  console.log('Seed completed for Guwahati & Patna pilot zones.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
