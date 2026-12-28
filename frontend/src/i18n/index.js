import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'as', label: 'অসমীয়া' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'bho', label: 'भोजपुरी' },
];

const resources = {
  en: {
    translation: {
      nav: { rates: 'Rate Card', book: 'Book Pickup', dashboard: 'Dashboard', login: 'Login', logout: 'Logout' },
      hero: {
        title: 'Sell Your Scrap Online at Fixed Doorstep Rates',
        subtitle: 'Digital weighing, instant UPI/Cash payout, and verified pickup partners in Guwahati & Patna.',
        ctaBook: 'Schedule Doorstep Pickup',
        ctaRates: 'View Today’s Rates',
      },
      rates: {
        heading: 'Fixed Scrap Rate Card',
        searchPlaceholder: 'Search items (e.g. Copper, AC)...',
        working: 'Working',
        nonWorking: 'Non-Working',
        outOfService: 'Out of Service',
      },
      categories: {
        All: 'All',
        Paper: 'Paper',
        Plastic: 'Plastic',
        Metal: 'Metal',
        'E-Waste': 'E-Waste',
        'Large Appliances': 'Large Appliances',
      },
      booking: {
        title: 'Schedule a Doorstep Pickup',
        step1: '1. Items & Photos',
        step2: '2. Zone & Slot',
        step3: '3. Review',
        confirm: 'Confirm Pickup Booking',
      },
      dashboard: {
        welcome: 'Welcome',
        newPickup: 'New Pickup',
        totalEarned: 'Total Money Earned',
        recycled: 'Scrap Recycled',
        co2Saved: 'Est. CO₂ Saved',
        active: 'Active',
        history: 'History',
      },
    },
  },
  as: {
    translation: {
      nav: { rates: 'দৰ তালিকা', book: 'পিকআপ বুক কৰক', dashboard: 'ডেশ্বব’ৰ্ড', login: 'লগইন', logout: 'লগআউট' },
      hero: {
        title: 'নিৰ্দিষ্ট দৰত ঘৰৰ পৰাই পুৰণি স্ক্ৰেপ বিক্ৰী কৰক',
        subtitle: 'ডিজিটেল ওজন, তৎক্ষণাত UPI/নগদ ধন, গুৱাহাটী আৰু পাটনাত নিৰ্ভৰযোগ্য সেৱা।',
        ctaBook: 'পিকআপ বুক কৰক',
        ctaRates: 'আজিৰ দৰ চাওক',
      },
      rates: {
        heading: 'নিৰ্দিষ্ট স্ক্ৰেপ দৰ তালিকা',
        searchPlaceholder: 'সামগ্ৰী বিচাৰক (যেনে: তাম, এচি)...',
        working: 'চলন্ত',
        nonWorking: 'নচলা',
        outOfService: 'বৰ্তমান উপলব্ধ নহয়',
      },
      categories: {
        All: 'সকলো',
        Paper: 'কাগজ',
        Plastic: 'প্লাষ্টিক',
        Metal: 'ধাতু',
        'E-Waste': 'ই-আৱৰ্জনা',
        'Large Appliances': 'ডাঙৰ সঁজুলি',
      },
      booking: {
        title: 'ঘৰৰ পৰা পিকআপ বুক কৰক',
        step1: '১. সামগ্ৰী আৰু ফটো',
        step2: '২. এলেকা আৰু সময়',
        step3: '৩. পৰ্যালোচনা',
        confirm: 'বুকিং নিশ্চিত কৰক',
      },
      dashboard: {
        welcome: 'স্বাগতম',
        newPickup: 'নতুন পিকআপ',
        totalEarned: 'মুঠ উপাৰ্জন',
        recycled: 'ৰিচাইকেল কৰা স্ক্ৰেপ',
        co2Saved: 'আনুমানিক CO₂ ৰাহি',
        active: 'সক্ৰিয়',
        history: 'ইতিহাস',
      },
    },
  },
  hi: {
    translation: {
      nav: { rates: 'रेट कार्ड', book: 'पिकअप बुक करें', dashboard: 'डैशबोर्ड', login: 'लॉगिन', logout: 'लॉगआउट' },
      hero: {
        title: 'फिक्स्ड रेट पर घर से कबाड़ बेचें',
        subtitle: 'डिजिटल तौल, तुरंत UPI/कैश पेमेंट — गुवाहाटी और पटना में भरोसेमंद पिकअप।',
        ctaBook: 'डोरस्टेप पिकअप बुक करें',
        ctaRates: 'आज के रेट देखें',
      },
      rates: {
        heading: 'फिक्स्ड कबाड़ रेट कार्ड',
        searchPlaceholder: 'आइटम खोजें (जैसे कॉपर, एसी)...',
        working: 'चालू',
        nonWorking: 'खराब',
        outOfService: 'उपलब्ध नहीं',
      },
      categories: {
        All: 'सभी',
        Paper: 'कागज',
        Plastic: 'प्लास्टिक',
        Metal: 'धातु / लोहा',
        'E-Waste': 'ई-कचरा',
        'Large Appliances': 'बड़े उपकरण',
      },
      booking: {
        title: 'डोरस्टेप पिकअप शेड्यूल करें',
        step1: '1. सामान और फोटो',
        step2: '2. ज़ोन और स्लॉट',
        step3: '3. समीक्षा',
        confirm: 'पिकअप कन्फर्म करें',
      },
      dashboard: {
        welcome: 'स्वागत है',
        newPickup: 'नया पिकअप',
        totalEarned: 'कुल कमाई',
        recycled: 'रीसाइकिल कबाड़',
        co2Saved: 'अनुमानित CO₂ बचत',
        active: 'सक्रिय',
        history: 'इतिहास',
      },
    },
  },
  bn: {
    translation: {
      nav: { rates: 'রেট কার্ড', book: 'পিকআপ বুক করুন', dashboard: 'ড্যাশবোর্ড', login: 'লগইন', logout: 'লগআউট' },
      hero: {
        title: 'নির্দিষ্ট দরে বাড়ি থেকে স্ক্র্যাপ বিক্রি করুন',
        subtitle: 'ডিজিটাল ওজন, তাৎক্ষণিক UPI/নগদ পেমেন্ট — গুয়াহাটি ও পাটনায় নির্ভরযোগ্য পরিষেবা।',
        ctaBook: 'ডোরস্টেপ পিকআপ বুক করুন',
        ctaRates: 'আজকের দর দেখুন',
      },
      rates: {
        heading: 'নির্দিষ্ট স্ক্র্যাপ রেট কার্ড',
        searchPlaceholder: 'জিনিস খুঁজুন (যেমন তামা, এসি)...',
        working: 'সচল',
        nonWorking: 'অচল',
        outOfService: 'বর্তমানে বন্ধ',
      },
      categories: {
        All: 'সব',
        Paper: 'কাগজ',
        Plastic: 'প্লাস্টিক',
        Metal: 'ধাতু',
        'E-Waste': 'ই-বর্জ্য',
        'Large Appliances': 'বড় যন্ত্রপাতি',
      },
      booking: {
        title: 'ডোরস্টেপ পিকআপ বুক করুন',
        step1: '১. জিনিস ও ছবি',
        step2: '২. জোন ও সময়',
        step3: '৩. পর্যালোচনা',
        confirm: 'বুকিং নিশ্চিত করুন',
      },
      dashboard: {
        welcome: 'স্বাগতম',
        newPickup: 'নতুন পিকআপ',
        totalEarned: 'মোট আয়',
        recycled: 'রিসাইকেল করা স্ক্র্যাপ',
        co2Saved: 'আনুমানিক CO₂ সাশ্রয়',
        active: 'সক্রিয়',
        history: 'ইতিহাস',
      },
    },
  },
  bho: {
    translation: {
      nav: { rates: 'रेट कार्ड', book: 'पिकअप बुक करीं', dashboard: 'डैशबोर्ड', login: 'लॉगिन', logout: 'लॉगआउट' },
      hero: {
        title: 'तय रेट पर घरहीं से कबाड़ बेचीं',
        subtitle: 'डिजिटल तौल आ तुरंत UPI/कैश पेमेंट — गुवाहाटी आ पटना में भरोसेमंद सेवा।',
        ctaBook: 'पिकअप बुक करीं',
        ctaRates: 'आज के रेट देखीं',
      },
      rates: {
        heading: 'तय कबाड़ रेट कार्ड',
        searchPlaceholder: 'सामान खोजीं (जइसे तांबा, एसी)...',
        working: 'चालू',
        nonWorking: 'खराब',
        outOfService: 'अभी बंद बा',
      },
      categories: {
        All: 'सभ',
        Paper: 'कागज',
        Plastic: 'प्लास्टिक',
        Metal: 'लोहा / धातु',
        'E-Waste': 'ई-कचरा',
        'Large Appliances': 'बड़ सामान',
      },
      booking: {
        title: 'घर से पिकअप बुक करीं',
        step1: '1. सामान आ फोटो',
        step2: '2. एरिया आ टाइम',
        step3: '3. जांच करीं',
        confirm: 'पिकअप पक्का करीं',
      },
      dashboard: {
        welcome: 'स्वागत बा',
        newPickup: 'नया पिकअप',
        totalEarned: 'कुल कमाई',
        recycled: 'रीसाइकिल कबाड़',
        co2Saved: 'अंदाजन CO₂ बचत',
        active: 'चालू',
        history: 'पुरान रिकॉर्ड',
      },
    },
  },
};

const savedLang = localStorage.getItem('preferredLanguage') || 'en';

i18n.use(initReactI18next).init({
  resources,
  lng: savedLang,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;