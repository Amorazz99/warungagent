// Demo data for a fictional Indonesian warung (small family food stall).
// A real owner would edit only this file to publish their own menu.
export const WARUNG = {
  name: "Warung Bu Sari",
  tagline: "Masakan rumahan Sumedang, harga warung, rasa pulang kampung.",
  location: "Jl. Contoh No. 12, Sumedang, Jawa Barat (demo address)",
  currency: "IDR",
  openingHours: {
    monday: "06:00-20:00", tuesday: "06:00-20:00", wednesday: "06:00-20:00",
    thursday: "06:00-20:00", friday: "06:00-11:30, 13:00-20:00",
    saturday: "06:00-21:00", sunday: "07:00-20:00",
    timezone: "Asia/Jakarta",
  },
  notes: "Demo site. No real orders, no payment. Prices include tax.",
  menu: [
    { id: "nasi-bungkus-ayam", name: "Nasi Bungkus Ayam", price: 12000, stock: 25, spicy: 1, category: "makanan", description: "Rice, fried chicken, sambal, lalapan, wrapped in banana leaf." },
    { id: "nasi-timbel-komplit", name: "Nasi Timbel Komplit", price: 18000, stock: 15, spicy: 1, category: "makanan", description: "Banana-leaf rice, grilled chicken, tofu, tempeh, sayur asem." },
    { id: "ayam-geprek", name: "Ayam Geprek Sambal Bawang", price: 15000, stock: 0, spicy: 3, category: "makanan", description: "Smashed fried chicken with fiery shallot sambal. Very spicy." },
    { id: "mie-goreng-kampung", name: "Mie Goreng Kampung", price: 13000, stock: 20, spicy: 2, category: "makanan", description: "Wok-fried noodles, egg, vegetables, sweet soy." },
    { id: "tahu-sumedang", name: "Tahu Sumedang (5 pcs)", price: 10000, stock: 40, spicy: 0, category: "camilan", description: "Sumedang's famous crispy tofu, served with chili." },
    { id: "gorengan-campur", name: "Gorengan Campur (4 pcs)", price: 6000, stock: 50, spicy: 0, category: "camilan", description: "Mixed fritters: bakwan, tempeh, tofu, cassava." },
    { id: "sayur-asem", name: "Sayur Asem", price: 8000, stock: 12, spicy: 0, category: "sayur", description: "Tamarind vegetable soup, Sundanese style." },
    { id: "es-teh-manis", name: "Es Teh Manis", price: 5000, stock: 100, spicy: 0, category: "minuman", description: "Sweet iced tea." },
    { id: "kopi-tubruk", name: "Kopi Tubruk", price: 7000, stock: 60, spicy: 0, category: "minuman", description: "Strong Indonesian ground coffee, unfiltered." },
    { id: "jus-alpukat", name: "Jus Alpukat", price: 12000, stock: 8, spicy: 0, category: "minuman", description: "Avocado juice with chocolate drizzle." },
  ],
};
export const formatIDR = (n) => "Rp" + n.toLocaleString("id-ID");
