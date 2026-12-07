# OUR MEMORIES

A private memory journal with an interactive map, timeline, photo gallery, favorites, future-place list, and editable settings.

## Important implementation note

This project includes a working **local demo mode** that saves data in the current browser's `localStorage`. It is useful for trying the interface, but it is **not private cloud storage** and does not sync between devices.

Supabase authentication and a privacy-focused SQL schema are included as the production backend foundation. The current UI does not yet wire every CRUD/photo operation to Supabase: before using real personal memories with another person, complete the couple onboarding and cloud repository integration described below. Do not treat the local demo as a secure private application.

## Publish with a normal GitHub Pages link

1. Create a GitHub repository named **our-memories**.
2. Upload all files and folders from this project to the repository root (keep `.github/workflows/deploy.yml`).
3. In GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Open the **Actions** tab and wait for the **Deploy OUR MEMORIES to GitHub Pages** workflow to finish successfully.
5. Your public website will be available at `https://YOUR-USERNAME.github.io/our-memories/`. Replace `YOUR-USERNAME` with your GitHub username.

After future pushes to the `main` branch, GitHub will rebuild and publish the site automatically. This static deployment uses the browser's localStorage demo mode. Data is saved separately in each visitor's browser and does not sync between people or devices. Do not enter private information until cloud storage and access controls are fully connected.

## Requirements

- Node.js 20+
- npm
- A Supabase project (optional for local demo; required for accounts/cloud data)

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

To check the production build:

```bash
npm run build
npm run preview
```

## Supabase setup

1. Create a project at [Supabase](https://supabase.com/).
2. Open **Project Settings → API** and copy the Project URL and `anon` / publishable key.
3. Put them in `.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

4. Open **SQL Editor** and run `supabase/schema.sql`.
5. In **Storage**, create a bucket named `memory-photos` and make it **private**.
6. Configure the allowed redirect URLs in **Authentication → URL Configuration**.
7. Create an account from the Settings page and confirm the email if confirmation is enabled.

Never use the Supabase `service_role` key in frontend code. Only the anon/publishable key belongs in a Vite client, protected by RLS.

### Shared couple collection

The schema supports a couple workspace and member access. The first signed-in user must create a `couples` row, add their own `couple_members` row with role `owner`, and invite the second person's authenticated UUID by inserting a `couple_members` row. Only members of that couple can access its records through the policies.

The frontend's authentication form is connected, but the full couple creation/invitation and cloud CRUD flows still need to be connected before production use. The local demo currently provides the complete interactive experience without cloud sync.

## Features included

- Cinematic intro screen
- Responsive dashboard and mobile navigation
- Leaflet map with OpenStreetMap tiles and actual latitude/longitude markers
- Memory list, detail panel, categories, favorite toggle
- Add/edit/delete memory form with validation and coordinate picker map
- Multiple image previews and removal (local demo uses browser data URLs)
- Chronological timeline
- Masonry-style gallery and image viewer
- Favorites collection
- Future destinations list
- Random memory button
- Configurable relationship date and live day counter
- Settings and Supabase email/password authentication UI
- Local demo data explicitly labeled as samples

## First real memories

1. Open the app and choose **Begin Our Journey**.
2. Select **Add a memory**.
3. Enter a title, date and city.
4. Enter the place/address and select the exact point on the map (or type coordinates).
5. Add a description, personal note, category and photographs.
6. Save. The memory appears in the map index, timeline and gallery.
7. Edit or delete it from its detail panel.

The two initial entries are clearly marked sample content. Edit or delete them before entering actual memories.

## Deployment

You can deploy the Vite frontend to Vercel, Netlify, Cloudflare Pages, or any static host.

Build command: `npm run build`  
Output directory: `dist`

Add the two Vite environment variables in the hosting provider's environment settings. Add the deployed URL to Supabase Auth redirect URLs. Keep the Storage bucket private and test RLS with two separate accounts before adding real photos.

## Current limitations to address before production

- Complete Supabase couple creation/invitation and data repository integration.
- Upload images to the private Storage bucket rather than storing data URLs.
- Add a signed-URL image loader for private photographs.
- Test RLS with owner, invited partner, and unrelated third-party accounts.
- Configure backup/retention and account recovery policies.
- Add server-side rate limits and abuse protection where needed.

The UI deliberately does not pretend those backend features are complete.
