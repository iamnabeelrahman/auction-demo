import type { Auction, AuctionStatus, AuctionType, Bid, BidStatus } from "@/types";
import { hashString, seededRandom, sample } from "@/lib/utils";
import { USERS } from "./people";

// ---------------------------------------------------------------------------
// Base catalogue — every image in /public/images/auctions maps to a lot.
// Time-based fields are computed relative to `now` when the demo is seeded.
// ---------------------------------------------------------------------------

interface LotSeed {
  id: string; // also the primary image slug
  title: string;
  subtitle: string;
  categoryId: string;
  sellerId: string;
  startingPrice: number;
  reservePrice: number;
  minIncrement: number;
  currentBid: number;
  bids: number; // 0 → derive from price movement
  status: AuctionStatus;
  outcome?: "sold" | "unsold";
  winnerId?: string;
  winningBid?: number;
  /** For live: ms until end. For upcoming: ms until start. For ended: ms since end (negative = past). For draft/paused/cancelled: ms offset. */
  offset: number;
  duration?: number; // ms; default 7 days
  featured?: boolean;
  auctionType?: AuctionType;
  period: string;
  dimensions: string;
  condition: string;
  provenance: string;
  description: string;
  tags: string[];
  extraSpecs?: [string, string][];
  images?: string[];
  location?: string;
  views?: number;
  watchers?: number;
}

const H = 3600_000;
const D = 24 * H;
const M = 60_000;

