export const SERVICE_ZONES = {
  Guwahati: [
    { name: 'Bharalumukh', days: 'Mon – Thu', slots: '10:00 AM – 6:00 PM' },
    { name: 'Kumarpara', days: 'Fri – Sat', slots: '10:00 AM – 6:00 PM' },
    { name: 'Fancy Bazar & AT Road', days: 'Mon – Sat', slots: '11:00 AM – 5:00 PM' },
  ],
  Patna: [
    { name: 'Kankarbagh', days: 'Mon – Thu', slots: '10:00 AM – 6:00 PM' },
    { name: 'Boring Road', days: 'Fri – Sat', slots: '10:00 AM – 6:00 PM' },
    { name: 'Rajendra Nagar', days: 'Tue – Sat', slots: '11:00 AM – 5:00 PM' },
  ],
};

export const SCRAP_RATES = {
  Guwahati: {
    standard: [
      { id: 'paper-1', name: 'Newspaper', category: 'Paper', price: 14, unit: 'kg' },
      { id: 'paper-2', name: 'Cardboard / Cartons', category: 'Paper', price: 8, unit: 'kg' },
      { id: 'paper-3', name: 'Books & Copies', category: 'Paper', price: 12, unit: 'kg' },
      { id: 'plastic-1', name: 'Soft Plastic / Bottles', category: 'Plastic', price: 10, unit: 'kg' },
      { id: 'plastic-2', name: 'Hard Plastic', category: 'Plastic', price: 12, unit: 'kg' },
      { id: 'metal-1', name: 'Iron / Steel', category: 'Metal', price: 26, unit: 'kg' },
      { id: 'metal-2', name: 'Aluminium', category: 'Metal', price: 105, unit: 'kg' },
      { id: 'metal-3', name: 'Copper', category: 'Metal', price: 420, unit: 'kg' },
      { id: 'metal-4', name: 'Brass', category: 'Metal', price: 305, unit: 'kg' },
    ],
    appliances: [
      { id: 'app-1', name: 'Split AC (1.5 Ton)', workingPrice: 4200, nonWorkingPrice: 2800, unit: 'piece' },
      { id: 'app-2', name: 'Window AC (1.5 Ton)', workingPrice: 3600, nonWorkingPrice: 2400, unit: 'piece' },
      { id: 'app-3', name: 'Single Door Fridge', workingPrice: 1400, nonWorkingPrice: 900, unit: 'piece' },
      { id: 'app-4', name: 'Double Door Fridge', workingPrice: 2000, nonWorkingPrice: 1200, unit: 'piece' },
      { id: 'app-5', name: 'Washing Machine (Semi)', workingPrice: 1000, nonWorkingPrice: 650, unit: 'piece' },
      { id: 'app-6', name: 'LED / LCD TV (32"+)', workingPrice: 1200, nonWorkingPrice: 450, unit: 'piece' },
    ],
  },
  Patna: {
    standard: [
      { id: 'paper-1', name: 'Newspaper', category: 'Paper', price: 13, unit: 'kg' },
      { id: 'paper-2', name: 'Cardboard / Cartons', category: 'Paper', price: 7, unit: 'kg' },
      { id: 'paper-3', name: 'Books & Copies', category: 'Paper', price: 11, unit: 'kg' },
      { id: 'plastic-1', name: 'Soft Plastic / Bottles', category: 'Plastic', price: 9, unit: 'kg' },
      { id: 'plastic-2', name: 'Hard Plastic', category: 'Plastic', price: 11, unit: 'kg' },
      { id: 'metal-1', name: 'Iron / Steel', category: 'Metal', price: 25, unit: 'kg' },
      { id: 'metal-2', name: 'Aluminium', category: 'Metal', price: 100, unit: 'kg' },
      { id: 'metal-3', name: 'Copper', category: 'Metal', price: 410, unit: 'kg' },
      { id: 'metal-4', name: 'Brass', category: 'Metal', price: 295, unit: 'kg' },
    ],
    appliances: [
      { id: 'app-1', name: 'Split AC (1.5 Ton)', workingPrice: 4000, nonWorkingPrice: 2600, unit: 'piece' },
      { id: 'app-2', name: 'Window AC (1.5 Ton)', workingPrice: 3400, nonWorkingPrice: 2200, unit: 'piece' },
      { id: 'app-3', name: 'Single Door Fridge', workingPrice: 1300, nonWorkingPrice: 850, unit: 'piece' },
      { id: 'app-4', name: 'Double Door Fridge', workingPrice: 1850, nonWorkingPrice: 1100, unit: 'piece' },
      { id: 'app-5', name: 'Washing Machine (Semi)', workingPrice: 950, nonWorkingPrice: 600, unit: 'piece' },
      { id: 'app-6', name: 'LED / LCD TV (32"+)', workingPrice: 1100, nonWorkingPrice: 400, unit: 'piece' },
    ],
  },
};