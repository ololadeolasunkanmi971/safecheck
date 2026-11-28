export type Flag = "ok" | "warn" | "bad";

export type ScanResult = {
  verdict: Flag;
  title: string;
  message: string;
  product: string;
  nafdacNo: string;
  expiry: string;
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