const LIVE_LOTS: LotSeed[] = [
  {
    id: "watch-royal-oak", title: "Steel & Gold-Tone Chronograph, Ref. 26331 — Midnight Blue Dial", subtitle: "Swiss, circa 2019 · Automatic · Full set with box and papers",
    categoryId: "cat-watches", sellerId: "seller-002", startingPrice: 1800000, reservePrice: 2000000, minIncrement: 50000, currentBid: 2650000, bids: 0,
    status: "live", offset: 2 * H + 40 * M, duration: 7 * D, featured: true, auctionType: "Reserve",
    period: "Circa 2019", dimensions: "41 mm case · 11 mm thickness", condition: "Excellent — unworn, factory seals removed for photography",
    provenance: "Single owner, purchased Bengaluru 2019; accompanied by original warranty card, presentation box and servicing invoice dated 2023.",
    description: "A striking octagonal-bezel chronograph in brushed steel with integrated gold-tone bracelet links and a deep midnight blue guilloché dial. Three recessed counters, screw-set bezel and luminescent baton markers make this one of the most recognisable silhouettes in modern horology. Offered complete with its full set of accessories.",
    tags: ["Chronograph", "Steel", "Full Set"],
  },
  {
    id: "jewellery-kundan-necklace", title: "Bridal Kundan & Uncut Diamond Necklace Set, Jaipur, c. 1985", subtitle: "22k gold · Ruby, emerald and pearl drops · Necklace and pair of jhumkas",
    categoryId: "cat-jewellery", sellerId: "seller-003", startingPrice: 1400000, reservePrice: 1600000, minIncrement: 50000, currentBid: 2140000, bids: 0,
    status: "live", offset: 5 * H + 10 * M, duration: 6 * D, featured: true, auctionType: "Reserve",
    period: "Circa 1985", dimensions: "Necklace 42 cm long · 168 g gross weight", condition: "Very good — minor enamel loss to one reverse bead channel, fully wearable",
    provenance: "Commissioned from a MI Road karigar for a Jaipur wedding in 1985; by descent within the same family.",
    description: "An opulent bridal set built on a traditional gold-lined kundan setting, with graduating polki diamonds framed by cabochon rubies, emeralds and seed pearls. The necklace is paired with a matching pair of jhumkas and comes with an independent gemmological valuation certificate.",
    tags: ["Kundan", "Polki", "Bridal"],
    extraSpecs: [["Gold purity", "22k (hallmarked)"], ["Gross weight", "168 g"], ["Stones", "Polki diamonds, rubies, emeralds"], ["Certification", "Independent valuation report"],
    ],
  },
  {
    id: "art-mewar-miniature", title: "Royal Procession — Mewar School Miniature, c. 1780", subtitle: "Opaque pigment and gold on handmade paper · Folio with floral border",
    categoryId: "cat-art", sellerId: "seller-004", startingPrice: 900000, reservePrice: 1000000, minIncrement: 25000, currentBid: 1360000, bids: 0,
    status: "live", offset: 1 * D + 6 * H, duration: 8 * D, featured: true, auctionType: "Reserve",
    period: "Circa 1780", dimensions: "Folio 41 × 30 cm · Painting 31 × 21 cm", condition: "Good — gentle tonal ageing, colours well preserved, mounted on archival board",
    provenance: "Private collection, Udaipur; acquired by the consignor at a Delhi estate sale in 2004. Published in a 2011 survey of Rajput painting.",
    description: "A finely composed procession scene from the Mewar court school, showing a ruler enthroned on an elephant amid attendants, horsemen and drummers beneath a lapis-blue sky. The pigment is laid with characteristic precision, with gold highlights to the howdah and regalia and a classic floral border.",
    tags: ["Mewar", "Miniature", "Rajput"],
    extraSpecs: [["School", "Mewar (Udaipur)"], ["Medium", "Opaque pigment on paper"], ["Framing", "Museum glass, archival mount"]],
  },
  {
    id: "watch-chronograph-vintage", title: "Vintage 'Panda' Dial Chronograph, Cal. 72, 1960s", subtitle: "Stainless steel · Three black counters · Tachymeter bezel",
    categoryId: "cat-watches", sellerId: "seller-002", startingPrice: 240000, reservePrice: 250000, minIncrement: 10000, currentBid: 390000, bids: 0,
    status: "live", offset: 3 * H + 15 * M, duration: 5 * D,
    period: "1960s", dimensions: "38 mm case · 20 mm lug width", condition: "Good vintage — dial with light patina, handservice completed Dec 2024",
    provenance: "European collection; purchased by the consignor at a Geneva auction in 2016. Movement serviced by an independent watchmaker.",
    description: "A classic mid-century chronograph with a silvered dial, three contrasting black registers and an outer tachymeter scale. The steel case retains strong lugs and crisp caseback engraving, and the watch is offered on its original-style stitched leather strap.",
    tags: ["Chronograph", "Vintage", "Panda Dial"],
    extraSpecs: [["Movement", "Manual-wind calibre 72"], ["Case", "Stainless steel"], ["Strap", "Brown leather (non-original)"]],
  },
  {
    id: "jewellery-ruby-necklace", title: "Burmese Ruby & Diamond Necklace, 18.42 ct Total", subtitle: "Unheated rubies · Brilliant-cut diamond surround · 18k white gold",
    categoryId: "cat-jewellery", sellerId: "seller-003", startingPrice: 2200000, reservePrice: 2500000, minIncrement: 100000, currentBid: 3100000, bids: 0,
    status: "live", offset: 1 * D + 2 * H, duration: 7 * D, auctionType: "Reserve",
    period: "Contemporary (2018)", dimensions: "42 cm long · 64 g gross weight", condition: "Excellent — recently cleaned and re-tipped",
    provenance: "Consigned from a private Mumbai collection; accompanied by a GRS report stating Burmese origin, no heat treatment.",
    description: "A statement necklace alternating oval and cushion-cut rubies of vivid pigeon-blood hue with scrolling diamond-set links. Each ruby is four-claw set in white gold, and the stones carry an unheated origin report — a rarity at this total weight.",
    tags: ["Ruby", "Diamond", "Certified"],
    extraSpecs: [["Ruby weight", "18.42 ct total"], ["Diamond weight", "11.05 ct total"], ["Report", "GRS — Burmese, unheated"]],
  },
  {
    id: "vehicle-classic-coupe", title: "1962 Grand Tourer Coupé — Concours Restoration", subtitle: "Matching numbers · 3.8L inline-six · 4-speed with overdrive",
    categoryId: "cat-vehicles", sellerId: "seller-006", startingPrice: 7800000, reservePrice: 8500000, minIncrement: 200000, currentBid: 10600000, bids: 0,
    status: "live", offset: 2 * D + 4 * H, duration: 10 * D, featured: true, auctionType: "Reserve",
    period: "1962", dimensions: "4,450 mm length · 1,540 kg", condition: "Concours — bare-metal restoration completed 2022",
    provenance: "Matching numbers example imported from the UK in 2014; restoration documented in a 96-page photographic file. FIVA identity card on file.",
    description: "A beautifully restored grand tourer finished in deep signal red over tan leather. The three-year nut-and-bolt restoration covered body, engine, gearbox, suspension and trim, and the car has covered fewer than 800 km since completion. An ideal entry into heritage touring events.",
    tags: ["Classic Car", "Restored", "Matching Numbers"],
    extraSpecs: [["Engine", "3.8L inline-six"], ["Transmission", "4-speed manual + overdrive"], ["Mileage", "68,400 km (indicated)"], ["Registration", "MH-12 (vintage)"], ["Restoration", "Completed 2022"]],
  },
  {
    id: "jewellery-emerald-ring", title: "Emerald-Cut Colombian Emerald Ring, 4.86 ct", subtitle: "Diamond halo · Platinum setting · Minor oil",
    categoryId: "cat-jewellery", sellerId: "seller-003", startingPrice: 1800000, reservePrice: 1800000, minIncrement: 50000, currentBid: 2450000, bids: 0,
    status: "live", offset: 8 * H + 30 * M, duration: 6 * D, featured: true, auctionType: "Reserve",
    period: "Contemporary (2021)", dimensions: "Size 13 (resizable) · Stone 12.1 × 9.2 mm", condition: "Excellent — as new",
    provenance: "Accompanied by SSEF report (Colombian, minor oil) and purchase invoice dated 2021.",
    description: "A saturated emerald-cut Colombian emerald set within a double halo of brilliant-cut diamonds on a platinum band. The stone shows the rich green body colour and fine jardin prized by collectors, with excellent lustre across the table.",
    tags: ["Emerald", "Certified", "Platinum"],
    extraSpecs: [["Emerald", "4.86 ct, Colombian, minor oil"], ["Diamonds", "1.92 ct total"], ["Metal", "Platinum 950"], ["Report", "SSEF"]],
  },
  {
    id: "jewellery-pearl-set", title: "South Sea Pearl & Diamond Suite", subtitle: "Necklace, bracelet and earrings · 18k white gold clasps",
    categoryId: "cat-jewellery", sellerId: "seller-003", startingPrice: 420000, reservePrice: 450000, minIncrement: 10000, currentBid: 580000, bids: 0,
    status: "live", offset: 4 * H + 20 * M, duration: 5 * D,
    period: "Circa 2010", dimensions: "Necklace 48 cm · Pearls 10.5–12.8 mm", condition: "Excellent — pearls with high lustre, minimal blemishing",
    provenance: "Private collection, Chennai; pearls re-strung and clasps polished in 2023.",
    description: "A graduated suite of golden-white South Sea pearls paired with diamond-set clasps. The matching bracelet and drop earrings make this a complete occasion set, supplied in its original fitted case.",
    tags: ["Pearls", "Suite", "South Sea"],
    extraSpecs: [["Pearls", "South Sea, 87 stones"], ["Clasp", "18k white gold with diamonds"], ["Case", "Original fitted presentation box"]],
  },
  {
    id: "electronics-gramophone", title: "Antique Brass Horn Gramophone, c. 1926", subtitle: "Working condition · 78 rpm · Original soundbox",
    categoryId: "cat-electronics", sellerId: "seller-007", startingPrice: 90000, reservePrice: 110000, minIncrement: 5000, currentBid: 142000, bids: 0,
    status: "live", offset: 6 * H, duration: 5 * D,
    period: "Circa 1926", dimensions: "Horn 56 cm diameter · Cabinet 42 × 42 × 24 cm", condition: "Good — horn re-lacquered, original motor and soundbox retained",
    provenance: "Family heirloom from a Kolkata household; mechanism overhauled by a specialist in 2021.",
    description: "A handsome table-top gramophone with a fluted brass horn and solid teak cabinet. The spring motor runs smoothly and the machine plays 78 rpm records with clarity; a small selection of period records is included.",
    tags: ["Gramophone", "Vintage Audio", "Working"],
    extraSpecs: [["Motor", "Hand-crank spring"], ["Horn", "Brass, fluted"], ["Included", "5 original 78 rpm records"]],
  },
  {
    id: "vehicle-heritage-sedan", title: "1948 Touring Saloon — Single Owner, Mumbai Registered", subtitle: "4.2L six-cylinder · Original interior · Sympathetic restoration",
    categoryId: "cat-vehicles", sellerId: "seller-006", startingPrice: 4200000, reservePrice: 4500000, minIncrement: 100000, currentBid: 4950000, bids: 0,
    status: "live", offset: 3 * D + 2 * H, duration: 12 * D,
    period: "1948", dimensions: "4,730 mm length · 1,820 kg", condition: "Excellent — older restoration, patinated original leather",
    provenance: "Delivered new in Bombay; retained by one family until 2019. Full history file with original registration book.",
    description: "An exceptionally original post-war touring saloon in dark navy with tan hide. The car has been maintained rather than over-restored: original woodwork, tools and registration documents are all present, and it drives with quiet composure.",
    tags: ["Classic Car", "Saloon", "Single Owner"],
    extraSpecs: [["Engine", "4.2L inline-six"], ["Transmission", "4-speed manual"], ["Registration", "MH-01 (vintage)"], ["Original documents", "Yes"]],
  },
  {
    id: "watch-gold-dress", title: "18k Yellow Gold Dress Watch, 1958", subtitle: "Champagne dial · Bauhaus-influenced applied markers · Leather strap",
    categoryId: "cat-watches", sellerId: "seller-002", startingPrice: 360000, reservePrice: 380000, minIncrement: 10000, currentBid: 470000, bids: 0,
    status: "live", offset: 1 * D + 9 * H, duration: 6 * D,
    period: "1958", dimensions: "35 mm case · 18 mm lug width", condition: "Very good — dial unrestored, light case wear consistent with age",
    provenance: "European private collection; acquired by the consignor in 2015. Accompanied by an Extract from the Archives.",
    description: "A restrained mid-century dress watch in 18k yellow gold with a champagne dial, applied gold baton markers and a slim stepped bezel. Understated and very wearable, offered on a period-correct dark brown leather strap.",
    tags: ["Dress Watch", "Solid Gold", "Vintage"],
    extraSpecs: [["Case", "18k yellow gold"], ["Movement", "Manual-wind"], ["Extract", "From the Archives"]],
  },
  {
    id: "estate-apartment", title: "Sea-Facing Sky Residence, Worli — 4 BHK, 3,240 sq ft", subtitle: "42nd floor · Arabian Sea panorama · Two car parks",
    categoryId: "cat-real-estate", sellerId: "seller-008", startingPrice: 48000000, reservePrice: 50000000, minIncrement: 500000, currentBid: 53500000, bids: 0,
    status: "live", offset: 4 * D, duration: 14 * D, auctionType: "Reserve",
    period: "Completed 2021", dimensions: "Carpet area 3,240 sq ft · 42nd floor", condition: "New — never occupied",
    provenance: "Sold directly by the developer-appointed consignor. RERA registration, OC and title search report available to registered bidders.",
    description: "An unoccupied four-bedroom residence on the 42nd floor with uninterrupted west-facing views over the Arabian Sea. Floor-to-ceiling glazing, private lift lobby, staff quarters and two covered parking bays. Documents available in the data room.",
    tags: ["Luxury", "Sea View", "RERA"],
    location: "Worli, Mumbai",
    extraSpecs: [["Configuration", "4 BHK + study"], ["Floor", "42 of 48"], ["Parking", "2 covered bays"], ["Outgoings", "₹18,400 / month"], ["Tenure", "Freehold"]],
  },
  {
    id: "furniture-rug", title: "Hand-Knotted Indo-Persian Carpet, 12 × 9 ft", subtitle: "Wool pile on cotton warp · Kashan-style medallion",
    categoryId: "cat-furniture", sellerId: "seller-009", startingPrice: 180000, reservePrice: 200000, minIncrement: 5000, currentBid: 235000, bids: 0,
    status: "live", offset: 9 * H, duration: 6 * D,
    period: "Circa 1950", dimensions: "366 × 274 cm", condition: "Very good — even pile, professionally cleaned",
    provenance: "Private collection, Amritsar; held in the same family since the 1960s.",
    description: "A finely knotted carpet with an ivory field, central lobed medallion and generous madder-red borders. The palette is muted and will sit well in both contemporary and traditional interiors. Ends have been secured and the carpet is freshly cleaned.",
    tags: ["Carpet", "Hand-Knotted", "Indo-Persian"],
    extraSpecs: [["Knots", "Approx. 220 kpsi"], ["Pile", "Wool"], ["Foundation", "Cotton"], ["Condition report", "Available"]],
  },
  {
    id: "art-landscape-monsoon", title: "Monsoon Landscape, Oil on Board, 1948", subtitle: "Bengal School · Signed and dated lower right",
    categoryId: "cat-art", sellerId: "seller-004", startingPrice: 320000, reservePrice: 350000, minIncrement: 10000, currentBid: 405000, bids: 0,
    status: "live", offset: 1 * D + 14 * H, duration: 7 * D,
    period: "1948", dimensions: "61 × 46 cm (board) · 78 × 63 cm framed", condition: "Good — minor surface bloom, original frame",
    provenance: "Estate of the artist; acquired by the present consignor in 1998. Included in the artist's 2005 retrospective.",
    description: "An atmospheric wash-and-oil study of rain clouds over a riverbank, painted in the soft tonal manner of the Bengal School. The original teak frame and old exhibition label are retained on the reverse.",
    tags: ["Bengal School", "Oil", "Signed"],
    extraSpecs: [["Medium", "Oil on board"], ["Signature", "Signed, dated lower right"], ["Frame", "Original teak"]],
  },
  {
    id: "art-easel-still", title: "Studio Interior with Easel, Oil on Canvas, 1955", subtitle: "Bombay Progressive Group circle · Signed",
    categoryId: "cat-art", sellerId: "seller-004", startingPrice: 160000, reservePrice: 175000, minIncrement: 5000, currentBid: 205000, bids: 0,
    status: "live", offset: 11 * H, duration: 6 * D,
    period: "1955", dimensions: "76 × 61 cm", condition: "Very good — lined, minor frame rub",
    provenance: "Acquired from a Bombay gallery in 1989; private collection since.",
    description: "A warm, loosely brushed studio interior with an easel caught in afternoon light. The work shows the influence of the Bombay Progressives in its confident palette-knife handling and modest, everyday subject.",
    tags: ["Modern Indian", "Oil", "Signed"],
    extraSpecs: [["Medium", "Oil on canvas"], ["Signature", "Signed upper left"], ["Condition", "Lined, stable"]],
  },
  {
    id: "furniture-armchair", title: "Upholstered Club Armchair, c. 1950", subtitle: "Teak frame · Deep-buttoned oxblood leather",
    categoryId: "cat-furniture", sellerId: "seller-009", startingPrice: 95000, reservePrice: 110000, minIncrement: 5000, currentBid: 128000, bids: 0,
    status: "live", offset: 7 * H, duration: 5 * D,
    period: "Circa 1950", dimensions: "H 84 × W 92 × D 88 cm", condition: "Restored — new leather upholstery, original frame",
    provenance: "Removed from a colonial-era club in northern India during its 1990s refurbishment.",
    description: "A generous club armchair in solid teak with deep-buttoned oxblood leather and brass-studded arms. The frame is original and has been re-polished; upholstery and webbing are new.",
    tags: ["Armchair", "Leather", "Mid-Century"],
    extraSpecs: [["Frame", "Solid teak"], ["Upholstery", "Oxblood leather (new)"], ["Restoration", "Frame polished, 2024"]],
  },
];

