# Safecheck

**Check it before you buy it.**

Safecheck is a mobile-first web app that helps Nigerian shoppers check a product in seconds: is it registered, has it expired, and is it safe for me?

Built for a one-day hackathon (10am to 4pm) by a team of three. Stack: **Next.js, Tailwind CSS, and the organizer's AI API**.

---

## 1. The problem

Fake, expired, and unregistered products (medicines, food, cosmetics) are a real risk for Nigerian shoppers.

- Most people cannot tell a genuine pack from a copy by looking at it.
- Official checks exist (NAFDAC Greenbook, SON MANCAP list), but they are scattered and slow to use in a shop.
- People with allergies must read tiny ingredient lists and know which names to avoid.

> **TODO before pitching:** add one real statistic with its source (for example, the share of counterfeit drugs in Nigeria). Do not use a number you cannot source.

## 2. The solution

The user takes a photo of a pack. AI reads it and Safecheck shows a simple **green, amber, or red** answer, then points the user to the official source to finish the check.

| Feature | What it does |
|---|---|
| **Product check** | Reads the NAFDAC number and expiry date from a photo, compares the number with our product list, flags expired items |
| **Ingredient check** | Reads the ingredient list, flags harmful or irritating ingredients, matches them against the user's saved allergies |
| **Continue the check** | Links to NAFDAC Greenbook, the NAFDAC website, SON MANCAP certified products, and the NAFDAC fake-product report page |
| **Allergy profile** | Saved once, used in every ingredient check |
| **History** | Past checks |

**Out of scope today:** company legitimacy check, live barcode scanning, user accounts.

## 3. Honesty note (keep this in the pitch)

- A barcode or registration number **cannot prove** a product is genuine. Counterfeiters copy numbers.
- "Found in our list" means *registered*, not *guaranteed authentic*.
- "Not found" does not always mean fake, because our list is small.
- AI can misread labels, so the app tells people with serious allergies to read the label themselves.
- NAFDAC's Greenbook is a public website. We did not find an official public API, so the demo uses our own hand-built product list.

Safecheck is a **first-line screening tool**. It does not replace NAFDAC or SON.

## 4. Architecture

```
Phone browser (Next.js pages + Tailwind)
        |  photo (FormData)
        v
Next.js API routes  (app/api/scan, app/api/ingredients)
        |
        +--> lib/ai.ts        one function that calls the organizer's AI API
        +--> lib/products.ts  our hand-built list of registered products
        +--> lib/verdict.ts   turns AI output into green / amber / red
        |
        v
JSON answer  -->  Verdict card + links to official sites
```

**Rules that keep the team from blocking each other:**
1. The AI API key lives **only on the server** (`.env.local`). Never put it in a file starting with `NEXT_PUBLIC_`, and never commit it.
2. Everything the AI touches goes through **one file: `lib/ai.ts`**. If the organizer's API works differently from what we assumed, only that file changes.
3. The frontend and backend agree on the types in `lib/types.ts` in the first 30 minutes, then work in parallel.

## 5. Folder structure

```
safecheck/
  app/
    layout.tsx
    page.tsx                  Home
    scan/page.tsx             Product scan + result
    ingredients/page.tsx      Ingredient scan + result
    history/page.tsx
    profile/page.tsx          Allergies
    api/
      scan/route.ts
      ingredients/route.ts
  components/
    BottomNav.tsx
    PhotoPicker.tsx
    VerdictCard.tsx
    IngredientRow.tsx
    OfficialLinks.tsx
  lib/
    types.ts
    ai.ts
    products.ts
    verdict.ts
    storage.ts                localStorage helpers for allergies + history
  .env.local                  never commit this
```

## 6. Setup (everyone, first 30 minutes)

One person (the backend engineer) does this and pushes; the others clone.

```bash
npx create-next-app@latest safecheck --typescript --tailwind --app --eslint
cd safecheck
git init && git add . && git commit -m "init"
# push to a shared GitHub repo, add teammates as collaborators
```

Create `.env.local` (each person makes their own copy; do not commit it):

