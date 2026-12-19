<div align="center">

# Cupboard & Crumb — Cozy Recipe Saver

**A warm, cafe-inspired recipe management web application built for home cooks to organize, cook, scale, and share their favorite dishes.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-cupboard--crumb.ai.studio-9C5728?style=for-the-badge)](https://cupboard-crumb.ai.studio/)
[![React](https://img.shields.io/badge/React-19-2A1E16?style=for-the-badge&logo=react&logoColor=FBF7F1)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=2A1E16)](https://firebase.google.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)

<br />

[Live Website](https://cupboard-crumb.ai.studio/) · [Features](#-features) · [Screenshots](#-screenshots) · [Tech Stack](#-technologies-used) · [Getting Started](#-installation--local-setup) · [Future Improvements](#-future-improvements)

</div>

---

## Project Introduction

**Cupboard & Crumb** is a full-stack recipe management application designed with a calm, editorial cafe aesthetic — pairing cream, warm beige, roasted coffee brown, and caramel accents with high-resolution food photography and expressive serif typography (`Fraunces` & `Plus Jakarta Sans`).

Whether browsing as a guest with instant browser storage or signing in for private, real-time cloud synchronization via Firebase, users can keep their personal recipes organized, track cooking progress step by step, scale ingredient quantities on the fly, build a market shopping list, and share clean read-only recipe links with friends and family.

This project demonstrates end-to-end modern frontend engineering, client-side state and offline persistence, real-time NoSQL database integration, strict Firestore security rule design, authentication workflows, and responsive UI craftsmanship.

---

## Live Website

**Explore the live app:** [https://cupboard-crumb.ai.studio/](https://cupboard-crumb.ai.studio/)

---

## Features

### Authentication & User Profiles
- **Email/Password Sign In, Sign Up & Password Reset** with client-side validation and friendly Firebase Auth error handling
- **Google Sign-In** popup flow with persistent local browser sessions
- **Email Verification Banner** (`Resend email` & `I've verified`) that lets new accounts keep saving safely locally until verified
- **Guest Mode** with full CRUD persistence in `localStorage` and one-click migration to cloud storage (recipes, shelves, and market items) after signing in
- **User Profile Modal** displaying saved recipes, favourites, total times cooked, shared link count, verification status, editable kitchen display name, preferred measurement units (`US` / `Metric`), and secure sign-out

### Recipe Management & Home Dashboard
- **Dashboard Overview** with 4 live KPI cards (total recipes, favourites, average prep + cook time, times cooked) and an interactive meal category breakdown bar
- **Complete CRUD Operations** — create, view, edit, and delete recipes with inline confirmation (also cleans up linked shared copies and uploaded browser images)
- **Rich Photo Support** — drag-and-drop or browse image uploads (compressed via HTML5 Canvas and stored in IndexedDB), curated cafe photography presets, `https://` image URLs, and warm typographic fallback cards
- **Quick-Paste Ingredient Parser** and reorderable cooking instructions
- **Kitchen Shelves (Notebooks)** to group dishes into color-coded collections
- **Market List (Grocery Tracker)** with duplicate-aware one-click import of unchecked recipe ingredients

### Cooking Experience & Discovery
- **Full-Page Recipe View** with deep-linked URL hashes (`#recipe=<id>`) that survive page refreshes
- **Live Serving Scaler** (`−` / `+` and `½×`, `1×`, `2×`) supporting Unicode fractions (`¼`, `½`, `¾`, `⅓`, `⅔`, `⅛`), mixed numbers, and decimals
- **Interactive Checklists & Progress Bar** for ingredients and step-by-step instructions
- **Built-in Kitchen Timer** with presets, custom minutes, pause/resume/reset, and a subtle Web Audio chime
- **Print-Friendly Stylesheet** for clean printed recipe cards
- **Search, Filter & Sort** across recipe titles, descriptions, sources, and ingredients; category tabs (`All`, `Breakfast`, `Lunch`, `Dinner`, `Snacks`, `Desserts`); and sorting (`Newest`, `Quickest`, `Most cooked`, `A to Z`)

### Favourites & Recipe Sharing
- **Dedicated Favourites Section** synchronized with heart toggles on both recipe cards and detail pages
- **Shareable Recipe Links** — verified cloud users generate short, unguessable read-only `/sharedRecipes/{shareId}` links with update and revoke controls; guests get self-contained URL-encoded links
- **Read-Only Shared Recipe View** accessible without signing in, complete with serving scaling, checklists, copy link, print, and a **Save copy** action

### Database Security & Reliability
- **Private-by-Default Firestore Rules** enforcing strict schema validation, owner-only reads/lists/writes under `/users/{userId}/...`, zero PII in database documents, and server-verified timestamps
- **Safe Public-by-Link Sharing** where `/sharedRecipes/{shareId}` allows single-document `get` by exact ID while blocking collection listing/scraping by non-owners
- **Responsive Design** crafted for mobile (thumb-friendly bottom navigation bar), tablet, and desktop viewports

---

## Technologies Used

| Layer | Technology |
| :--- | :--- |
| **Frontend Framework** | React 19, TypeScript 7 |
| **Build Tool & Dev Server** | Vite 8 |
| **Styling & Design System** | Tailwind CSS v4, custom warm cafe palette, `Fraunces` & `Plus Jakarta Sans` |
| **Icons** | Lucide React |
| **Authentication** | Firebase Authentication (Email/Password & Google Sign-In) |
| **Database & Persistence** | Cloud Firestore (real-time listeners + hardened security rules), IndexedDB (compressed photo uploads), `localStorage` (guest mode) |
| **Media & Browser APIs** | HTML5 Canvas API (image compression), Web Audio API (timer chime), Clipboard API, CSS `@media print` |

---

## Screenshots

<p align="center">
  <img src="src/assets/images/hero_cafe_table_1797678653971.jpg" alt="Cupboard & Crumb warm cafe aesthetic hero photography" width="100%" />
</p>

| Breakfast & Baking | Cozy Mains | Desserts & Treats |
| :---: | :---: | :---: |
| <img src="src/assets/images/recipe_cinnamon_brioche_1797678654385.jpg" alt="Cinnamon Brioche" width="260" /> | <img src="src/assets/images/recipe_mushroom_pasta_1797678655660.jpg" alt="Creamy Mushroom Pasta" width="260" /> | <img src="src/assets/images/recipe_cafe_tiramisu_1797678656455.jpg" alt="Cafe Tiramisu" width="260" /> |
| <img src="src/assets/images/recipe_lemon_loaf_1797678655262.jpg" alt="Lemon Loaf" width="260" /> | <img src="src/assets/images/recipe_tomato_galette_1797678655091.jpg" alt="Heirloom Tomato Galette" width="260" /> | *Add full app UI screenshots here (e.g., `docs/screenshots/dashboard.png`)* |

> **Tip:** To showcase full interface captures in your portfolio, add PNG screenshots of the Home Dashboard, Recipe Detail Page, Editor Modal, and Mobile View under `docs/screenshots/` and link them above.

---

## Project Structure

```text
├── firebase-blueprint.json   # Data schema blueprint for Firestore collections
├── firestore.rules           # Hardened role-free owner & link-sharing security rules
├── index.html                # HTML entry point & Google Fonts
├── src/
│   ├── assets/images/        # Curated cafe hero and recipe photography
│   ├── components/           # Modular UI components (Header, DashboardStats,
│   │                         # RecipeCard, RecipeDetailView, RecipeEditorModal,
│   │                         # AuthModal, ProfileModal, ShareRecipeModal,
│   │                         # SharedRecipeView, NotebooksView, GroceriesView)
│   ├── data/starterRecipes.ts
│   ├── lib/
│   │   ├── firebase.ts       # Firebase app, Auth persistence, Firestore helpers
│   │   ├── imageStore.ts     # Canvas compression + IndexedDB image persistence
│   │   ├── scaling.ts        # Validation limits & fraction-aware ingredient scaling
│   │   └── share.ts          # Cloud share IDs, encoded local share links, clipboard
│   ├── types/recipe.ts       # Shared TypeScript interfaces & category helpers
│   ├── App.tsx               # App state, routing, auth/sync orchestration
│   ├── index.css             # Tailwind v4 theme tokens & print styles
│   └── main.tsx              # React entry point
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Installation

### Prerequisites
- **Node.js** `18+` (recommended: `20+`)
- **npm** `9+`
- A **Firebase project** with **Cloud Firestore** and **Authentication** enabled (optional if browsing in Guest mode)

### Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/<your-username>/<your-repo-name>.git
   cd <your-repo-name>
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment / Firebase**
   - Review `.env.example` for reference environment variables.
   - Replace `firebase-applet-config.json` with your own Firebase Web App configuration if deploying to your own project.
   - In the Firebase Console:
     - Enable **Google** and **Email/Password** under **Authentication → Sign-in method**
     - Add your local/production hostname under **Authentication → Settings → Authorized domains**
     - Deploy `firestore.rules` to your Firestore database

---

## How to Run Locally

Start the development server on port `3000`:

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite dev server on `http://localhost:3000` |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Removes build output artifacts |

---

## Future Improvements

- **Cross-Device Image Sync** via Firebase Cloud Storage so uploaded dish photos follow users across phones and laptops
- **Automatic Unit Conversion** between US (cups/oz/tbsp) and Metric (g/ml/kg) using the saved profile preference
- **Weekly Meal Planner** with drag-and-drop scheduling that automatically feeds into the Market List
- **Tagging & Dietary Filters** (e.g., Vegetarian, Gluten-Free, Dairy-Free, Quick Weeknight)
- **Recipe Import** from structured JSON-LD recipe URLs
- **Offline PWA Support** with a service worker and installable home-screen manifest
- **Automated Testing Suite** with Vitest, React Testing Library, and Firebase Rules unit tests

---

## Security Note

This project follows owner-scoped Firestore access rules (`firestore.rules`) with strict field validation, server-side timestamps, and zero hardcoded secret API keys. If you fork or deploy this project publicly, always review and verify your Firebase security rules and authorized domains before opening it to a wide audience.

---

<div align="center">

Made for slow mornings, warm kitchens, and well-worn recipes.

</div>