const UPCOMING_LOTS: LotSeed[] = [
  {
    id: "watch-diver-steel", title: "Steel Dive Watch with Ceramic Bezel, Full Set", subtitle: "Swiss, circa 2021 · 300 m water resistance · Steel bracelet",
    categoryId: "cat-watches", sellerId: "seller-002", startingPrice: 620000, reservePrice: 650000, minIncrement: 10000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 1 * D + 4 * H, duration: 5 * D,
    period: "Circa 2021", dimensions: "41 mm case", condition: "Excellent — full set, light desk-diving marks",
    provenance: "Single owner, Mumbai; complete with box, papers and spare links.",
    description: "A do-everything dive watch with glossy black ceramic bezel and luminous dial. Offered complete with its full set and recently pressure-tested.",
    tags: ["Diver", "Steel", "Full Set"],
  },
  {
    id: "art-portrait-study", title: "Portrait Study in Gouache, Bengal School, c. 1935", subtitle: "Signed · Tempera and gouache on paper",
    categoryId: "cat-art", sellerId: "seller-004", startingPrice: 280000, reservePrice: 300000, minIncrement: 10000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 1 * D + 10 * H, duration: 6 * D,
    period: "Circa 1935", dimensions: "37 × 28 cm", condition: "Good — light foxing at margins",
    provenance: "Private collection, Santiniketan; by descent.",
    description: "A sensitive portrait study in washes of gouache, characteristic of the Santiniketan revival. The sitter is shown in profile with the softened contour and muted palette typical of the period.",
    tags: ["Gouache", "Bengal School", "Work on Paper"],
    extraSpecs: [["Medium", "Tempera and gouache on paper"]],
  },
  {
    id: "vehicle-heritage-suv", title: "1966 Overland Utility — Restored 4WD", subtitle: "Diesel · Overhauled gearbox · New canvas hood",
    categoryId: "cat-vehicles", sellerId: "seller-006", startingPrice: 1800000, reservePrice: 2000000, minIncrement: 50000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 2 * D + 2 * H, duration: 8 * D,
    period: "1966", dimensions: "3,340 mm wheelbase", condition: "Restored — rebuilt engine and brakes",
    provenance: "Ex-army example demobbed in 1988; restored by the consignor over 2019–2021.",
    description: "A characterful 4WD utility finished in bronze green with fresh canvas hood and rebuilt mechanicals. Ready for touring or display.",
    tags: ["4x4", "Restored", "Utility"],
    extraSpecs: [["Engine", "2.2L diesel"], ["Drive", "4WD, low range"]],
  },
  {
    id: "antiques-teapot", title: "Sterling Silver Tea Service, London, 1896", subtitle: "Three-piece service · Foliate engraving · Maker's marks clear",
    categoryId: "cat-antiques", sellerId: "seller-005", startingPrice: 340000, reservePrice: 360000, minIncrement: 10000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 2 * D + 8 * H, duration: 7 * D,
    period: "1896", dimensions: "Teapot 26 cm high · 1,480 g total", condition: "Very good — crisp hallmarks, hinged lids tight",
    provenance: "English private collection; acquired by the consignor at a London sale in 2010.",
    description: "A three-piece sterling silver tea service comprising teapot, sugar bowl and cream jug, decorated with fine foliate engraving and raised on scroll feet. Full London hallmarks for 1896.",
    tags: ["Sterling Silver", "Victorian", "Tea Service"],
    extraSpecs: [["Hallmark", "London, 1896"], ["Weight", "1,480 g total"], ["Pieces", "3"]],
  },
  {
    id: "watch-pocket", title: "Cartouche Pocket Watch, 18k Gold, c. 1905", subtitle: "Enamel dial · Keyless winding · With gold chain",
    categoryId: "cat-watches", sellerId: "seller-002", startingPrice: 450000, reservePrice: 475000, minIncrement: 10000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 2 * D + 14 * H, duration: 6 * D,
    period: "Circa 1905", dimensions: "48 mm case · 78 g", condition: "Very good — enamel dial intact, movement recently serviced",
    provenance: "European estate; accompanied by a later 18k chain (34 g).",
    description: "A fine 18k gold pocket watch with cartouche-shaped case, white enamel dial with Roman numerals and blued-steel hands. Offered with a period gold chain.",
    tags: ["Pocket Watch", "18k Gold", "Enamel"],
    extraSpecs: [["Case", "18k yellow gold"], ["Dial", "Enamel, Roman numerals"], ["Chain", "18k gold (included)"]],
  },
  {
    id: "estate-villa", title: "Goan Gabled Villa with Orchard, Siolim — 4,800 sq ft", subtitle: "Restored Indo-Portuguese home · 1.2 acres · Private well",
    categoryId: "cat-real-estate", sellerId: "seller-012", startingPrice: 32000000, reservePrice: 34000000, minIncrement: 500000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 3 * D, duration: 14 * D, featured: true, auctionType: "Reserve",
    period: "Built c. 1912, restored 2019", dimensions: "Built-up 4,800 sq ft on 1.2 acres", condition: "Restored — new roof, electricals and plumbing",
    provenance: "Held by the same Goan family for four generations. Clear title and survey documents available.",
    description: "A landmark Indo-Portuguese villa with laterite walls, oyster-shell windows and a colonnaded verandah, set within a mature mango and cashew orchard moments from the Siolim church square.",
    tags: ["Villa", "Heritage", "Goa"],
    location: "Siolim, Goa",
    extraSpecs: [["Bedrooms", "5"], ["Land", "1.2 acres"], ["Heritage status", "Listed (Grade III)"], ["Tenure", "Freehold"]],
  },
  {
    id: "antiques-sword", title: "Ceremonial Talwar with Silver Koftgari Hilt, c. 1850", subtitle: "Wootz blade · Rajasthan or Deccan",
    categoryId: "cat-antiques", sellerId: "seller-005", startingPrice: 550000, reservePrice: 600000, minIncrement: 10000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 3 * D + 6 * H, duration: 7 * D,
    period: "Circa 1850", dimensions: "Blade 78 cm · Overall 96 cm", condition: "Good — age patina to blade, no repairs",
    provenance: "Deccan noble family; acquired by the consignor in 1997. Non-antique export category: N/A (domestic sale).",
    description: "A fine talwar with gently curved wootz steel blade and a silver-overlaid (koftgari) hilt with lotus and vine motifs. The blade shows a subtle watering pattern under light.",
    tags: ["Arms", "Talwar", "Koftgari"],
    extraSpecs: [["Blade", "Wootz steel"], ["Hilt", "Silver koftgari"], ["Scabbard", "Leather-covered (later)"]],
  },
  {
    id: "electronics-camera", title: "Rangefinder Camera with 50mm f/2 Lens, 1957", subtitle: "Chrome body · Recently CLA'd · Leather ever-ready case",
    categoryId: "cat-electronics", sellerId: "seller-007", startingPrice: 190000, reservePrice: 200000, minIncrement: 5000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 4 * D, duration: 6 * D,
    period: "1957", dimensions: "Body 138 × 77 × 38 mm", condition: "Excellent — rangefinder bright, shutter accurate, light wear",
    provenance: "Published photojournalist's kit; acquired by the consignor's family in the 1970s.",
    description: "A celebrated mid-century rangefinder camera in chrome with matching 50mm f/2 lens. The finder is clear and the shutter was cleaned, lubricated and adjusted in 2024. Includes maker's case and lens cap.",
    tags: ["Camera", "Rangefinder", "Film"],
    extraSpecs: [["Lens", "50mm f/2"], ["Shutter", "1–1/1000 s"], ["Service", "CLA completed 2024"]],
  },
  {
    id: "vehicle-yacht", title: "1968 Motor Yacht — Twin Diesel, 42 ft", subtitle: "Teak deck · Twin 210 hp diesels · Recent refit",
    categoryId: "cat-vehicles", sellerId: "seller-006", startingPrice: 9500000, reservePrice: 10000000, minIncrement: 200000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 5 * D, duration: 14 * D,
    period: "1968", dimensions: "LOA 12.8 m · Beam 4.1 m · Draft 1.3 m", condition: "Refitted 2023 — new electronics, varnish and upholstery",
    provenance: "Mediterranean cruising history; brought to India in 2015. Registered with the Directorate of Shipping.",
    description: "A classic wooden motor yacht with generously proportioned saloon, teak-laid aft deck and accommodation for six. Twin naturally aspirated diesels were fully serviced in 2023.",
    tags: ["Yacht", "Motor Yacht", "Teak"],
    location: "Mormugao, Goa",
    extraSpecs: [["Engines", "2 × 210 hp diesel"], ["Fuel", "2,400 L"], ["Berths", "6 + 2 crew"], ["Refit", "2023"]],
  },
  {
    id: "estate-plot", title: "Surveyed Land Parcel, 2.4 Acres, Alibaug", subtitle: "NA-convertible · 400 m from beach access road · Clear title",
    categoryId: "cat-real-estate", sellerId: "seller-008", startingPrice: 11500000, reservePrice: 12000000, minIncrement: 100000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 5 * D + 6 * H, duration: 12 * D,
    period: "Surveyed 2022", dimensions: "9,712 sq m · 2.4 acres", condition: "Clear — fenced, north-facing frontage",
    provenance: "Consolidated from two ancestral holdings with clear 7/12 extracts and mutation entries.",
    description: "A gently contoured parcel within the Alibaug coastal plan, suitable for a weekend residence or boutique retreat. Services reach the frontage road and a survey plan is available in the data room.",
    tags: ["Land", "Investment", "Alibaug"],
    location: "Alibaug, Maharashtra",
    extraSpecs: [["Area", "9,712 sq m"], ["Frontage", "46 m on 9 m road"], ["Zoning", "Residential / NA-convertible"], ["Title", "Clear, 7/12 available"]],
  },
  {
    id: "collectibles-map", title: "Survey of India Revenue Map, 1893", subtitle: "Hand-coloured lithograph · Districts of the Bombay Presidency",
    categoryId: "cat-collectibles", sellerId: "seller-007", startingPrice: 85000, reservePrice: 95000, minIncrement: 5000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 2 * D + 20 * H, duration: 5 * D,
    period: "1893", dimensions: "Sheet 84 × 62 cm", condition: "Good — folds as issued, minor edge wear",
    provenance: "Archival collection, Kolkata; deaccessioned in 2019.",
    description: "A detailed lithographed revenue map of the Bombay Presidency with hand-coloured boundaries, inset town plans and a contemporary table of districts. A fine cartographic record for the collector of colonial-era India.",
    tags: ["Map", "Cartography", "Colonial India"],
    extraSpecs: [["Publisher", "Survey of India"], ["Medium", "Lithograph, hand-coloured"]],
  },
  {
    id: "collectibles-telescope", title: "Brass Refracting Telescope, 3-inch, c. 1885", subtitle: "Mahogany case · Tripod included · Optical tube 1.1 m",
    categoryId: "cat-collectibles", sellerId: "seller-005", startingPrice: 260000, reservePrice: 280000, minIncrement: 10000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 3 * D + 12 * H, duration: 6 * D,
    period: "Circa 1885", dimensions: "Tube 1,100 mm · Tripod 1,450 mm", condition: "Very good — optics clear, lacquer refreshed",
    provenance: "Estate of an Indian civil engineer; used at a survey station in the Central Provinces.",
    description: "A three-draw brass refracting telescope with original objective cap, eyepieces and a fitted mahogany case. The optics give a clean, bright image and the tripod is stable and complete.",
    tags: ["Telescope", "Brass", "Scientific"],
    extraSpecs: [["Aperture", "76 mm"], ["Focal length", "1,100 mm"], ["Accessories", "3 eyepieces, case, tripod"]],
  },
  {
    id: "electronics-radio", title: "Valve Radio Receiver, 1946 — Working", subtitle: "Bakelite cabinet · Shortwave and medium wave",
    categoryId: "cat-electronics", sellerId: "seller-007", startingPrice: 42000, reservePrice: 48000, minIncrement: 2500, currentBid: 0, bids: 0,
    status: "upcoming", offset: 1 * D + 16 * H, duration: 5 * D,
    period: "1946", dimensions: "41 × 26 × 22 cm", condition: "Good — electronically restored and working",
    provenance: "Single family, Kolkata; restored by a valve-radio specialist in 2022.",
    description: "A handsome post-war table radio with a polished bakelite cabinet and warm dial illumination. Recapped and tested; a small external antenna is included.",
    tags: ["Radio", "Valve", "Working"],
    extraSpecs: [["Valves", "5"], ["Bands", "MW / SW"], ["Restoration", "2022"]],
  },
  {
    id: "jewellery-gem", title: "Unmounted Aquamarine Solitaire, 9.20 ct", subtitle: "Santa Maria colour · Cushion cut · AGL certificate",
    categoryId: "cat-jewellery", sellerId: "seller-003", startingPrice: 740000, reservePrice: 800000, minIncrement: 25000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 2 * D + 5 * H, duration: 6 * D,
    period: "Contemporary", dimensions: "13.8 × 12.1 × 8.2 mm", condition: "Excellent — eye clean",
    provenance: "Direct consignment from a Mumbai estate; AGL report confirming Santa Maria colour grade.",
    description: "A richly saturated cushion-cut aquamarine offered loose for a bespoke setting. The stone shows exceptional transparency and the deep blue hue collectors call Santa Maria.",
    tags: ["Gemstone", "Aquamarine", "Unmounted"],
    extraSpecs: [["Carat weight", "9.20 ct"], ["Cut", "Cushion"], ["Report", "AGL"]],
  },
  {
    id: "collectibles-stamp", title: "1854 India Postage Issue, 4 Annas — Cut Square", subtitle: "Lithographed · Blue and red · Muted cancel",
    categoryId: "cat-collectibles", sellerId: "seller-007", startingPrice: 150000, reservePrice: 175000, minIncrement: 5000, currentBid: 0, bids: 0,
    status: "upcoming", offset: 4 * D + 8 * H, duration: 5 * D,
    period: "1854", dimensions: "Cut square, margins to two sides", condition: "Fine for period — light cancellation, no thins",
    provenance: "Ex-collection of a Bombay philatelist; expertised on reverse.",
    description: "An example of the first all-India postage issue, lithographed in Calcutta and printed in blue and red. Offered as a cut square with a light numeral cancellation and a clear expertisation mark.",
    tags: ["Philately", "India", "Classic"],
    extraSpecs: [["Denomination", "4 Annas"], ["Printing", "Lithograph"], ["Expertise", "Signed on reverse"]],
  },
];