```
AI_API_KEY=paste_the_key_from_the_organizer
AI_API_URL=paste_the_endpoint_from_the_organizer
AI_MOCK=true
```

Confirm `.env.local` is listed in `.gitignore` (create-next-app does this by default).

`AI_MOCK=true` makes the app return fake AI answers, so the frontend and backend can be built and tested **before** the real AI works.

**Git rules for the day:** one branch per person (`frontend`, `backend`, `ai`), small commits, merge to `main` at 1:00pm and 2:30pm, and **freeze code at 3:15pm**.

### Shared types (`lib/types.ts`), write this first

```ts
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
```

---

## 7. Step-by-step plan by role

### Everyone: 10:00 to 10:30
1. Backend engineer creates the repo and runs the setup above.
2. Everyone clones and runs `npm install` then `npm run dev`. Open `http://localhost:3000`.
3. Together, write `lib/types.ts` (above). This is the contract between all three jobs.
4. Pick three demo products you physically have: one registered, one expired or not in your list, one with a peanut ingredient (or similar).

---

### Frontend engineer (Next.js + Tailwind)

| Time | Step |
|---|---|
| 10:30 | Build `app/layout.tsx` with a mobile container (`max-w-md mx-auto`) and `BottomNav.tsx` (Home, History, Profile). |
| 11:00 | Build the Home page: two big buttons (Scan product, Check ingredients), allergy count, and last 3 checks. Copy the look from `checkam-mobile-mockup.html`. |
| 11:30 | Build `PhotoPicker.tsx`: a file input with `accept="image/*" capture="environment"`, a preview, and a "Check" button. |
| 12:00 | Build `VerdictCard.tsx`: green, amber, red styles with a round seal icon, title, and message. |
| 12:30 | Build the Scan page: PhotoPicker, then POST to `/api/scan`, then show VerdictCard, a facts table (product, NAFDAC no., expiry), and `OfficialLinks.tsx`. |
| 1:00 | Build the Profile page (add and remove allergy tags) using `lib/storage.ts`. Build the Ingredients page the same way as Scan, with `IngredientRow.tsx` for each ingredient. |
| 1:30 | Build the History page from localStorage. Save a history entry after each check. |
| 2:00 | **Resize photos before upload** (see tip below). Add loading states and error messages. |
| 2:30 | Test on a real phone: same Wi-Fi, open `http://YOUR-LAPTOP-IP:3000`, or use the Vercel link. Fix spacing, text size, and tap targets. |
| 3:00 | Help rehearse the demo. No new features after 3:15. |

**Resize tip (saves lots of waiting time).** Phone photos are huge. Shrink them in the browser before sending:

```ts
export async function shrinkImage(file: File, maxSize = 1280): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.8));
}
```

**Sending the photo:**

```ts
const form = new FormData();
form.append("image", await shrinkImage(file), "photo.jpg");
const res = await fetch("/api/scan", { method: "POST", body: form });
const data: ScanResult = await res.json();
```

**Tailwind color suggestions** (match the mockup): main `#0E4F4A`, green `#1B8A4B` on `#DDF3E5`, amber `#B7791F` on `#FBEBC8`, red `#C2372F` on `#F9DAD7`. Add them under `theme.extend.colors` or use arbitrary values like `bg-[#0E4F4A]`.

**Official links** (put in `OfficialLinks.tsx`, open with `target="_blank" rel="noopener noreferrer"`):
- NAFDAC Greenbook: https://greenbook.nafdac.gov.ng/
- NAFDAC website: https://nafdac.gov.ng/
- SON MANCAP certified products: https://son.gov.ng/mancapservice/
- Report a fake product: https://greenbook.nafdac.gov.ng/report/sf

---

### Backend engineer (Next.js API routes, data, deployment)

