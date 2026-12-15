import type { StaffMember, Seller, User } from "@/types";

// ---------------------------------------------------------------------------
// Registered bidders (24). user-001 is the demo bidder (Aarav Mehta).
// ---------------------------------------------------------------------------
export const USERS: User[] = [
  { id: "user-001", name: "Aarav Mehta", email: "user@auctiondemo.com", phone: "+91 98200 41256", city: "Mumbai", state: "Maharashtra", address: "402, Sea Breeze Residency, Bandra West, Mumbai 400050", bio: "Collector of vintage timepieces and modern Indian art. Bidding since 2021.", status: "active", joinedAt: "2024-03-12T09:20:00+05:30", kycVerified: true, hue: 214, preferences: { outbid: true, endingSoon: true, newsletter: true, smsAlerts: false, twoFactor: true } },
  { id: "user-002", name: "Priya Raghavan", email: "priya.raghavan@example.in", phone: "+91 98400 88123", city: "Chennai", state: "Tamil Nadu", status: "active", joinedAt: "2024-01-18T11:05:00+05:30", kycVerified: true, hue: 330 },
  { id: "user-003", name: "Rohan Khosla", email: "rohan.khosla@example.in", phone: "+91 98110 77410", city: "New Delhi", state: "Delhi", status: "active", joinedAt: "2023-11-02T15:40:00+05:30", kycVerified: true, hue: 28 },
  { id: "user-004", name: "Ishita Verma", email: "ishita.verma@example.in", phone: "+91 99870 23418", city: "Bengaluru", state: "Karnataka", status: "active", joinedAt: "2024-05-21T10:12:00+05:30", kycVerified: true, hue: 268 },
  { id: "user-005", name: "Kabir Anand", email: "kabir.anand@example.in", phone: "+91 98730 65129", city: "Kolkata", state: "West Bengal", status: "active", joinedAt: "2024-02-08T18:45:00+05:30", kycVerified: false, hue: 196 },
  { id: "user-006", name: "Sneha Iyer", email: "sneha.iyer@example.in", phone: "+91 90040 11258", city: "Hyderabad", state: "Telangana", status: "active", joinedAt: "2024-06-14T09:30:00+05:30", kycVerified: true, hue: 160 },
  { id: "user-007", name: "Arjun Malhotra", email: "arjun.malhotra@example.in", phone: "+91 99100 34872", city: "Gurugram", state: "Haryana", status: "active", joinedAt: "2023-12-19T13:15:00+05:30", kycVerified: true, hue: 12 },
  { id: "user-008", name: "Meera Nair", email: "meera.nair@example.in", phone: "+91 97450 66301", city: "Kochi", state: "Kerala", status: "active", joinedAt: "2024-04-03T12:00:00+05:30", kycVerified: true, hue: 344 },
  { id: "user-009", name: "Devansh Shah", email: "devansh.shah@example.in", phone: "+91 98250 90214", city: "Ahmedabad", state: "Gujarat", status: "active", joinedAt: "2024-07-27T16:20:00+05:30", kycVerified: true, hue: 44 },
  { id: "user-010", name: "Ananya Bose", email: "ananya.bose@example.in", phone: "+91 98300 44519", city: "Kolkata", state: "West Bengal", status: "suspended", joinedAt: "2024-02-26T10:50:00+05:30", kycVerified: false, hue: 288 },
  { id: "user-011", name: "Vivaan Singhania", email: "vivaan.s@example.in", phone: "+91 98290 12763", city: "Jaipur", state: "Rajasthan", status: "active", joinedAt: "2024-08-09T14:35:00+05:30", kycVerified: true, hue: 220 },
  { id: "user-012", name: "Tara Kulkarni", email: "tara.kulkarni@example.in", phone: "+91 88880 55192", city: "Pune", state: "Maharashtra", status: "active", joinedAt: "2024-09-15T11:10:00+05:30", kycVerified: true, hue: 176 },
  { id: "user-013", name: "Aditya Chauhan", email: "aditya.chauhan@example.in", phone: "+91 94150 77320", city: "Lucknow", state: "Uttar Pradesh", status: "active", joinedAt: "2024-03-30T17:25:00+05:30", kycVerified: false, hue: 96 },
  { id: "user-014", name: "Nandini Reddy", email: "nandini.reddy@example.in", phone: "+91 99490 60287", city: "Hyderabad", state: "Telangana", status: "active", joinedAt: "2024-10-06T09:05:00+05:30", kycVerified: true, hue: 306 },
  { id: "user-015", name: "Reyansh Jain", email: "reyansh.jain@example.in", phone: "+91 93030 41856", city: "Indore", state: "Madhya Pradesh", status: "active", joinedAt: "2024-01-11T15:55:00+05:30", kycVerified: true, hue: 52 },
  { id: "user-016", name: "Zoya Khan", email: "zoya.khan@example.in", phone: "+91 98990 33074", city: "Mumbai", state: "Maharashtra", status: "active", joinedAt: "2024-11-19T13:40:00+05:30", kycVerified: true, hue: 4 },
  { id: "user-017", name: "Kunal Deshmukh", email: "kunal.d@example.in", phone: "+91 90110 28593", city: "Nagpur", state: "Maharashtra", status: "pending", joinedAt: "2025-01-04T10:30:00+05:30", kycVerified: false, hue: 232 },
  { id: "user-018", name: "Sara Fernandes", email: "sara.fernandes@example.in", phone: "+91 98220 71148", city: "Panaji", state: "Goa", status: "active", joinedAt: "2024-06-29T16:50:00+05:30", kycVerified: true, hue: 152 },
  { id: "user-019", name: "Yash Agarwal", email: "yash.agarwal@example.in", phone: "+91 98370 50916", city: "Kanpur", state: "Uttar Pradesh", status: "active", joinedAt: "2024-08-22T11:45:00+05:30", kycVerified: true, hue: 36 },
  { id: "user-020", name: "Diya Kapoor", email: "diya.kapoor@example.in", phone: "+91 98710 83462", city: "Chandigarh", state: "Punjab", status: "active", joinedAt: "2024-12-02T12:20:00+05:30", kycVerified: true, hue: 320 },
  { id: "user-021", name: "Rudra Pratap", email: "rudra.pratap@example.in", phone: "+91 94120 19675", city: "Udaipur", state: "Rajasthan", status: "active", joinedAt: "2024-04-17T18:10:00+05:30", kycVerified: true, hue: 260 },
  { id: "user-022", name: "Aisha Sheikh", email: "aisha.sheikh@example.in", phone: "+91 98210 64702", city: "Bhopal", state: "Madhya Pradesh", status: "active", joinedAt: "2024-09-01T09:55:00+05:30", kycVerified: false, hue: 184 },
  { id: "user-023", name: "Neel Bhaskar", email: "neel.bhaskar@example.in", phone: "+91 99020 43581", city: "Bengaluru", state: "Karnataka", status: "active", joinedAt: "2024-10-28T14:15:00+05:30", kycVerified: true, hue: 204 },
  { id: "user-024", name: "Gauri Pethkar", email: "gauri.pethkar@example.in", phone: "+91 98600 72934", city: "Nashik", state: "Maharashtra", status: "active", joinedAt: "2025-01-09T10:40:00+05:30", kycVerified: true, hue: 240 },
];