const SOLD_LOTS: LotSeed[] = [
  {
    id: "collectibles-pocketwatch", title: "18k Gold Lever-Escapement Pocket Watch, 1912", subtitle: "Signed movement · Signed enamel dial · Original presentation box",
    categoryId: "cat-collectibles", sellerId: "seller-002", startingPrice: 280000, reservePrice: 300000, minIncrement: 10000, currentBid: 385000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-001", winningBid: 385000, offset: -2 * D, duration: 7 * D,
    period: "1912", dimensions: "50 mm case · 92 g", condition: "Excellent — movement serviced 2024, dial flawless",
    provenance: "Indian princely estate; by descent. Accompanied by the original fitted case and 1912 guarantee slip.",
    description: "A superb 18k gold hunter-case pocket watch with signed lever escapement, flawless enamel dial and exquisite engine-turned covers. The movement has been fully serviced and keeps excellent time.",
    tags: ["Pocket Watch", "18k Gold", "Lever"],
    extraSpecs: [["Case", "18k yellow gold"], ["Movement", "Signed lever escapement"], ["Extras", "Original box, guarantee slip"]],
  },
  {
    id: "furniture-piano", title: "Concert Grand Piano, 1928 — Fully Restored", subtitle: "7 ft 4 in · New strings, pinblock and hammer set",
    categoryId: "cat-furniture", sellerId: "seller-009", startingPrice: 1250000, reservePrice: 1300000, minIncrement: 25000, currentBid: 1480000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-003", winningBid: 1480000, offset: -6 * D, duration: 9 * D,
    period: "1928", dimensions: "Length 2,240 mm · Width 1,500 mm", condition: "Restored — new pinblock, strings, hammers, regulated",
    provenance: "Previously in a Mumbai music college; restored by a certified technician 2021–2023.",
    description: "A full-size concert grand with a rich, round tone and a responsive action. Restoration included a new pinblock, strings, hammers and dampers, with the case re-polished in satin ebony.",
    tags: ["Piano", "Grand", "Restored"],
    extraSpecs: [["Action", "Regulated 2023"], ["Finish", "Satin ebony"], ["Included", "Adjustable bench"]],
  },
  {
    id: "vehicle-roadster", title: "1959 Roadster — Matching Numbers, UK Import", subtitle: "1.6L four-cylinder · Overdrive · Heritage certificate",
    categoryId: "cat-vehicles", sellerId: "seller-006", startingPrice: 5200000, reservePrice: 5500000, minIncrement: 150000, currentBid: 6250000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-007", winningBid: 6250000, offset: -9 * D, duration: 10 * D,
    period: "1959", dimensions: "3,990 mm length · 940 kg", condition: "Excellent — older body-off restoration",
    provenance: "Matching numbers example with heritage certificate and import papers.",
    description: "A charming two-seat roadster in old English white with red leather and a recent overdrive conversion for relaxed touring. Strong oil pressure and smooth gearbox.",
    tags: ["Roadster", "Matching Numbers", "Touring"],
    extraSpecs: [["Engine", "1.6L four-cylinder"], ["Transmission", "4-speed + overdrive"], ["Certificate", "Heritage Trust"]],
  },
  {
    id: "antiques-bust", title: "Carved Marble Portrait Bust, Italian School, 19th c.", subtitle: "White Carrara marble · Signed on truncation",
    categoryId: "cat-antiques", sellerId: "seller-005", startingPrice: 520000, reservePrice: 550000, minIncrement: 20000, currentBid: 640000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-001", winningBid: 640000, offset: -8 * D, duration: 8 * D,
    period: "19th century", dimensions: "H 58 cm · Socle 14 cm", condition: "Very good — small chip to rear socle edge",
    provenance: "Anglo-Indian family collection, Ooty; acquired by the consignor in 1994.",
    description: "A sensitively carved portrait bust of a gentleman in classical drapery, mounted on a turned marble socle. The Carrara marble shows a warm patina from long interior display.",
    tags: ["Marble", "Sculpture", "19th Century"],
    extraSpecs: [["Material", "Carrara marble"], ["Height", "58 cm including socle"]],
  },
  {
    id: "jewellery-ring-solitaire", title: "Solitaire Diamond Ring, 2.02 ct, GIA Certified", subtitle: "Round brilliant · D colour, VS1 · Platinum",
    categoryId: "cat-jewellery", sellerId: "seller-003", startingPrice: 840000, reservePrice: 880000, minIncrement: 25000, currentBid: 960000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-001", winningBid: 960000, offset: -12 * D, duration: 7 * D,
    period: "Contemporary", dimensions: "Size 12 · Stone 8.1 mm", condition: "Excellent — polished and re-tipped 2024",
    provenance: "Accompanied by GIA report and original purchase invoice.",
    description: "A classic six-claw solitaire on a knife-edge platinum band. The stone is bright and lively, with GIA certification confirming D colour and VS1 clarity.",
    tags: ["Diamond", "Solitaire", "GIA"],
    extraSpecs: [["Carat", "2.02 ct"], ["Colour / Clarity", "D / VS1"], ["Report", "GIA"]],
  },
  {
    id: "electronics-projector", title: "16mm Film Projector with Original Reels, 1954", subtitle: "Cast-metal body · Optical sound · Working",
    categoryId: "cat-electronics", sellerId: "seller-007", startingPrice: 85000, reservePrice: 90000, minIncrement: 5000, currentBid: 112000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-006", winningBid: 112000, offset: -1 * D, duration: 5 * D,
    period: "1954", dimensions: "36 × 28 × 22 cm", condition: "Good — serviced, runs smoothly",
    provenance: "Ex-film society, Kolkata; includes two reels of period documentary footage.",
    description: "A robust 16mm sound projector in working order with a spare lamp, splice kit and two original reels. A lovely piece of cinema history for the collector or screening enthusiast.",
    tags: ["Cinema", "16mm", "Working"],
    extraSpecs: [["Format", "16mm, optical sound"], ["Included", "2 reels, spare lamp"]],
  },
  {
    id: "collectibles-globe", title: "Terrestrial Library Globe, London, 1824", subtitle: "12-inch globe · 8 hand-coloured continents · Brass meridian",
    categoryId: "cat-collectibles", sellerId: "seller-007", startingPrice: 380000, reservePrice: 400000, minIncrement: 20000, currentBid: 520000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-002", winningBid: 520000, offset: -4 * D, duration: 7 * D,
    period: "1824", dimensions: "H 58 cm · Globe 30.5 cm", condition: "Very good — light restoration to base, original gores",
    provenance: "Library of a Kolkata college; deaccessioned with formal paperwork in 2012.",
    description: "A handsome library globe with hand-coloured gores showing the known world of the 1820s, mounted on a turned mahogany stand with a full brass meridian ring.",
    tags: ["Globe", "Cartography", "Georgian"],
    extraSpecs: [["Diameter", "305 mm"], ["Publisher", "London"], ["Stand", "Mahogany, turned"]],
  },
  {
    id: "antiques-urn", title: "Engraved Brass Vessel, Bidri Work, c. 1880", subtitle: "Zinc-copper alloy with silver inlay · Deccan",
    categoryId: "cat-antiques", sellerId: "seller-005", startingPrice: 220000, reservePrice: 240000, minIncrement: 10000, currentBid: 285000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-011", winningBid: 285000, offset: -5 * D, duration: 6 * D,
    period: "Circa 1880", dimensions: "H 34 cm · Diameter 24 cm", condition: "Very good — original black patina, one small dent to base",
    provenance: "Hyderabad collection; acquired by the consignor in 2001.",
    description: "A bidri-covered vessel richly inlaid with silver flowering vines and a band of calligraphy. The characteristic blackened alloy sets off the silver inlay to striking effect.",
    tags: ["Bidri", "Brass", "Deccan"],
    extraSpecs: [["Technique", "Bidri with silver inlay"], ["Height", "34 cm"]],
  },
  {
    id: "furniture-desk", title: "Roll-Top Writing Bureau, Teak, c. 1900", subtitle: "Tambour front · Fitted interior · Original brass pulls",
    categoryId: "cat-furniture", sellerId: "seller-009", startingPrice: 240000, reservePrice: 260000, minIncrement: 10000, currentBid: 310000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-012", winningBid: 310000, offset: -7 * D, duration: 7 * D,
    period: "Circa 1900", dimensions: "H 118 × W 92 × D 54 cm", condition: "Very good — solid teak, tambour slides smoothly",
    provenance: "Colonial-era collector's estate, Amritsar.",
    description: "A compact roll-top bureau in solid teak with a fully fitted interior of pigeonholes and drawers, working tambour shutter and original brass hardware.",
    tags: ["Teak", "Bureau", "Colonial"],
    extraSpecs: [["Material", "Solid teak"], ["Interior", "6 drawers, 8 pigeonholes"]],
  },
  {
    id: "electronics-audio", title: "Studio Monitor Loudspeaker Pair, 1976", subtitle: "Passive studio monitors · Re-capped crossovers",
    categoryId: "cat-electronics", sellerId: "seller-007", startingPrice: 140000, reservePrice: 150000, minIncrement: 5000, currentBid: 205000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-009", winningBid: 205000, offset: -3 * D, duration: 5 * D,
    period: "1976", dimensions: "H 62 × W 38 × D 32 cm (each)", condition: "Excellent — re-foamed drivers, re-capped crossovers",
    provenance: "Ex-recording studio, Chennai; serviced by a heritage audio technician.",
    description: "A matched pair of three-way studio monitors with controlled low-end and an open midrange. The cabinets show light studio wear, while drivers and crossovers have been fully serviced.",
    tags: ["Hi-Fi", "Studio", "Vintage Audio"],
    extraSpecs: [["Type", "3-way passive"], ["Impedance", "8 ohm"], ["Service", "Drivers re-foamed"]],
  },
  {
    id: "industrial-lathe", title: "Toolroom Lathe, HMT, 1974 — Refurbished", subtitle: "1.2 m between centres · New leadscrew and bearings",
    categoryId: "cat-industrial", sellerId: "seller-010", startingPrice: 600000, reservePrice: 640000, minIncrement: 25000, currentBid: 725000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-015", winningBid: 725000, offset: -10 * D, duration: 9 * D,
    period: "1974", dimensions: "2.6 × 1.1 × 1.4 m · 1,850 kg", condition: "Refurbished — re-scraped bed, new leadscrew",
    provenance: "Decommissioned from a public-sector toolroom; refurbished in 2023.",
    description: "A robust Indian-made toolroom lathe with 1.2 m between centres, fully refurbished with a re-scraped bed, new leadscrew and bearings. Three-phase; inspection welcome by appointment.",
    tags: ["Machine Tool", "Lathe", "HMT"],
    extraSpecs: [["Between centres", "1,200 mm"], ["Swing", "400 mm"], ["Power", "3-phase, 5 hp"]],
    location: "Vadodara, Gujarat",
  },
  {
    id: "music-guitar", title: "Concert Acoustic Guitar, 1972, Rosewood", subtitle: "Spruce top · Brazilian rosewood back and sides · Original case",
    categoryId: "cat-collectibles", sellerId: "seller-007", startingPrice: 260000, reservePrice: 280000, minIncrement: 10000, currentBid: 345000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-018", winningBid: 345000, offset: -11 * D, duration: 6 * D,
    period: "1972", dimensions: "Scale 650 mm · 1,980 g", condition: "Very good — recent neck reset, light playwear",
    provenance: "Session musician's instrument, Kolkata; maintained by a luthier.",
    description: "A concert-bodied acoustic with a tight-grained spruce top and richly figured Brazilian rosewood back and sides. Recent neck reset and fret dressing make it a superb player.",
    tags: ["Guitar", "Acoustic", "Vintage"],
    extraSpecs: [["Top", "Spruce"], ["Back & sides", "Brazilian rosewood"], ["Case", "Original hard case"]],
  },
  {
    id: "collectibles-typewriter", title: "Portable Typewriter, 1938 — Serviced", subtitle: "Black enamel · Original case · New ribbon",
    categoryId: "cat-collectibles", sellerId: "seller-007", startingPrice: 65000, reservePrice: 72000, minIncrement: 2500, currentBid: 88000, bids: 0,
    status: "ended", outcome: "sold", winnerId: "user-020", winningBid: 88000, offset: -13 * D, duration: 5 * D,
    period: "1938", dimensions: "31 × 29 × 12 cm", condition: "Very good — cleaned, new platen, fresh ribbon",
    provenance: "Estate of a Bengali novelist; original carrying case included.",
    description: "A compact portable typewriter in black enamel with chrome trim, fully serviced with a new platen and ribbon. Types cleanly with a satisfying action.",
    tags: ["Typewriter", "Working", "Vintage"],
    extraSpecs: [["Keyboard", "QWERTY"], ["Ribbon", "New (black/red)"]],
  },
];