| Time | Step |
|---|---|
| 10:00 | Create the repo, push it, share it (see Setup). |
| 10:30 | Build `lib/products.ts`: an array of 20+ products with `nafdacNo`, `name`, `company`. Include your three demo products. |
| 11:00 | Build `lib/verdict.ts` (code below). |
| 11:30 | Build `app/api/scan/route.ts` with the AI **mocked**, so the frontend can start connecting. |
| 12:30 | Build `app/api/ingredients/route.ts`, also mocked first. |
| 1:30 | Swap the mocks for the real AI once the AI engineer's `lib/ai.ts` works. Test with real photos. |
| 2:00 | Add error handling (no image, AI fails, AI returns bad JSON) and return a friendly message instead of crashing. |
| 2:30 | Deploy to Vercel. Add `AI_API_KEY`, `AI_API_URL`, and `AI_MOCK=false` as environment variables in the Vercel dashboard. Give the team the live link. |
| 3:00 | Test the live link on a phone with all three demo products. |

**`lib/products.ts`**

```ts
export const PRODUCTS = [
  { nafdacNo: "A4-1234", name: "Paracetamol 500mg", company: "Demo Pharma Ltd" },
  { nafdacNo: "B1-5678", name: "Vitamin C 1000mg", company: "Demo Health Ltd" },
  // add 20+ real or realistic entries, including the ones you will demo
];

export const findProduct = (no: string | null) =>
  PRODUCTS.find((p) => p.nafdacNo.toUpperCase() === (no ?? "").toUpperCase());
```

**`lib/verdict.ts`**

```ts
import { findProduct } from "./products";
import type { Flag, IngredientItem, IngredientResult, ScanResult } from "./types";

type Extracted = { productName: string | null; nafdacNo: string | null; expiry: string | null }; // expiry as "MM/YYYY"

export function scanVerdict(x: Extracted): ScanResult {
  const product = findProduct(x.nafdacNo);
  let expired = false;
  if (x.expiry) {
    const [m, y] = x.expiry.split("/").map(Number);
    const now = new Date();
    expired = y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth() + 1);
  }

  let verdict: Flag = "ok";
  let title = "Registered with NAFDAC";
  let message = "Number matches our records.";

  if (!product) {
    verdict = "bad"; title = "Be careful";
    message = "We could not find this NAFDAC number. Ask the seller for proof.";
  } else if (expired) {
    verdict = "bad"; title = "Expired"; message = "Do not use this product.";
  } else if (!x.expiry) {
    verdict = "warn"; title = "Registered, expiry unclear";
    message = "Retake the photo so the expiry date shows.";
  }

  return {
    verdict, title, message,
    product: product?.name ?? x.productName ?? "Unknown",
    nafdacNo: x.nafdacNo ?? "Not found",
    expiry: x.expiry ?? "Not found",
  };
}

export function ingredientVerdict(items: IngredientItem[], allergies: string[]): IngredientResult {
  // Do not trust the AI alone for allergies: check in code too.
  const checked = items.map((i) =>
    allergies.some((a) => i.name.toLowerCase().includes(a.toLowerCase()))
      ? { ...i, flag: "bad" as Flag, note: "Your allergy" }
      : i
  );
  const bad = checked.filter((i) => i.flag === "bad");
  const warn = checked.some((i) => i.flag === "warn");
  const verdict: Flag = bad.length ? "bad" : warn ? "warn" : "ok";
  return {
    verdict,
    title: bad.length ? "Not safe for you" : warn ? "Use with caution" : "Looks fine for you",
    message: bad.length
      ? `Contains ${bad.map((i) => i.name.toLowerCase()).join(", ")}, which matches your allergy.`
      : warn ? "No allergy match, but some ingredients are worth knowing about."
      : "No allergy match and nothing of concern found.",
    ingredients: checked,
  };
}
```

**`app/api/scan/route.ts`**

```ts
import { NextResponse } from "next/server";
import { askAI, SCAN_PROMPT, SCAN_MOCK, parseJson } from "@/lib/ai";
import { scanVerdict } from "@/lib/verdict";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("image") as File | null;
    if (!file) return NextResponse.json({ error: "No image sent" }, { status: 400 });

    const imageBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const raw = await askAI({ prompt: SCAN_PROMPT, imageBase64, mimeType: file.type || "image/jpeg", mock: SCAN_MOCK });
    const data = parseJson<{ productName: string | null; nafdacNo: string | null; expiry: string | null }>(raw);
    return NextResponse.json(scanVerdict(data));
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not read the photo. Try again with better light." }, { status: 500 });
  }
}
```

