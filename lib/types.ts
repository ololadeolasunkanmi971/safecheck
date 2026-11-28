export type Flag = "ok" | "warn" | "bad";

export type OfficialRecord = {
  source: "NAFDAC Greenbook" | "OpenFoodFacts" | "OpenFDA";
  nafdacNo: string;
  productName: string;
  activeIngredients?: string;
  category?: string;
  form?: string;
  strength?: string;
  applicant?: string;
  approvalDate?: string;
  licenseExpiryDate?: string;
  status?: string;
  composition?: string;
  packSize?: string;
  route?: string;
  smpcUrl?: string;
};

export type ScanResult = {
  verdict: Flag;
  title: string;
  message: string;
  product: string;
  nafdacNo: string;
  expiry: string;
  officialRecord?: OfficialRecord | null;
  alternativeMatches?: OfficialRecord[];
  authorityChecked: string;
};

export type IngredientItem = { name: string; flag: Flag; note: string };

export type IngredientResult = {
  verdict: Flag;
  title: string;
  message: string;
  ingredients: IngredientItem[];
};

export type HistoryEntry = {
  id: string;
  type: "scan" | "ingredients";
  timestamp: string;
  verdict: Flag;
  title: string;
  subtitle: string;
  details: ScanResult | IngredientResult;
};
