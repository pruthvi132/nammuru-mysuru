<div align="center">

# Nammuru Mysuru · ನಮ್ಮೂರು ಮೈಸೂರು

### Walk the palace city. Meet the people who build it.

*Nammuru* is Kannada for "our town".

A stylised 3D Mysuru you walk through in the browser. Every character is a real designer or builder. Find them around the Palace and in Gokulam, see what they're building, and say hi.

![Palace Road at night, Sunday 7 PM: Amba Vilas lit up with bulbs at the end of the street](docs/mysuru/palace-lit.jpg)

</div>

Built on [People of City](FOUNDATION.md), the open foundation behind People of Bengaluru (AGPL-3.0). The engine, the people and the social layer are theirs; the city is Mysuru.

## The city

**Palace Quarter (Devaraja Mohalla)**, the first district:

- **Amba Vilas, at the end of Palace Road.** Grey granite, pink marble domes, the gilded central tower, behind the fort wall and its gate, across an open maidan.
- **The Sunday illumination.** The city runs on Mysuru's real clock. From 7 to 8 PM on Sundays the palace lights up, bulb by bulb, like the real one, and the HUD tells you to look down Palace Road.
- **Dodda Gadiyara**, the clock tower in Town Hall Gardens. Its hands keep Mysuru time.
- **Sayyaji Rao Road:** Iyengar's Bakery, Mysore Silk House, a sandalwood and agarbatti shop, Mysore Pak Stores, and the Aramane Tiffin Room on the corner.
- **A flower and kumkum stall**, a corner of Devaraja Market: cones of kumkum and turmeric, marigolds, jasmine.
- **A tonga** waiting on Palace Road.
- **The 201 to Chamundi Hill** at the city bus stop.
- **On the horizon:** Chamundi Hill with the temple gopura on top, and St Philomena's twin spires.
- **College road.** Maharaja's College, Mysore Medical College and Maharani's College line Palace Road; CAVA (the Chamarajendra Academy of Visual Arts) is on Sayyaji Rao Road. Each has its name board out front, in Kannada and English.
- **The college signpost** at Sayyaji Rao Circle points to the rest: University of Mysore, SJCE · JSS STU, NIE, VVCE, JSS Medical College, St Philomena's, Yuvaraja's, AIISH, SDMIMD, Amrita Mysuru.

**Gokulam (3rd Stage)**, through the portal: 4th Cross is the engineering colleges' road, with VVCE (which really is in Gokulam 3rd Stage), SJCE and NIE. Also Banyan Brew, the Shala House (yoga at 6, co-working from 9), Hotel Annapoorna, an elaneeru stand, independent houses, and the mural wall: *MADE IN MYSURU · ನಿಧಾನವೇ ಪ್ರಧಾನ*.

**Coming soon** in the portal: Vijayanagar, Manasagangotri (the University of Mysore campus), Chamundi Hill.

<table>
<tr>
<td><img src="docs/mysuru/palace-road-day.jpg" alt="Palace Road by day, the palace and fort gate at the end"></td>
<td><img src="docs/mysuru/sayyaji-rao-road.jpg" alt="Shops on Sayyaji Rao Road: Iyengar's Bakery, Mysore Silk House, Gandhada Angadi"></td>
</tr>
<tr>
<td><img src="docs/mysuru/college-road.jpg" alt="Maharaja's and Maharani's College name boards on Palace Road"></td>
<td><img src="docs/mysuru/college-signpost.jpg" alt="The college signpost at Sayyaji Rao Circle"></td>
</tr>
<tr>
<td><img src="docs/mysuru/cava.jpg" alt="CAVA, the Chamarajendra Academy of Visual Arts, with its mural and sculptures"></td>
<td><img src="docs/mysuru/gokulam-mural.jpg" alt="The Gokulam mural: Made in Mysuru, Nidhanave Pradhana"></td>
</tr>
</table>

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
```

It runs as a guest walk-through with sample residents, no backend needed.

| URL flag | What it does |
|---|---|
| `?time=19:15` | Freeze the clock at that hour |
| `?lights` | Light the palace whenever it's dark, any day (try `?time=19:15&lights`) |
| `?debug` | Draw calls, triangles, frame times |

Before sharing: `npm test && npx tsc --noEmit -p . && npm run build`

## The people

- **Without a database**, the residents are the fictional sample cast in `src/game/people/profiles.ts`. Put real people there (only people who've agreed), with `location: 'Palace Quarter'` or `'Gokulam'` and a `spot` or `path` to stand on.
- **With Supabase**, real profiles, sign-in, connect and chat work. Follow [Getting started in FOUNDATION.md](FOUNDATION.md#getting-started): create a Supabase project, run `supabase/schema.sql`, copy `.env.example` to `.env.local`.

## Deploy

1. Import this repo into [Vercel](https://vercel.com/new). It's a standard Next.js app.
2. Optional: add `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` in the project's environment variables for the social layer.
3. When you have a domain, set it in `src/lib/site.ts` (`SITE_URL`, hosts) and `src/lib/server/env.ts` (`PRODUCTION_URL`). They're set to `nammuru-mysuru.vercel.app` for now.

## Where Mysuru lives in the code

| | |
|---|---|
| Palace, fort, bulbs | `src/game/world/mysuru/Palace.tsx` |
| Illumination schedule | `src/game/scene/illumination.ts` |
| Chamundi Hill, St Philomena's | `src/game/world/mysuru/Skyline.tsx` |
| Clock tower, stall, tonga | `src/game/world/mysuru/Street.tsx` |
| Colleges, name boards, signpost | `src/game/world/mysuru/College.tsx`; which college stands where: `COLLEGES` in `src/game/layout.ts`, `GOKULAM_COLLEGES` in `src/game/districts/gokulam/layout.ts` |
| Palace Quarter layout, signs | `src/game/layout.ts`, `src/game/districts/palace.ts` |
| Gokulam | `src/game/districts/gokulam/` |
| Districts list | `src/game/districts/registry.ts` |
| Mysuru colours | `src/lib/palette.ts` (palace granite, silk, sandal, kumkum…) |

## License

[AGPL-3.0](LICENSE), same as the foundation. If you run it as a public website, its source has to be public too. People of City asks that cities not use the People of City, People of Bengaluru or People of SF names or logos in a way that suggests they're official; see [SUBMISSIONS.md](SUBMISSIONS.md) to showcase this city to them.