**`app/api/ingredients/route.ts`**

```ts
import { NextResponse } from "next/server";
import { askAI, INGREDIENT_PROMPT, INGREDIENT_MOCK, parseJson } from "@/lib/ai";
import { ingredientVerdict } from "@/lib/verdict";
import type { IngredientItem } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("image") as File | null;
    const allergies: string[] = JSON.parse((form.get("allergies") as string) || "[]");
    if (!file) return NextResponse.json({ error: "No image sent" }, { status: 400 });

    const imageBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const raw = await askAI({
      prompt: INGREDIENT_PROMPT(allergies),
      imageBase64, mimeType: file.type || "image/jpeg", mock: INGREDIENT_MOCK,
    });
    const { ingredients } = parseJson<{ ingredients: IngredientItem[] }>(raw);
    return NextResponse.json(ingredientVerdict(ingredients, allergies));
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not read the label. Try again." }, { status: 500 });
  }
}
```

---

### AI engineer (integration with the organizer's API)

I could not find public documentation for the organizer's API, so **use their guidelines for the exact URL, headers, and request format**. The code below is built so that only one function (`callOrganizerAPI`) needs to change.

| Time | Step |
|---|---|
| 10:30 | Read the organizer's guidelines. Get the API key and endpoint. Note: does the API accept **images**? What is the model name? What does the response look like? |
| 11:00 | Make **one** working call from a small script or the route (send "hello", print the answer). Do not move on until this works. |
| 11:30 | Fill in `callOrganizerAPI` in `lib/ai.ts`. Tell the backend engineer when it works. |
| 12:00 | Test `SCAN_PROMPT` on 5 to 10 real photos of packs. Check: does it return valid JSON? Is the NAFDAC number correct? |
| 1:00 | Test `INGREDIENT_PROMPT` on 5 real labels. Add allergies like "peanut" and "milk". |
| 1:45 | Fix failure cases: blurry photo, no NAFDAC number, ingredients in a curved label. Improve the prompts. |
| 2:15 | Run all three demo products 3 times each. The answers must be the same every time. If not, tighten the prompt. |
| 3:00 | Prepare the answer to "how accurate is it?" and rehearse the demo. |

**If the organizer's API cannot read images**, extract the text first with a free OCR library (for example `tesseract.js` in the API route), then send only the **text** to the AI. Tell the team right away if this is the case, because it changes the plan.

**`lib/ai.ts`**

```ts
type AskArgs = { prompt: string; imageBase64?: string; mimeType?: string; mock?: string };

export async function askAI({ prompt, imageBase64, mimeType, mock }: AskArgs): Promise<string> {
  if (process.env.AI_MOCK === "true" && mock) return mock;
  return callOrganizerAPI({ prompt, imageBase64, mimeType });
}

// ===========================================================
// AI ENGINEER: fill this in using the organizer's guidelines.
// It must return the model's reply as a plain string.
// ===========================================================
async function callOrganizerAPI(args: { prompt: string; imageBase64?: string; mimeType?: string }): Promise<string> {
  const res = await fetch(process.env.AI_API_URL!, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.AI_API_KEY}`, // change if the organizer uses a different header
    },
    body: JSON.stringify({
      // TODO: replace with the organizer's request format (model name, messages, image field, etc.)
    }),
  });
  if (!res.ok) throw new Error(`AI API error ${res.status}`);
  const data = await res.json();
  // TODO: return the text from the organizer's response format
  return "";
}

// The model sometimes wraps JSON in ```json fences. This removes them.
export function parseJson<T>(raw: string): T {
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean) as T;
}