const UNSOLD_LOTS: LotSeed[] = [
  {
    id: "industrial-turbine", title: "Steam Turbine Rotor Assembly, 18 MW", subtitle: "Decommissioned 2019 · Complete with bearings and casing",
    categoryId: "cat-industrial", sellerId: "seller-010", startingPrice: 3400000, reservePrice: 5200000, minIncrement: 100000, currentBid: 4300000, bids: 0,
    status: "ended", outcome: "unsold", offset: -4 * D, duration: 10 * D,
    period: "Manufactured 1988", dimensions: "L 4.2 m · 6,800 kg", condition: "Used — decommissioned, inspection report on file",
    provenance: "Decommissioned thermal unit, Gujarat; complete documentation available.",
    description: "A complete steam turbine rotor assembly from an 18 MW unit, offered with bearings and upper casing. Detailed inspection and NDT reports are available in the data room; reserve was not met at last offering.",
    tags: ["Turbine", "Power Plant", "Heavy"],
    location: "Vadodara, Gujarat",
    extraSpecs: [["Rated output", "18 MW"], ["Weight", "6,800 kg"], ["Inspection", "NDT 2023"]],
  },
  {
    id: "jewellery-pendant", title: "Pavé Diamond Pendant with Chain, 18k", subtitle: "0.92 ct total · Single-cut diamonds · 45 cm chain",
    categoryId: "cat-jewellery", sellerId: "seller-003", startingPrice: 190000, reservePrice: 230000, minIncrement: 10000, currentBid: 205000, bids: 0,
    status: "ended", outcome: "unsold", offset: -3 * D, duration: 5 * D,
    period: "Circa 2005", dimensions: "Pendant 22 × 14 mm · Chain 45 cm", condition: "Very good — claws checked",
    provenance: "Private collection, Chennai.",
    description: "A pavé-set diamond pendant in 18k white gold suspended from a fine cable chain. Bright and wearable; offered with a valuation certificate.",
    tags: ["Diamond", "Pendant", "18k"],
    extraSpecs: [["Diamonds", "0.92 ct total"], ["Metal", "18k white gold"]],
  },
  {
    id: "estate-farmhouse", title: "Orchard Farmhouse on 3 Acres, Nashik", subtitle: "Three-bedroom farmhouse · Mango and guava plantation",
    categoryId: "cat-real-estate", sellerId: "seller-008", startingPrice: 21000000, reservePrice: 24000000, minIncrement: 250000, currentBid: 22100000, bids: 0,
    status: "ended", outcome: "unsold", offset: -5 * D, duration: 12 * D,
    period: "Built 2008", dimensions: "Built-up 2,600 sq ft on 3.02 acres", condition: "Good — well maintained",
    provenance: "Single owner; clear title with 7/12 extract.",
    description: "A comfortable farmhouse set within a working mango orchard with borewell, farm equipment and a caretaker's cottage. Reserve was not met at the last offering.",
    tags: ["Farmhouse", "Orchard", "Nashik"],
    location: "Nashik, Maharashtra",
    extraSpecs: [["Land", "3.02 acres"], ["Borewell", "Yes"], ["Plantation", "Mango, guava"]],
  },
  {
    id: "antiques-lamp", title: "Temple Lotus Lamp, Brass, 19th c.", subtitle: "Five-wick oil lamp · Rich patina",
    categoryId: "cat-antiques", sellerId: "seller-005", startingPrice: 85000, reservePrice: 110000, minIncrement: 5000, currentBid: 96000, bids: 0,
    status: "ended", outcome: "unsold", offset: -2 * D, duration: 5 * D,
    period: "19th century", dimensions: "H 38 cm · W 46 cm", condition: "Good — age patina, minor dents",
    provenance: "Temple collection, Tamil Nadu; deaccessioned with consent.",
    description: "A large five-wick brass lotus oil lamp with petal-form drip tray and turned stem. Heavy, well-cast and richly patinated from generations of use.",
    tags: ["Lamp", "Brass", "Temple"],
    extraSpecs: [["Wicks", "5"], ["Weight", "3.4 kg"]],
  },
  {
    id: "vehicle-plane", title: "1944 Tourer Aircraft — Airframe Project", subtitle: "Rolling airframe · Logs and spares · Ground transport only",
    categoryId: "cat-vehicles", sellerId: "seller-006", startingPrice: 3100000, reservePrice: 4500000, minIncrement: 100000, currentBid: 3820000, bids: 0,
    status: "ended", outcome: "unsold", offset: -6 * D, duration: 10 * D,
    period: "1944", dimensions: "Wingspan 10.9 m", condition: "Project — airframe needs fabric and engine overhaul",
    provenance: "Recovered from a private strip in Rajasthan; original logs available.",
    description: "A rare and complete airframe project with logs, instruments and a substantial spares package. Ground transport and customs clearances are the buyer's responsibility; reserve was not met.",
    tags: ["Aviation", "Project", "Rare"],
    extraSpecs: [["Airframe hours", "4,120"], ["Engine", "Needs overhaul"], ["Spares", "Included"]],
  },
];