// ---------------------------------------------------------------------------
// Staff (admins, managers)
// ---------------------------------------------------------------------------
export const STAFF: StaffMember[] = [
  { id: "staff-001", name: "Rajeev Menon", email: "admin@auctiondemo.com", phone: "+91 98200 10001", roleId: "role-super-admin", role: "super_admin", status: "active", joinedAt: "2023-06-01T09:00:00+05:30", lastLoginAt: "2025-01-15T08:42:00+05:30", hue: 212 },
  { id: "staff-002", name: "Neha Kulkarni", email: "manager@auctiondemo.com", phone: "+91 98200 10002", roleId: "role-admin", role: "admin", status: "active", joinedAt: "2023-08-14T09:00:00+05:30", lastLoginAt: "2025-01-15T09:12:00+05:30", hue: 340 },
  { id: "staff-003", name: "Meher Kaul", email: "curator@auctiondemo.com", phone: "+91 98200 10003", roleId: "role-auction-manager", role: "auction_manager", status: "active", joinedAt: "2023-10-02T09:00:00+05:30", lastLoginAt: "2025-01-15T10:05:00+05:30", hue: 160 },
  { id: "staff-004", name: "Arjun Sethi", email: "arjun.sethi@auctiondemo.com", phone: "+91 98200 10004", roleId: "role-auction-manager", role: "auction_manager", status: "active", joinedAt: "2024-02-19T09:00:00+05:30", lastLoginAt: "2025-01-14T18:30:00+05:30", hue: 28 },
  { id: "staff-005", name: "Divya Iyer", email: "divya.iyer@auctiondemo.com", phone: "+91 98200 10005", roleId: "role-admin", role: "admin", status: "active", joinedAt: "2024-05-06T09:00:00+05:30", lastLoginAt: "2025-01-15T07:50:00+05:30", hue: 268 },
  { id: "staff-006", name: "Kunal Bose", email: "kunal.bose@auctiondemo.com", phone: "+91 98200 10006", roleId: "role-content", role: "admin", status: "inactive", joinedAt: "2024-07-22T09:00:00+05:30", lastLoginAt: "2024-12-28T16:10:00+05:30", hue: 196 },
];

