export type ProductRecord = {
  nafdacNo: string;
  name: string;
  company: string;
};

export const PRODUCTS: ProductRecord[] = [
  { nafdacNo: "A4-1234", name: "Paracetamol 500mg Tablets", company: "Emzor Pharmaceutical Industries Ltd" },
  { nafdacNo: "B1-5678", name: "Vitamin C 1000mg Chewable", company: "Juhel Nigeria Ltd" },
  { nafdacNo: "04-0125", name: "Panadol Extra Caplets", company: "GSK Consumer Nigeria Plc" },
  { nafdacNo: "A4-4821", name: "Amoxicillin 500mg Capsules", company: "Fidson Healthcare Plc" },
  { nafdacNo: "04-2981", name: "Coartem 80/480mg Tablets", company: "Novartis Pharma Services" },
  { nafdacNo: "A4-0912", name: "Lonart DS 80/480mg", company: "Bliss GVS Pharma Ltd" },
  { nafdacNo: "04-1182", name: "Flagyl Metronidazole 400mg", company: "Sanofi-Aventis Nigeria Ltd" },
  { nafdacNo: "A4-3310", name: "Amlodipine 10mg Tablets", company: "May & Baker Nigeria Plc" },
  { nafdacNo: "04-5541", name: "Augmentin 625mg Tablets", company: "GSK Pharmaceutical Nigeria" },
  { nafdacNo: "A4-7720", name: "Ciprofloxacin 500mg Tablets", company: "Swiss Pharma Nigeria Ltd (Swipha)" },
  { nafdacNo: "01-0452", name: "Milo Activ-Go Food Drink 400g", company: "Nestlé Nigeria Plc" },
  { nafdacNo: "01-0881", name: "Peak Full Cream Milk Powder", company: "FrieslandCampina WAMCO Nigeria Plc" },
  { nafdacNo: "01-1290", name: "Indomie Instant Noodles Chicken", company: "Dufil Prima Foods Plc" },
  { nafdacNo: "01-3349", name: "Golden Morn Maize & Soya", company: "Nestlé Nigeria Plc" },
  { nafdacNo: "01-4102", name: "Gala Sausage Roll", company: "UAC Foods Limited" },
  { nafdacNo: "01-5920", name: "minimie Chin Chin Snack", company: "Pure Flour Mills Ltd" },
  { nafdacNo: "01-7411", name: "Eva Table Water 75cl", company: "Nigerian Bottling Company Ltd" },
  { nafdacNo: "01-8832", name: "Ribena Blackcurrant Drink", company: "Suntory Beverage & Food Nigeria" },
  { nafdacNo: "02-1104", name: "Dettol Antiseptic Liquid", company: "Reckitt Benckiser Nigeria Ltd" },
  { nafdacNo: "02-2398", name: "Pears Baby Lotion", company: "Unilever Nigeria Plc" },
  { nafdacNo: "02-4510", name: "Nivea Nourishing Body Milk", company: "Beiersdorf Nivea Consumer Products" },
  { nafdacNo: "A4-6105", name: "B-Complex Forte Tablets", company: "Neimeth International Pharmaceuticals" },
  { nafdacNo: "04-8910", name: "Gaviscon Peppermint Liquid", company: "Reckitt Benckiser Healthcare" },
  { nafdacNo: "A4-9044", name: "Loratadine 10mg Antihistamine", company: "Evans Medical Plc" },
];

export const findProduct = (no: string | null) => {
  if (!no) return undefined;
  const normalized = no.trim().toUpperCase().replace(/\s+/g, "");
  return PRODUCTS.find(
    (p) => p.nafdacNo.toUpperCase().replace(/\s+/g, "") === normalized
  );
};