const OTHER_LOTS: LotSeed[] = [
  {
    id: "industrial-compressor", title: "Heavy-Duty Air Compressor, 500 CFM, 2015", subtitle: "Screw type · 75 kW motor · Low hours",
    categoryId: "cat-industrial", sellerId: "seller-010", startingPrice: 850000, reservePrice: 950000, minIncrement: 25000, currentBid: 0, bids: 0,
    status: "paused", offset: 3 * D, duration: 9 * D,
    period: "Manufactured 2015", dimensions: "2.1 × 1.2 × 1.6 m · 2,450 kg", condition: "Good — 11,400 running hours",
    provenance: "Owned since new by a textile unit in Surat.",
    description: "A screw-type industrial air compressor with 500 CFM delivery and a 75 kW motor, available after a plant upgrade. Auction paused pending reserve revision.",
    tags: ["Compressor", "Screw Type", "Low Hours"],
    location: "Surat, Gujarat",
    extraSpecs: [["Capacity", "500 CFM"], ["Motor", "75 kW"], ["Running hours", "11,400"]],
  },
  {
    id: "antiques-idol", title: "Bronze Deity Figure, Deccan, c. 17th Century", subtitle: "Seated figure on lotus base · Private cataloguing in progress",
    categoryId: "cat-antiques", sellerId: "seller-005", startingPrice: 750000, reservePrice: 850000, minIncrement: 25000, currentBid: 0, bids: 0,
    status: "draft", offset: 6 * D, duration: 7 * D,
    period: "Circa 17th century", dimensions: "H 24 cm · 3.1 kg", condition: "Good — original patina, ritual wear",
    provenance: "Deccan private collection; documentation being completed for publication.",
    description: "A finely cast bronze deity figure seated in lalitasana on a double-lotus base. Draft listing awaiting final cataloguing and photography before publication.",
    tags: ["Bronze", "Deccan", "Sculpture"],
    extraSpecs: [["Material", "Bronze"], ["Height", "24 cm"]],
  },
  {
    id: "industrial-loom", title: "Power Loom Unit × 6, 1990s", subtitle: "Air-jet looms · Sold as a single line",
    categoryId: "cat-industrial", sellerId: "seller-010", startingPrice: 1500000, reservePrice: 1700000, minIncrement: 50000, currentBid: 0, bids: 0,
    status: "draft", offset: 8 * D, duration: 10 * D,
    period: "Circa 1995", dimensions: "Line footprint 28 × 12 m", condition: "Used — operational at decommissioning",
    provenance: "Consigned from a weaving unit in Coimbatore.",
    description: "Six air-jet power looms offered as a single production line, including warp beams and spare cam sets. Draft listing awaiting technical inspection report.",
    tags: ["Looms", "Textile", "Line Sale"],
    location: "Coimbatore, Tamil Nadu",
    extraSpecs: [["Units", "6"], ["Width", "190 cm"]],
  },
  {
    id: "vehicle-motorcycle", title: "1971 Café Racer, 650cc — Project Bike", subtitle: "Matching frame and engine · Requires recomissioning",
    categoryId: "cat-vehicles", sellerId: "seller-006", startingPrice: 320000, reservePrice: 360000, minIncrement: 10000, currentBid: 0, bids: 0,
    status: "cancelled", offset: 1 * D, duration: 6 * D,
    period: "1971", dimensions: "650cc parallel twin", condition: "Project — non-runner, engine free",
    provenance: "Consignor withdrew the lot ahead of the sale; listing cancelled.",
    description: "A 650cc café-racer project with matching frame and engine numbers. Withdrawn by the consignor before the sale opened and retained on file for reference.",
    tags: ["Motorcycle", "Café Racer", "Project"],
    extraSpecs: [["Engine", "650cc parallel twin"], ["Status", "Engine free, non-runner"]],
  },
];

