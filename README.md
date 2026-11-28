# Safecheck

**Check it before you buy it.**

**Safecheck** is a responsive consumer safety web application that helps Nigerian shoppers verify medicines, packaged food, beverages, and cosmetics in seconds. It combines **Gemma 4 Multimodal Vision** (`@google/genai`) with **real-time regulatory lookups** against the official **NAFDAC Greenbook** (`greenbook.nafdac.gov.ng`), **OpenFDA**, and **OpenFoodFacts**.

---

## Key Features

1. **Product Registration & Expiry Verification (`/scan`)**
   - **Gemma 4 Photo Scan:** Snap or upload a photo of a product package. **Gemma 4** (`gemma-4-31b-it`) reads the product name, NAFDAC Registration Number (NRN), and expiry date (`MM/YYYY`) directly from the image.
   - **Live Official NAFDAC Greenbook Query:** Cross-checks the extracted or manually entered NAFDAC number and product name in real time against 9,200+ official records on `greenbook.nafdac.gov.ng`.
   - **International Regulatory Cross-Check:** Automatically checks **OpenFDA** (for imported/reference pharmaceuticals) and **OpenFoodFacts** (for packaged foods and beverages) when an item isn't in NAFDAC's pharmaceutical Greenbook.
   - **Clear Traffic-Light Verdict:** Displays an immediate **Green (`ok`)**, **Amber (`warn`)**, or **Red (`bad`)** safety verdict along with the full official NAFDAC dossier (registered applicant, active ingredients, dosage form, strength, approval date, license validity, and official SmPC PDF link).

2. **Ingredient & Allergy Scanner (`/ingredients`)**
   - **Gemma 4 Label Vision:** Reads dense back-of-pack ingredient lists directly from a photo using **Gemma 4** via `@google/genai`.
   - **Official Composition Lookup:** Pulls registered active ingredients and compositions directly from the live **NAFDAC Greenbook** or **OpenFoodFacts** by product name or NAFDAC number.
   - **Paste / Manual Check:** Screen any comma-separated ingredient list.
   - **Deterministic Allergy & Additive Screening:** Flags any ingredient matching the user's saved allergy profile (`bad`) as well as common allergens and notable additives like preservatives, sulfites, artificial dyes, and sweeteners (`warn`).

3. **Personal Allergy Profile (`/profile`)**
   - Save personal or family allergies once (e.g., *Peanuts*, *Lactose*, *Penicillin*, *Sulfites*, *Gluten*, *Soy*).
   - Automatically applied across every ingredient scan and official composition lookup.

4. **Verification History (`/history`)**
   - Stores recent product and ingredient checks locally on the device for quick reference while shopping.

5. **Direct Official Verification Links**
   - One-click access to the [NAFDAC Greenbook](https://greenbook.nafdac.gov.ng/), [NAFDAC Portal](https://nafdac.gov.ng/), [SON MANCAP Directory](https://son.gov.ng/mancapservice/), and [NAFDAC Fake Product Reporting](https://greenbook.nafdac.gov.ng/report/sf).

---

## Tech Stack

- **Framework:** Next.js 14 (App Router, TypeScript)
- **Styling:** Tailwind CSS
- **AI Vision & OCR:** Google **Gemma 4** (`gemma-4-31b-it`) via the official [`@google/genai`](https://www.npmjs.com/package/@google/genai) SDK
- **Live Regulatory Data Sources:**
  - Official **NAFDAC Greenbook** (`https://greenbook.nafdac.gov.ng/`)
  - **OpenFDA** Drug Label API (`https://api.fda.gov/drug/label.json`)
  - **OpenFoodFacts** API (`https://world.openfoodfacts.org/`)

---

## Project Structure

```text
safecheck/
├── app/
│   ├── layout.tsx                 # Responsive shell, TopNav, footer & BottomNav
│   ├── page.tsx                   # Home dashboard, quick actions, allergy summary & recent checks
│   ├── scan/page.tsx              # Official NAFDAC Greenbook lookup, directory search & Gemma 4 photo scan
│   ├── ingredients/page.tsx       # Official composition lookup, Gemma 4 label scan & manual ingredient check
│   ├── profile/page.tsx           # Personal allergy profile manager
│   ├── history/page.tsx           # Past product & ingredient check history
│   └── api/
│       ├── scan/route.ts          # GET live NAFDAC search & POST Gemma 4 product verification
│       └── ingredients/route.ts   # POST Gemma 4 ingredient vision & official composition check
├── components/
│   ├── BottomNav.tsx              # Desktop top bar + mobile bottom navigation
│   ├── PhotoPicker.tsx            # Camera capture & image upload with client-side resizing
│   ├── VerdictCard.tsx            # Traffic-light (Green / Amber / Red) verdict banner
│   ├── IngredientRow.tsx          # Individual ingredient status badge
│   └── OfficialLinks.tsx          # Official NAFDAC & SON verification resources
├── lib/
│   ├── ai.ts                      # Gemma 4 vision integration using @google/genai
│   ├── products.ts                # Live NAFDAC Greenbook, OpenFDA & OpenFoodFacts clients
│   ├── verdict.ts                 # Expiry, registration & deterministic allergen evaluation logic
│   ├── storage.ts                 # localStorage helpers for allergies, history & image shrinking
│   └── types.ts                   # Shared TypeScript interfaces
└── .env.local                     # GEMINI_API_KEY configuration (not committed)
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root with your Google Gemini / AI Studio API key:

```env
GEMINI_API_KEY=your_google_api_key_here
```

> **Note:** Make sure there are no extra leading characters, spaces, or quotes around your API key, and restart `npm run dev` whenever you edit `.env.local`.

### 3. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Important Consumer Disclaimer

Safecheck is a **first-line consumer screening tool** and does not replace NAFDAC or SON:
- A registration number printed on a package cannot by itself prove a physical pack was not copied by counterfeiters.
- Always inspect physical packaging security features and use the official NAFDAC and SON links provided in the app to complete verification or report suspicious products.
