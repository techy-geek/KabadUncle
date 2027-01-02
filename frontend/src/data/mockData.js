export const SERVICE_ZONES = {
  Guwahati: [
    {
      _id: 'mock-bharalumukh',
      city: 'Guwahati',
      zoneName: 'Bharalumukh',
      slug: 'scrap-pickup-bharalumukh',
      pincodes: ['781009'],
      activeDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
      timeSlots: [
        { window: '10:00 AM - 1:00 PM', startHour: 10, maxCapacity: 10 },
        { window: '2:00 PM - 5:00 PM', startHour: 14, maxCapacity: 10 },
      ],
      isPaused: false,
      minOrderValue: 150,
      doorstepFee: 50,
    },
    {
      _id: 'mock-kumarpara',
      city: 'Guwahati',
      zoneName: 'Kumarpara',
      slug: 'scrap-pickup-kumarpara',
      pincodes: ['781001'],
      activeDays: ['Friday', 'Saturday'],
      timeSlots: [
        { window: '10:00 AM - 1:00 PM', startHour: 10, maxCapacity: 8 },
        { window: '2:00 PM - 5:00 PM', startHour: 14, maxCapacity: 8 },
      ],
      isPaused: false,
      minOrderValue: 150,
      doorstepFee: 50,
    },
  ],
  Patna: [
    {
      _id: 'mock-patna-pilot',
      city: 'Patna',
      zoneName: 'Patna Pilot Zone',
      slug: 'scrap-pickup-patna',
      pincodes: ['800001', '800002', '800013'],
      activeDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      timeSlots: [
        { window: '10:00 AM - 1:00 PM', startHour: 10, maxCapacity: 12 },
        { window: '2:00 PM - 5:00 PM', startHour: 14, maxCapacity: 12 },
      ],
      isPaused: false,
      minOrderValue: 150,
      doorstepFee: 50,
    },
  ],
};

function makeStandard(city, id, en, category, fixedPrice, unit = 'kg') {
  return {
    _id: `${city.toLowerCase()}-${id}`,
    city,
    category,
    itemName: { en, as: '', hi: '', bn: '', bho: '' },
    unit,
    condition: 'standard',
    fixedPrice,
    isAvailable: true,
  };
}

function makeAppliance(city, id, en, workingPrice, nonWorkingPrice) {
  const docs = [];
  if (workingPrice !== null && workingPrice !== undefined) {
    docs.push({
      _id: `${city.toLowerCase()}-${id}-w`,
      city,
      category: 'Appliances/E-Waste',
      itemName: { en, as: '', hi: '', bn: '', bho: '' },
      unit: 'piece',
      condition: 'working',
      fixedPrice: workingPrice,
      isAvailable: true,
    });
  }
  if (nonWorkingPrice !== null && nonWorkingPrice !== undefined) {
    docs.push({
      _id: `${city.toLowerCase()}-${id}-nw`,
      city,
      category: 'Appliances/E-Waste',
      itemName: { en, as: '', hi: '', bn: '', bho: '' },
      unit: 'piece',
      condition: 'non-working',
      fixedPrice: nonWorkingPrice,
      isAvailable: true,
    });
  }
  return docs;
}

function buildFallbackCity(city, p) {
  return [
    // Paper
    makeStandard(city, 'paper-1', 'Newspaper & Books', 'Paper', p.newspaperBooks),
    makeStandard(city, 'paper-2', 'Cardboard & Cartons', 'Paper', p.cardboard),
    makeStandard(city, 'paper-3', 'Office White Paper', 'Paper', p.officePaper),
    makeStandard(city, 'paper-4', 'Magazines & Notebooks', 'Paper', p.magazines),
    // Metals
    makeStandard(city, 'metal-1', 'Scrap Iron & Steel (Loha)', 'Metals', p.ironSteel),
    makeStandard(city, 'metal-2', 'Pure Copper Wire (Tamba)', 'Metals', p.copper),
    makeStandard(city, 'metal-3', 'Brass Utensils (Pital)', 'Metals', p.brass),
    makeStandard(city, 'metal-4', 'Aluminium Vessels', 'Metals', p.aluminium),
    makeStandard(city, 'metal-5', 'Steel Almirah / Heavy Metal', 'Metals', p.heavyMetal),
    // Plastic
    makeStandard(city, 'plastic-1', 'PET Plastic Bottles', 'Plastic', p.petBottles),
    makeStandard(city, 'plastic-2', 'Hard Plastic (Buckets/Chairs)', 'Plastic', p.hardPlastic),
    makeStandard(city, 'plastic-3', 'Mixed Household Plastic', 'Plastic', p.mixedPlastic),
    // Appliances/E-Waste
    ...makeAppliance(city, 'app-1', 'Split AC (1.5 Ton)', p.splitAcW, p.splitAcNW),
    ...makeAppliance(city, 'app-2', 'Window AC', p.windowAcW, p.windowAcNW),
    ...makeAppliance(city, 'app-3', 'Refrigerator (Single/Double Door)', p.fridgeW, p.fridgeNW),
    ...makeAppliance(city, 'app-4', 'Washing Machine', p.washingW, p.washingNW),
    ...makeAppliance(city, 'app-5', 'Microwave Oven', p.microwaveW, p.microwaveNW),
    ...makeAppliance(city, 'app-6', 'Old Laptop / Desktop CPU', p.laptopW, p.laptopNW),
    ...makeAppliance(city, 'app-7', 'Broken Mobile Phone', null, p.phoneNW),
    ...makeAppliance(city, 'app-8', 'Inverter Battery / UPS', p.batteryW, p.batteryNW),
  ];
}

export const SCRAP_RATES = {
  Guwahati: buildFallbackCity('Guwahati', {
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
  Patna: buildFallbackCity('Patna', {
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
};