// ---------------------------------------------------------------------------
// Sellers / Auctioneers (12)
// ---------------------------------------------------------------------------
export const SELLERS: Seller[] = [
  {
    id: "seller-001", name: "Jaipur Heritage Gallery", ownerName: "Rajendra Shekhawat", email: "seller@auctiondemo.com", phone: "+91 98290 55001",
    city: "Jaipur", state: "Rajasthan", specialisation: "Watches, Jewellery & Indian Art", verification: "verified", rating: 4.9,
    joinedAt: "2023-07-11T10:00:00+05:30", gstin: "08AAFCJ9192R1Z5", pan: "AAFCJ9192R", commissionRate: 7, bankAccount: "HDFC •••• 4412",
    about: "A third-generation family gallery on MI Road specialising in estate jewellery, vintage watches and Rajput miniature paintings. Every lot is catalogued in-house with provenance notes.", hue: 30,
    settings: { autoPayout: true, emailAlerts: true, bidAlerts: true },
  },
  {
    id: "seller-002", name: "Mumbai Timepieces Co.", ownerName: "Ananya Deshpande", email: "ananya@mumbaitimepieces.in", phone: "+91 98200 55002",
    city: "Mumbai", state: "Maharashtra", specialisation: "Vintage & Collectible Watches", verification: "verified", rating: 4.8,
    joinedAt: "2023-09-04T10:30:00+05:30", gstin: "27AABCM7741Q1Z2", pan: "AABCM7741Q", commissionRate: 8, bankAccount: "ICICI •••• 9081",
    about: "Horological specialists in Fort, Mumbai. Full servicing and authentication records accompany every watch we consign.", hue: 214,
  },
  {
    id: "seller-003", name: "Chennai Gems & Jewels", ownerName: "Lakshmi Narayanan", email: "lakshmi@chennaigems.in", phone: "+91 98400 55003",
    city: "Chennai", state: "Tamil Nadu", specialisation: "Fine Jewellery & Gemstones", verification: "verified", rating: 4.9,
    joinedAt: "2023-11-20T11:00:00+05:30", gstin: "33AACCC2210L1Z7", pan: "AACCC2210L", commissionRate: 8, bankAccount: "SBI •••• 2210",
    about: "Certified gemmologists curating estate jewellery, certified coloured stones and heirloom bridal sets since 1978.", hue: 340,
  },
  {
    id: "seller-004", name: "Nalanda Fine Art", ownerName: "Ishaan Kapoor", email: "ishaan@nalandafineart.in", phone: "+91 98110 55004",
    city: "New Delhi", state: "Delhi", specialisation: "Modern & Contemporary Indian Art", verification: "verified", rating: 4.7,
    joinedAt: "2023-12-08T12:00:00+05:30", gstin: "07AAECN1156F1Z3", pan: "AAECN1156F", commissionRate: 9, bankAccount: "Axis •••• 1156",
    about: "Advisory and consignment house for modern Indian masters, Bengal School works and company-school miniatures.", hue: 268,
  },
  {
    id: "seller-005", name: "Deccan Antiquities", ownerName: "Farida Begum", email: "farida@deccanantiquities.in", phone: "+91 90000 55005",
    city: "Hyderabad", state: "Telangana", specialisation: "Antiques, Arms & Bronzes", verification: "verified", rating: 4.6,
    joinedAt: "2024-01-16T10:00:00+05:30", gstin: "36AAJCD5523M1Z1", pan: "AAJCD5523M", commissionRate: 8, bankAccount: "HDFC •••• 5523",
    about: "Deccan antiquities, metalware, arms and sculpture with documented provenance and export clearances where applicable.", hue: 160,
  },
  {
    id: "seller-006", name: "Classic Motorworks", ownerName: "Vikram Rane", email: "vikram@classicmotorworks.in", phone: "+91 98220 55006",
    city: "Pune", state: "Maharashtra", specialisation: "Classic & Collector Vehicles", verification: "verified", rating: 4.8,
    joinedAt: "2024-02-02T09:30:00+05:30", gstin: "27AAGCC8834P1Z9", pan: "AAGCC8834P", commissionRate: 6, bankAccount: "Kotak •••• 8834",
    about: "Restoration atelier and consignment specialist for vintage saloons, roadsters and classic two-wheelers.", hue: 12,
  },
  {
    id: "seller-007", name: "Bengal Collectors' Cabinet", ownerName: "Sourav Chatterjee", email: "sourav@bengalcabinet.in", phone: "+91 98300 55007",
    city: "Kolkata", state: "West Bengal", specialisation: "Philately, Maps & Ephemera", verification: "verified", rating: 4.5,
    joinedAt: "2024-03-25T11:15:00+05:30", gstin: "19AAFCB3390K1Z4", pan: "AAFCB3390K", commissionRate: 9, bankAccount: "SBI •••• 3390",
    about: "Philatelic and cartographic rarities, company-school prints and archival paper ephemera.", hue: 196,
  },
  {
    id: "seller-008", name: "Kaveri Estates", ownerName: "Prakash Hegde", email: "prakash@kaveriestates.in", phone: "+91 98860 55008",
    city: "Bengaluru", state: "Karnataka", specialisation: "Real Estate & Land", verification: "verified", rating: 4.4,
    joinedAt: "2024-04-29T10:00:00+05:30", gstin: "29AAFHK2218D1Z6", pan: "AAFHK2218D", commissionRate: 5, bankAccount: "HDFC •••• 2218",
    about: "RERA-registered auction consignments of villas, plotted land and heritage properties.", hue: 96,
  },
  {
    id: "seller-009", name: "Sahni Furniture Arcade", ownerName: "Harpreet Sahni", email: "harpreet@sahnifurniture.in", phone: "+91 98150 55009",
    city: "Amritsar", state: "Punjab", specialisation: "Antique & Designer Furniture", verification: "verified", rating: 4.5,
    joinedAt: "2024-06-11T12:30:00+05:30", gstin: "03AACFS6642B1Z8", pan: "AACFS6642B", commissionRate: 8, bankAccount: "PNB •••• 6642",
    about: "Colonial and mid-century furniture, teak bureaus and hand-knotted carpets.", hue: 44,
  },
  {
    id: "seller-010", name: "Bharat Industrial Surplus", ownerName: "Dinesh Patel", email: "dinesh@bharatindustrial.in", phone: "+91 98250 55010",
    city: "Vadodara", state: "Gujarat", specialisation: "Industrial Plant & Machinery", verification: "verified", rating: 4.3,
    joinedAt: "2024-07-19T09:00:00+05:30", gstin: "24AAHCB9910E1Z3", pan: "AAHCB9910E", commissionRate: 5, bankAccount: "Bank of Baroda •••• 9910",
    about: "Decommissioned plant, turbines, machine tools and heavy equipment for industrial auctions.", hue: 220,
  },
  {
    id: "seller-011", name: "Marudhar Silver & Brass", ownerName: "Padma Rathore", email: "padma@marudharsilver.in", phone: "+91 98280 55011",
    city: "Jodhpur", state: "Rajasthan", specialisation: "Silver, Brass & Folk Art", verification: "pending", rating: 0,
    joinedAt: "2025-01-06T14:00:00+05:30", gstin: "08AFEPR1287C1Z2", pan: "AFEPR1287C", commissionRate: 8, bankAccount: "HDFC •••• 1287",
    about: "Family workshop and dealer in Marwar silver, repoussé brass and folk instruments. Awaiting verification.", hue: 344,
  },
  {
    id: "seller-012", name: "Konkan Coastal Homes", ownerName: "Maria Fernandes", email: "maria@konkanhomes.in", phone: "+91 98220 55012",
    city: "Panaji", state: "Goa", specialisation: "Coastal Real Estate", verification: "pending", rating: 0,
    joinedAt: "2025-01-11T11:20:00+05:30", gstin: "30AAKFK4471G1Z5", pan: "AAKFK4471G", commissionRate: 5, bankAccount: "ICICI •••• 4471",
    about: "Goan villas and coastal land parcels. Verification in progress — documents under review.", hue: 152,
  },
  {
    id: "seller-013", name: "Royal Antique Traders", ownerName: "Gopal Purohit", email: "gopal@royalantique.in", phone: "+91 98290 55013",
    city: "Bikaner", state: "Rajasthan", specialisation: "Antiques & Curios", verification: "rejected", verificationNote: "GSTIN could not be validated and provenance papers for submitted lots were incomplete.", rating: 0,
    joinedAt: "2025-01-02T10:10:00+05:30", gstin: "08AAHPR6712N1Z1", pan: "AAHPR6712N", commissionRate: 8, bankAccount: "—",
    about: "Application rejected on 8 Jan 2025. Re-apply with complete documentation.", hue: 28,
  },
];

export function findUser(id: string | null | undefined) {
  return USERS.find((u) => u.id === id);
}
export function findSeller(id: string | null | undefined) {
  return SELLERS.find((s) => s.id === id);
}
export function findStaff(id: string | null | undefined) {
  return STAFF.find((s) => s.id === id);
}
