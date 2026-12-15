import type { Category } from "@/types";

export const CATEGORIES: Category[] = [
  {
    id: "cat-art", slug: "art-paintings", name: "Art & Paintings", featured: true, status: "active",
    description: "Miniatures, modern masters, company-school works and contemporary canvases.",
    image: "/images/auctions/art-mewar-miniature.jpg",
  },
  {
    id: "cat-jewellery", slug: "jewellery", name: "Jewellery", featured: true, status: "active",
    description: "Kundan, polki, certified gemstones and signed high jewellery.",
    image: "/images/auctions/jewellery-kundan-necklace.jpg",
  },
  {
    id: "cat-watches", slug: "watches", name: "Watches", featured: true, status: "active",
    description: "Vintage chronographs, dress watches, dive watches and modern grails.",
    image: "/images/auctions/watch-royal-oak.jpg",
  },
  {
    id: "cat-antiques", slug: "antiques", name: "Antiques", featured: true, status: "active",
    description: "Sculpture, silver, arms, brass and Deccan antiquities with provenance.",
    image: "/images/auctions/antiques-sword.jpg",
  },
  {
    id: "cat-collectibles", slug: "collectibles", name: "Collectibles", featured: true, status: "active",
    description: "Philately, cartography, typewriters, instruments and curiosities.",
    image: "/images/auctions/collectibles-stamp.jpg",
  },
  {
    id: "cat-vehicles", slug: "vehicles", name: "Vehicles", featured: true, status: "active",
    description: "Classic saloons, roadsters, motorcycles, yachts and aviation.",
    image: "/images/auctions/vehicle-heritage-sedan.jpg",
  },
  {
    id: "cat-realestate", slug: "real-estate", name: "Real Estate", featured: true, status: "active",
    description: "Villas, farmhouses, sea-view residences and surveyed land parcels.",
    image: "/images/auctions/estate-villa.jpg",
  },
  {
    id: "cat-electronics", slug: "electronics", name: "Electronics", featured: false, status: "active",
    description: "Vintage audio, cameras, gramophones, radios and cinema equipment.",
    image: "/images/auctions/electronics-gramophone.jpg",
  },
  {
    id: "cat-furniture", slug: "furniture", name: "Furniture", featured: false, status: "active",
    description: "Colonial teak, mid-century design, pianos and hand-knotted carpets.",
    image: "/images/auctions/furniture-armchair.jpg",
  },
  {
    id: "cat-industrial", slug: "industrial-equipment", name: "Industrial Equipment", featured: false, status: "active",
    description: "Turbines, machine tools, compressors and complete plant lines.",
    image: "/images/auctions/industrial-turbine.jpg",
  },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<string, Category>;
