// MOCK-FIRST exercise (Activity 2): build the pages with fake data first.
// Turn it on with NEXT_PUBLIC_USE_MOCK=true in .env.local, then switch it off
// and write down what had to change when the real API replaced this file.
const base = {
  seller_id: "mock-seller",
  seller_name: "Mock Seller",
  sold: false,
  created_at: "2026-11-01T10:00:00Z",
  description: "This is fake data from lib/mock.js.",
};

export const MOCK_LISTINGS = [
  { ...base, id: 1, title: "Mock bicycle", category: "Sports", price: 85000, image_url: "/images/bicycle.svg" },
  { ...base, id: 2, title: "Mock sofa", category: "Furniture", price: 150000, image_url: "/images/sofa.svg" },
  { ...base, id: 3, title: "Mock phone", category: "Electronics", price: 120000, image_url: "/images/phone.svg" },
];