export const SCAN_PROMPT = `You are reading a photo of a product package sold in Nigeria.
Find these three things and reply with ONLY valid JSON, no other text:
{"productName": string or null, "nafdacNo": string or null, "expiry": string or null}
Rules:
- nafdacNo is the NAFDAC registration number, like "A4-1234" or "01-1234". Copy it exactly. If you cannot read it clearly, use null.
- expiry is the expiry or "EXP" date written as "MM/YYYY". If only a year is shown, use null.
- Never guess. If something is unclear or missing, use null.`;

export const INGREDIENT_PROMPT = (allergies: string[]) => `You are reading a photo of a product ingredient list.
The user is allergic to: ${allergies.length ? allergies.join(", ") : "nothing listed"}.
Reply with ONLY valid JSON, no other text:
{"ingredients": [{"name": string, "flag": "ok" | "warn" | "bad", "note": string}]}
Rules:
- List every ingredient you can read, using the name as printed.
- flag "bad" only if it matches or contains one of the user's allergies. note: "Your allergy".
- flag "warn" for common allergens the user did not list, or additives worth knowing about (for example preservatives, high fat or high sugar). note: a short reason, 3 words or fewer.
- flag "ok" for everything else. note: "OK".
- Never guess. If you cannot read the list, return {"ingredients": []}.`;

// Fake answers used when AI_MOCK=true
export const SCAN_MOCK = JSON.stringify({ productName: "Paracetamol 500mg", nafdacNo: "A4-1234", expiry: "03/2027" });
export const INGREDIENT_MOCK = JSON.stringify({
  ingredients: [
    { name: "Wheat flour", flag: "ok", note: "OK" },
    { name: "Peanut oil", flag: "warn", note: "Common allergen" },
    { name: "Sodium benzoate", flag: "warn", note: "Preservative" },
    { name: "Sugar", flag: "ok", note: "OK" },
  ],
});
```

**Quick test without the frontend** (run when the dev server is up):

```bash
curl -F "image=@pack.jpg" http://localhost:3000/api/scan
curl -F "image=@label.jpg" -F 'allergies=["peanut"]' http://localhost:3000/api/ingredients
```

---

## 8. Integration checkpoints

| Time | Checkpoint | Who |
|---|---|---|
| 11:30 | Mocked `/api/scan` returns data and the Scan page shows a verdict | Frontend + Backend |
| 12:30 | One real AI call works end to end | AI + Backend |
| 1:00 | Merge all branches to `main`. Scan and ingredient flows work with mocks | All |
| 2:00 | `AI_MOCK=false` and real photos work | All |
| 2:30 | Deployed on Vercel, tested on a phone | Backend + Frontend |
| 3:15 | **Code freeze.** Only fix crashes after this | All |

**Backup plan:** if the AI API fails during the demo, set `AI_MOCK=true` and demo with the mocked answers. Say honestly that it is the prototype data.

## 9. Demo plan (4 minutes)

1. **Problem (30 sec):** one sourced statistic and one story.
2. **Product check (60 sec):** scan a registered product (green), then an unknown one (red).
3. **Ingredient check (60 sec):** add "peanut" to the profile, scan a label, show the red warning.
4. **Continue the check (30 sec):** show the official NAFDAC and SON links.
5. **Business and next steps (60 sec):** see below.

## 10. Business model

- **Consumers:** free basic checks, paid plan for families with allergy profiles.
- **Businesses:** pharmacies and supermarkets pay for a "verified by Safecheck" check at the shelf.
- **Partnerships:** work with NAFDAC and SON for official data access and verified results.

## 11. Roadmap after the hackathon

1. Live barcode and QR scanning
2. Official data access from NAFDAC and SON
3. Company legitimacy check (name and address against CAC, NAFDAC, and SON records)
4. Fake packaging detection
5. Local-language and pidgin support
6. User accounts and history across devices

## 12. Known limitations

- The product list is tiny and hand-made
- AI can misread blurry, curved, or shiny packs
- Registration status is not proof of authenticity
- No official NAFDAC or SON data connection yet

## 13. Reference files from earlier in the project

`checkam-mobile-mockup.html` shows the design to copy. `checkam-app.html` is a working plain-HTML version with the same screens and logic, useful as a reference while building the Next.js pages. Neither is part of the Next.js app.