const ALL_SEEDS: LotSeed[] = [...LIVE_LOTS, ...UPCOMING_LOTS, ...SOLD_LOTS, ...UNSOLD_LOTS, ...OTHER_LOTS];

// Default bid increments per lot are implied by minIncrement. Auction-level terms:
const BASE_TERMS =
  "This lot is offered subject to the Darbar Auctions Conditions of Sale. A buyer's premium of 12% (inclusive of GST) applies to the hammer price. Bids are binding once placed. Payment is due within 7 days of the auction close; collection or shipping is arranged after cleared funds.";

const CATEGORY_DEFAULTS: Record<string, { shipping: string; specs: [string, string][] }> = {
  "cat-art": { shipping: "Professional crating and insured courier within India. International shipping quoted separately.", specs: [["Medium", "As described"], ["Authentication", "Darbar specialist review"], ["Frame", "As described"]] },
  "cat-jewellery": { shipping: "Insured armoured courier, signature required. Free within India.", specs: [["Metal", "Hallmarked"], ["Certification", "As described"], ["Packaging", "Presentation box"]] },
  "cat-watches": { shipping: "Insured express courier with signature. Dispatch within 3 working days of clearance.", specs: [["Movement", "Mechanical"], ["Accessories", "As described"], ["Authentication", "In-house watchmaker verification"]] },
  "cat-antiques": { shipping: "Packed by specialist art handlers. Buyer may arrange collection by appointment.", specs: [["Origin", "India"], ["Condition report", "Available on request"], ["Documentation", "As described"]] },
  "cat-collectibles": { shipping: "Tracked and insured courier. Flat packed with corner protection.", specs: [["Category", "Collectible"], ["Condition notes", "As described"], ["Provenance", "As described"]] },
  "cat-vehicles": { shipping: "Buyer arranges collection or enclosed transport. Vehicles are sold as described; inspection welcome by appointment.", specs: [["Registration", "As described"], ["Documents", "As described"], ["Inspection", "By appointment"]] },
  "cat-realestate": { shipping: "Property is sold as-is where-is. Site visits by appointment. Stamp duty, registration and transfer charges are the buyer's responsibility.", specs: [["Legal", "Title report in data room"], ["Site visits", "By appointment"], ["Charges", "Buyer's account"]] },
  "cat-electronics": { shipping: "Double-boxed, tracked and insured. Vintage electronics are sold as working unless stated otherwise.", specs: [["Power", "As described"], ["Tested", "Yes (where stated)"], ["Accessories", "As described"]] },
  "cat-furniture": { shipping: "Furniture is crated and shipped by specialist carriers; delivery timelines shared on payment.", specs: [["Material", "As described"], ["Assembly", "As described"], ["Care", "Wipe with dry cloth"]] },
  "cat-industrial": { shipping: "Buyer arranges loading and haulage from site. Darbar can introduce logistics partners. Sold as-is.", specs: [["Location", "See lot location"], ["Inspection", "By appointment"], ["Loading", "Buyer's account"]] },
};

