export const INITIAL_SETTINGS = {
  restaurantName: 'ALTAF FOOD COURT',
  tagline: 'Heritage Spice, Charcoal Grill & Fresh Wok — Served at Your Table',
  address: '42 Heritage Bazaar Road, Clock Tower Square, Chennai 600001',
  phone: '+91 98765 43210',
  openingHours: '11:00 AM – 11:00 PM (All Days)',
  serviceRadiusKm: 2,
  upiId: 'altaffoodcourt@demo-upi',
  upiMerchantName: 'Altaf Food Court',
  upiQrImage: '', // Empty uses auto-generated local demo UPI QR graphic; Admin can upload custom placeholder image
};

export const DEMO_ADMIN_CREDENTIALS = {
  adminId: 'ALTAF-ADMIN',
  password: 'Altaf@2026',
  roleLabel: 'Owner & Kitchen Manager (Demo)',
};

export const DEMO_LOCALITIES = [
  { id: 'loc-1', name: 'Clock Tower Main Road', distanceKm: 0.4, area: 'Central Bazaar' },
  { id: 'loc-2', name: 'MG Market Cross Street', distanceKm: 1.2, area: 'South Commercial' },
  { id: 'loc-3', name: 'Metro Junction Residency', distanceKm: 1.8, area: 'East Avenue' },
  { id: 'loc-4', name: 'Riverside Tech Hub', distanceKm: 2.0, area: 'Boundary Zone' },
  { id: 'loc-5', name: 'Outer Bypass Highway', distanceKm: 3.6, area: 'Outside Radius' },
];
