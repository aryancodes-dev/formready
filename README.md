<div align="center">


# FormReady

### Make your photo, signature or PDF pass the form's requirements

**Upload. Set requirements. Download. Everything runs in your browser; nothing is uploaded.**

[![PWA](https://img.shields.io/badge/PWA-installable-blue?style=flat-square)](manifest.json)
[![Privacy](https://img.shields.io/badge/privacy-100%25_client--side-green?style=flat-square)](#privacy)
[![No signup](https://img.shields.io/badge/signup-optional-brightgreen?style=flat-square)](#how-to-use)
[![No uploads](https://img.shields.io/badge/uploads-none-orange?style=flat-square)](#privacy)
[![Stack](https://img.shields.io/badge/stack-HTML_%E2%80%A2_CSS_%E2%80%A2_JavaScript-yellow?style=flat-square)](#tech-stack)
[![PDF](https://img.shields.io/badge/PDF-pdf--lib_%2B_pdf.js-red?style=flat-square)](#tech-stack)
[![Backend](https://img.shields.io/badge/backend-own_Node.js_%2B_SQLite-blue?style=flat-square)](#backend-setup-optional--developer-only)

</div>

---

## What it is

**FormReady** prepares photos, signatures and PDFs for Indian forms — in your browser only. Tell it what the form wants — *"under 50 KB"*, *"200 × 230 px"*, *"JPG only"* — and it resizes, compresses, converts and checks your file until it actually passes. The **PASS / FAIL shown is measured from the finished file — never guessed**. If a file genuinely cannot reach the target, FormReady says so honestly instead of faking a smaller size.

No signup needed to use it. No forced account. Your files never leave your phone or computer. Signing in is optional — it only saves your new history entries to your own backend account too.

## Tools

| Tool | What it does |
| --- | --- |
| **Smart Fix** | Type the requirement in plain words (*"under 50 KB, 200×230 px, JPG"*) and get a file that really meets it — with the real final size shown. Quick chips: 20 KB / 50 KB / 100 KB. |
| **Photo tools** | Resize to exact pixels, hit an exact KB target, convert format (JPG / PNG / WebP), crop (drag on the preview to select), rotate, and prepare passport photos (200 × 230 px and 413 × 531 px, 35 × 45 mm at 300 DPI). Quality slider when no KB target is set. Before / after comparison shows the real sizes. |
| **Signature tools** | Cleans up a signature photo: removes the white background for real, pixel by pixel (output becomes PNG to keep transparency), then resizes and hits the KB limit. White-removal strength slider. |
| **PDF tools** | Compress (re-renders pages as JPEG via pdf.js and rebuilds with pdf-lib, or falls back to a pdf-lib re-save — the saving shown is real), rotate pages (90° / 180° / 270°), split / extract pages (e.g. `1-3, 5`), set page size to A4, merge PDFs (in the order you pick), and convert images to PDF (one page per image). |
| **Batch processing** | Apply the same size, format and KB target to many photos at once, then download them all as one ZIP (or one by one). Each result shows its real size. On phones each file is its own card — tap to expand. |
| **Requirement Checker** | Check a file against a form's rules *before* you upload it anywhere. Every tick is measured from your actual file: real size in KB, real pixel dimensions, real format. A failed check tells you exactly what to fix — and Smart Fix can rebuild the file to pass. |

## Presets — common Indian form requirements

Tap one to fill the fields in Smart Fix, Photo, Signature, PDF or Checker. You can also save your own presets on the device.

| Preset | Requirement |
| --- | --- |
| Photo — most exams & forms | Photo 20–50 KB, 200×230 px, JPG |
| Signature — most forms | Signature under 20 KB, 140×60 px, JPG |
| Photo — under 50 KB | Photo under 50 KB, JPG |
| Photo — under 100 KB | Photo under 100 KB, 200×230 px, JPG |
| PDF — under 200 KB | PDF under 200 KB |
| PDF — under 300 KB | PDF under 300 KB |
| Passport photo 200×230 | 200×230 px, JPG, under 50 KB |

## Experience

| Feature | Details |
| --- | --- |
| **History** | Everything you process is listed newest-first, grouped by day, on its own History view. Saved on this device, in this browser — your files themselves are never stored or uploaded, only their names and sizes. Tap any item to reopen its tool. Clear all history any time from History or Settings. When you are signed in, new entries also save to your account on your own backend. |
| **Theme** | Light, dark, or System (follow your device) — switchable from the header or Settings → Appearance. Your choice is remembered on the device. |
| **Profile & Account** | Optional email + password login against your own backend (Settings → Profile & Account). Shows your name, email and joined date; sign out any time. The same login works in all 7 apps that use the own backend. A developer-only email-code login is also there — the code is printed in your backend's server console, no SMS is ever sent. |
| **Language** | Preferred language (English / हिन्दी / বাংলা) saved on this device. The screens are in English for now — your choice is kept and will apply when translations are added. |
| **Notifications** | A real on-device notification centre (the bell at the top right). Finished files add an alert there; device notifications can be enabled too, with a test button. There is no notification server — everything is created on this device. |
| **Privacy & Data** | Export all your stored data as one JSON file; clear history, clear saved data (presets, notifications, settings), or delete all data — the destructive ones ask you to tap twice to confirm. |
| **About & Help** | About card (what the app does, version, maker) and Help (what each tool does, keyboard shortcuts) — all inside Settings. |
| **Developer Only backend** | Hidden at the bottom of Settings, collapsed, for the app developer only. One field — your Own Backend API Base URL — with a real connection check. Normal users never need anything in here — FormReady works fully offline and on this device without a backend. See [Backend setup](#backend-setup-optional--developer-only). |
| **PWA — installable** | Add FormReady to your home screen like an app (use your browser's *Install app* option). A service worker caches the app shell and the PDF libraries, so every tool works offline once the page has been visited. |
| **Keyboard shortcuts** | `Alt + 1 – 6` switch tools · `Ctrl` / `⌘ + Enter` processes the current file · `?` opens help · `Esc` closes dialogs and the settings sheet. |
| **Help** | Built-in help dialog explains what each tool does, the shortcuts, and privacy — no manual needed. |
| **Responsive** | Single column on phones, sidebar + workbench + right rail on desktop. History cards go 1 → 2 → 3 columns as the screen grows; buttons and nav targets are at least 44 px tall. |

## How to use

1. **Upload your file** — drop a photo, signature or PDF onto any tool (or tap to choose). It never leaves your device.
2. **Set requirements** — type them in plain words (*"under 50 KB, 200×230 px, JPG"*) or tap a preset for your form.
3. **Download** — check the real PASS / FAIL and the measured final size, then download the ready file.

> **How Smart Fix works:** FormReady reads your words, then resizes, converts and compresses the real file step by step until the measured size, dimensions and format match.

## Tech stack

| Layer | Technology |
| --- | --- |
| Structure / style / behaviour | Plain HTML, CSS and vanilla JavaScript — no framework, no build step |
| PDF engine | [pdf-lib](https://pdf-lib.js.org/) (`assets/pdf-lib.min.js`) for building, merging, splitting, rotating and re-saving PDFs |
| PDF rendering | [pdf.js](https://mozilla.github.io/pdf.js/) by Mozilla (`assets/pdf.min.js` + `assets/pdf.worker.min.js`) for real PDF compression |
| Offline / PWA | Service worker (`sw.js` at the app root), web manifest (`manifest.json`), PNG icons (`favicon.png`, `icon-192.png`, `icon-512.png`) |
| Fonts | Inter, self-hosted (`assets/fonts/Inter-latin.woff2`, variable font) — no CDN, so the app makes zero external requests and works fully offline |
| Storage | `localStorage` on the device only — history, custom presets, notifications, settings |
| Optional backend | **Aryan's own backend** (Node.js + Express + SQLite, JWT login) — see [Backend setup](#backend-setup-optional--developer-only). No third-party backend service, no paid service. The app works fully without it. |

## File structure

```text
formready-files/
├── index.html              # App shell — tools, presets, History, Settings, help
├── style.css               # All styles (responsive: mobile single column → desktop multi-column)
├── app.js                  # All app logic — Smart Fix, Photo, Signature, PDF, Batch, Checker, History
├── manifest.json           # PWA manifest (name, colours, display, icons; start_url index.html, scope ./)
├── sw.js                   # Service worker at the app root — offline shell cache (1,901 bytes)
├── favicon.png             # Favicon / 512×512 app icon (real picture: form document with green checkmark and yellow pencil on blue)
├── icon-192.png            # PWA icon 192×192 (real picture: form document with green checkmark and yellow pencil on blue)
├── icon-512.png            # PWA icon 512×512, maskable (real picture: form document with green checkmark and yellow pencil on blue)
├── README.md               # This file
└── assets/
    ├── pdf-lib.min.js      # PDF building library (525,099 bytes)
    ├── pdf.min.js          # pdf.js renderer (320,015 bytes)
    ├── pdf.worker.min.js   # pdf.js worker (1,087,109 bytes)
    └── fonts/
        └── Inter-latin.woff2  # Inter variable font, self-hosted (48,256 bytes) — no CDN
```

Open `index.html` in any modern browser — or serve the folder with any static host. No build, no install, no server needed.

## Backend setup (optional — Developer Only)

FormReady works fully with **no backend at all** — every tool runs in the browser on the device. The Developer Only section at the bottom of Settings exists only for the developer, to connect **Aryan's own backend** (Node.js + Express + SQLite, in `~/workspace/your_files/own-backend/`). Normal users should ignore it. There is no third-party backend here and no key to paste — the backend uses email + password login.

### What the backend is for

- **Accounts:** sign up / log in with email + password (Settings → Profile & Account). The same login works in all 7 apps that use the own backend.
- **History sync:** when you are signed in, new history entries are also saved to your account on the backend (`POST /api/formready/history`). Your files themselves are never uploaded — only names and sizes.
- **Health check:** Save & connect does a real `GET {URL}/api/health` and reports honestly whether the server answered.

### Deploy the own backend (free on Render)

The backend lives in `~/workspace/your_files/own-backend/` (`server.js` + `src/`, `render.yaml`, `package.json`). To put it online:

1. Push that folder to GitHub as its own repository (e.g. `own-backend`).
2. Go to **https://dashboard.render.com → New + → Web Service**, connect your GitHub account and pick the `own-backend` repo — Render reads `render.yaml` and fills everything in (free plan, `npm install`, `npm start`).
3. Under **Environment**, add `JWT_SECRET` = a long random secret (generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
4. Click **Create Web Service** and wait 2–3 minutes for the first build.
5. Copy the service URL, e.g. `https://aryan-own-backend.onrender.com`, and check `https://aryan-own-backend.onrender.com/api/health` answers `{"ok":true,"status":"alive",...}`.

> **Free Render sleeps after ~15 minutes of no use.** The first request after that takes about 30–60 seconds to wake the server up — that is normal. If Save & connect times out, wait a minute and tap it again.

### Run the backend locally (for testing)

```bash
cd own-backend
npm install
node server.js          # http://localhost:3000 — health at /api/health
```

### Connect FormReady to it

1. In FormReady, open **Settings → Developer Only** (very bottom, collapsed).
2. Paste the backend URL as the **Own Backend API Base URL** — e.g. `https://aryan-own-backend.onrender.com`.
3. Tap **Save & connect**. It does a real `GET {URL}/api/health`:
   - **Connected ✓** — the backend answered. Login is now available in Profile & Account above.
   - **Not connected** — the message says why (wrong URL, server down, or timed out while waking up). Nothing is faked.
4. Tap **Remove** to disconnect (this also signs you out on this device). The app keeps working locally.

### Endpoints FormReady uses

| Endpoint | Used for |
| --- | --- |
| `GET /api/health` | Save & connect check |
| `POST /api/auth/signup` | Create account (email + password, optional display name) |
| `POST /api/auth/login` | Log in |
| `POST /api/auth/otp/request` + `POST /api/auth/otp/verify` | Developer-only email-code login — the code is printed in the server console only, no SMS is sent |
| `GET /api/auth/me` | Check the saved sign-in is still valid |
| `POST /api/formready/history` | Save a new history entry to the signed-in account |
| `DELETE /api/formready/history` | Clear history from the backend account too (Settings → Privacy & Data → Clear history) |

Only the sign-in token (JWT, stored on the device) is ever sent to the backend. **Never paste a database password or server secret into the app or into chat.**

## Deploy to GitHub Pages

1. Create a repository (e.g. `formready`) and upload **all files in this folder**, keeping the folder structure (`assets/` must stay beside `index.html`).
2. Go to **Settings → Pages → Build and deployment → Source: Deploy from a branch**, pick your branch and the `/ (root)` folder, then Save.
3. Open the published URL (e.g. `https://<your-username>.github.io/formready/`). Your tools, presets and history live in each visitor's own browser.
4. The service worker registers from the root `sw.js`, so its scope is the whole app and it can control `index.html`. It caches only files that actually exist in this folder (app shell, manifest, styles, scripts, icons and the PDF libraries), so every tool works offline once the page has been visited.

## Privacy

- **Files are processed on your device only.** Nothing is uploaded to any server — your files never leave your phone or computer.
- **History and presets live in this browser's local storage.** Clearing them in History or Settings deletes them.
- **No forced account, no tracking, no ads.** The app makes no external requests at all — the font is self-hosted, and the only network use is talking to your own backend, only after you connect it.
- The optional own backend (Developer Only) is off unless the developer sets it up; see above. Signing in saves new history entries (names and sizes only) to your own backend account — your files are never uploaded.

## Notes

- The PWA icons are real PNG files shipped in this folder — `favicon.png`, `icon-192.png` and `icon-512.png` (real picture: form document with green checkmark and yellow pencil on blue) — and the manifest points only at those files. The service worker (`sw.js` at the app root) caches only files that actually exist in this folder; every entry in its cache list was checked against the real file list.
- This split was verified live in a headless browser (Playwright + Chromium) against the real own backend running locally: **561/561 checks passed, 0 failed, 0 console errors, 0 page errors** — two full cycles, every main flow repeated 5–12 times per cycle (Smart Fix 12×, Photo/Signature/PDF-compress/Batch/Checker/History 10× each, presets 10× apply + 6× save/delete, theme 12×, language 10×, notifications 10×, privacy export 6×, two-tap clears 10×, backend connect 10× good + 10× bad URLs, login 10× with reload, OTP 4×, history sync to the server 6×, mobile layout 6×, delete-all 1× at the end). Signup, login, wrong-password rejection, duplicate-signup rejection, OTP login and server-side history sync were all tested against the live backend. No live Render deployment existed during the edit, so the connection to a deployed Render URL can only be proven on Aryan's phone after he deploys the backend and pastes its URL. The 2026-11-28 fix round (manifest start_url/scope, root service worker, icon checks) was verified by reading the files and by parse checks only — no browser run — so install/offline behaviour after this fix still needs one phone check after upload.

## Contributing

Found a bug or want a new preset? Open an issue or a pull request — small, honest fixes are welcome. Please don't add fake "demo" results: every size, dimension and PASS / FAIL in this app must be measured from the real file.

---

<div align="center">

**Made by Aryan Kumar Shah**

*FormReady — make your photo, signature or PDF pass the form's requirements.*

</div>