function makeAuction(seed: LotSeed, index: number, now: number): Auction {
  const rnd = seededRandom(hashString(seed.id));
  const duration = seed.duration ?? 7 * D;
  let startAt: number;
  let endAt: number;
  if (seed.status === "live" || seed.status === "paused") {
    endAt = now + seed.offset;
    startAt = endAt - duration;
  } else if (seed.status === "upcoming") {
    startAt = now + seed.offset;
    endAt = startAt + duration;
  } else if (seed.status === "ended") {
    endAt = now + seed.offset; // negative offset = in the past
    startAt = endAt - duration;
  } else {
    // draft / cancelled: schedule is in the future
    startAt = now + seed.offset;
    endAt = startAt + duration;
  }
  // Clamp past starts to > 60 days ago for realism
  const startIso = new Date(startAt).toISOString();
  const endIso = new Date(endAt).toISOString();

  const primary = `/images/auctions/${seed.id}.jpg`;
  const images = seed.images ?? [primary, `/images/auctions/${seed.id}-v2.jpg`, `/images/auctions/${seed.id}-v3.jpg`];

  const catDefaults = CATEGORY_DEFAULTS[seed.categoryId] ?? CATEGORY_DEFAULTS["cat-collectibles"];
  const baseSpecs: [string, string][] = [
    ["Period", seed.period],
    ["Dimensions", seed.dimensions],
    ["Condition", seed.condition],
    ["Provenance", seed.provenance],
  ];
  // Build a readable spec card; provenance lives as its own field
  const specs: Auction["specs"] = [
    { label: "Period", value: seed.period },
    { label: "Dimensions", value: seed.dimensions },
    { label: "Condition", value: seed.condition },
    ...catDefaults.specs.map(([label, value]) => ({ label, value })),
    ...(seed.extraSpecs ?? []).map(([label, value]) => ({ label, value })),
  ];
  // De-duplicate labels (first wins)
  const seen = new Set<string>();
  const dedupedSpecs = specs.filter((s) => {
    if (seen.has(s.label) || s.label === "Provenance") return false;
    seen.add(s.label);
    return true;
  });

  return {
    id: seed.id,
    lotRef: `DAR-${String(2401 + index)}`,
    title: seed.title,
    subtitle: seed.subtitle,
    description: seed.description,
    categoryId: seed.categoryId,
    sellerId: seed.sellerId,
    images,
    startingPrice: seed.startingPrice,
    reservePrice: seed.reservePrice,
    minIncrement: seed.minIncrement,
    currentBid: seed.status === "upcoming" ? 0 : seed.status === "draft" || seed.status === "cancelled" ? 0 : seed.currentBid || seed.startingPrice,
    bidCount: 0,
    startAt: startIso,
    endAt: endIso,
    status: seed.status,
    outcome: seed.outcome ?? null,
    winnerId: seed.winnerId ?? null,
    winningBid: seed.winningBid ?? null,
    condition: seed.condition,
    period: seed.period,
    provenance: seed.provenance,
    dimensions: seed.dimensions,
    specs: dedupedSpecs,
    terms: BASE_TERMS,
    shipping: catDefaults.shipping,
    location: seed.location ?? (seed.categoryId === "cat-real-estate" ? "Mumbai, Maharashtra" : "Mumbai, Maharashtra"),
    featured: Boolean(seed.featured),
    tags: seed.tags,
    views: seed.views ?? Math.floor(240 + rnd() * 4200),
    watchers: seed.watchers ?? Math.floor(8 + rnd() * 140),
    auctionType: seed.auctionType ?? (seed.reservePrice > seed.startingPrice ? "Reserve" : "No Reserve"),
    createdAt: new Date(startAt - 9 * D).toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Bid ledger generation — deterministic ladder from starting price to current
// ---------------------------------------------------------------------------

export interface BuiltBids {
  bids: Bid[];
  bidCountByAuction: Record<string, number>;
}

export function buildBids(auctions: Auction[], now: number): BuiltBids {
  const all: Bid[] = [];
  const counts: Record<string, number> = {};
  let seq = 1;
  const bidderPool = USERS.map((u) => u.id).filter((id) => id !== "user-001");

  for (const a of auctions) {
    const seedKey = a.id;
    const rnd = seededRandom(hashString(seedKey + ":bids"));
    const active = a.status === "live" || a.status === "ended";
    if (!active) {
      counts[a.id] = 0;
      continue;
    }

    const start = a.startingPrice;
    const end = a.currentBid;
    const inc = a.minIncrement;
    // No bids if the auction ended with no interest and no current bid set
    if (end <= start) {
      counts[a.id] = 0;
      continue;
    }

    // Build increment ladder from start to end
    const amounts: number[] = [];
    let running = start;
    let guard = 0;
    while (running < end && guard < 400) {
      guard++;
      const steps = 1 + Math.floor(rnd() * 2.4); // 1–3 increments per bid
      const next = Math.min(end, running + inc * steps);
      amounts.push(next);
      running = next;
    }
    if (amounts.length === 0) {
      amounts.push(end);
    } else if (amounts[amounts.length - 1] !== end) {
      amounts.push(end);
    }

    const n = amounts.length;
    const startMs = new Date(a.startAt).getTime();
    const endMs = new Date(a.endAt).getTime();
    // Winner/leader is the final bidder
    let leader = a.winnerId ?? null;
    if (!leader) {
      // Pick a deterministic leader from pool; user-001 leads specific live lots
      const userLeads = ["watch-royal-oak", "jewellery-emerald-ring", "art-landscape-monsoon", "furniture-rug"];
      if (userLeads.includes(a.id)) leader = "user-001";
      else leader = bidderPool[Math.floor(rnd() * bidderPool.length)];
    }

    // Decide participants — ensure enough distinct bidders when possible
    const participants = new Set<string>();
    const poolSize = Math.min(bidderPool.length, Math.max(2, Math.ceil(n / 2)));
    while (participants.size < poolSize) {
      participants.add(bidderPool[Math.floor(rnd() * bidderPool.length)]);
    }
    const pList = Array.from(participants).filter((id) => id !== leader);
    if (pList.length === 0) pList.push(bidderPool[0] === leader ? bidderPool[1] : bidderPool[0]);

    // For user-001 participations, guarantee presence in the ledger at chosen positions
    const userOutbidLots = ["jewellery-kundan-necklace", "watch-chronograph-vintage", "art-mewar-miniature", "electronics-gramophone"];
    const userLostLots = ["collectibles-globe", "furniture-desk", "electronics-audio", "music-guitar"];
    const userWonLots = ["collectibles-pocketwatch", "antiques-bust", "jewellery-ring-solitaire"];

    const timeline: number[] = [];
    for (let i = 0; i < n; i++) {
      // distribute bids between start+5% and end-2% of window, accelerating near the close
      const t = Math.pow((i + 1) / (n + 1), 1.35);
      timeline.push(startMs + 0.04 * (endMs - startMs) + t * 0.93 * (endMs - startMs));
    }

    // Build bidder assignment
    const bidders: string[] = [];
    for (let i = 0; i < n; i++) {
      const id = pList[Math.floor(rnd() * pList.length)];
      bidders.push(id);
    }
    // Make consecutive bids alternate where possible for realism
    for (let i = 1; i < n; i++) {
      if (bidders[i] === bidders[i - 1] && pList.length > 1) {
        bidders[i] = pList[(pList.indexOf(bidders[i]) + 1) % pList.length];
      }
    }

    // Force specific user-001 participation patterns
    const hasUserParticipated = userOutbidLots.includes(a.id) || userLostLots.includes(a.id) || userWonLots.includes(a.id);
    if (hasUserParticipated && n >= 3) {
      if (userWonLots.includes(a.id)) {
        bidders[n - 1] = "user-001";
        if (n >= 4) bidders[Math.max(0, n - 3)] = "user-001";
        // ensure penultimate is someone else
        if (n >= 2) bidders[n - 2] = pList[0];
      } else {
        // user-001 placed a strong bid near the end but was outbid
        const pos = Math.max(1, n - 2);
        bidders[pos] = "user-001";
        if (bidders[pos - 1] === "user-001" && pList.length) bidders[pos - 1] = pList[0];
        if (n >= 2) {
          const last = n - 1;
          if (bidders[last] === "user-001") bidders[last] = pList[0];
          if (bidders[last] === bidders[last - 1] && pList.length > 1) bidders[last] = pList[1] ?? pList[0];
        }
      }
    }
    // leader gets the final bid in all cases
    bidders[n - 1] = leader;
    if (n >= 2 && bidders[n - 2] === leader) {
      const alt = pList.find((p) => p !== leader) ?? bidderPool.find((b) => b !== leader) ?? "user-002";
      bidders[n - 2] = alt;
    }

    const userMap = new Map(USERS.map((u) => [u.id, u.name]));

    for (let i = 0; i < n; i++) {
      const amount = amounts[i];
      const isFinal = i === n - 1;
      const bidderId = bidders[i];
      let status: BidStatus;
      if (a.status === "ended") {
        if (isFinal) status = a.outcome === "sold" ? "won" : "lost";
        else status = "lost";
      } else {
        status = isFinal ? "leading" : "outbid";
      }
      all.push({
        id: `bid-${seq++}`,
        auctionId: a.id,
        bidderId,
        bidderName: userMap.get(bidderId) ?? "Bidder",
        amount,
        placedAt: new Date(timeline[i]).toISOString(),
        status,
      });
    }
    counts[a.id] = n;
  }

  return { bids: all, bidCountByAuction: counts };
}

export function buildAuctions(now: number): { auctions: Auction[]; bids: Bid[] } {
  const auctions = ALL_SEEDS.map((seed, i) => makeAuction(seed, i, now));
  const { bids, bidCountByAuction } = buildBids(auctions, now);
  for (const a of auctions) {
    a.bidCount = bidCountByAuction[a.id] ?? 0;
    if (a.bidCount === 0 && (a.status === "upcoming" || a.status === "draft" || a.status === "cancelled")) {
      a.currentBid = 0;
    }
  }
  return { auctions, bids };
}

export const LOT_SEED_IDS = ALL_SEEDS.map((s) => s.id);
export const AUCTION_SEED_META = ALL_SEEDS.map((s) => ({ id: s.id, status: s.status, offset: s.offset }));
export const AUCTION_TIME_OFFSETS: Record<string, { offset: number; duration: number }> = Object.fromEntries(
  ALL_SEEDS.map((s) => [s.id, { offset: s.offset, duration: s.duration ?? 7 * D }]),
);

export { sample };
