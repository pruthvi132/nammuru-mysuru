<div align="center">

# Nammuru Mysuru · ನಮ್ಮೂರು ಮೈಸೂರು

### Walk Mysuru before you arrive. Meet who's here when you do.

*Nammuru* is Kannada for "our town".

A 3D Mysuru you walk through in the browser, on a laptop or a phone. Every place in it is real, with its story, a map, tickets and places to stay. The people are real too: see who's in town, what they're working on, and say hi.

![Palace Road at night, Sunday 7 PM: Amba Vilas lit up with bulbs at the end of the street](docs/mysuru/palace-lit.jpg)

</div>

## What makes it Mysuru

- **It works before anyone's in it.** The walk guide tells one true story about every place, and each card opens the real place in Maps, with tickets (Chamundeshwari's sevas) and beds (nine backpacker hostels) where there are any.
- **Built for arrivals.** Yoga students in Gokulam, backpackers, new college students and Dasara crowds are the ones who need a city and its people fast.
- **It runs on Mysuru's clock.** The palace lights up on Sundays from 7 to 8 PM, bulb by bulb, and the HUD counts down to it.
- **Five districts, through the portal:** the Palace Quarter, Gokulam, Devaraja Market, Manasagangotri and Kukkarahalli Lake, and Chamundi Hill.

<table>
<tr>
<td><img src="docs/mysuru/palace-road-day.jpg" alt="Palace Road by day, the palace and fort gate at the end"></td>
<td><img src="docs/mysuru/kumkum-stall.jpg" alt="A kumkum and flower stall"></td>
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

## The city

- **Palace Quarter (Devaraja Mohalla):** Amba Vilas at the end of Palace Road, Dodda Gadiyara keeping Mysuru time, Sayyaji Rao Road's shops, the colleges with their name boards, a tonga, and the 201 to Chamundi Hill.
- **Gokulam:** the yoga quarter. The Shala House, Banyan Brew, VVCE and NIE, the mural wall, and five backpacker hostels behind their gates.
- **Devaraja Market:** the market arcade and its flower sellers, Guru Sweet Mart, Mylari, Hanumanthu, RRR and GTR, the churumuri cart, and three more hostels at the lane's end.
- **Manasagangotri:** Crawford Hall, SJCE and AIISH on University Road, the bund along Kukkarahalli Lake, and one more hostel past SJCE.
- **Chamundi Hill:** the steps, Nandi, the temple and the view.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000
```

With no configuration it runs as a guest walk-through with sample residents.

| URL flag | What it does |
|---|---|
| `?time=19:15` | Freeze the clock at that hour |
| `?lights` | Light the palace whenever it's dark, any day (try `?time=19:15&lights`) |
| `?debug` | Draw calls, triangles, frame times |

Before sharing: `npm test && npx tsc --noEmit -p . && npm run build`

## Accounts, profiles and chat (Supabase)

1. Create a Supabase project and copy `.env.example` to `.env.local` with its URL, publishable key and secret key. The secret key is server-only: never commit it.
2. In the SQL Editor, run `supabase/schema.sql` once (or `supabase db push` with the CLI).
3. Under Authentication → Emails, make the Magic Link template show the code (`Your code is {{ .Token }}`): sign-in uses the six-digit code.
4. Add yourself as a user (Authentication → Users → Add user, Auto Confirm), then make yourself an admin:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
   ```
5. Open the admin at `http://admin.localhost:3000` (or `/admin`), issue invite codes, and use one yourself (`?invite=CODE`).

## Deploy

Import the repo into Vercel (a standard Next.js app), add the Supabase variables, and set your domain in `src/lib/site.ts` and `src/lib/server/env.ts`. It runs at [nammuru-mysuru.vercel.app](https://nammuru-mysuru.vercel.app).

## Where things live

| | |
|---|---|
| Districts | `src/game/districts/` (one folder each; the list is `registry.ts`) |
| Walk guide, places, links | `src/game/nammuru/places.ts` |
| Palace, illumination | `src/game/world/mysuru/Palace.tsx`, `src/game/scene/illumination.ts` |
| Looks and the wardrobe | `src/game/characters/roster.ts`, `src/game/hud/Wardrobe.tsx` |
| Mysuru colours | `src/lib/palette.ts` |

## License

[AGPL-3.0](LICENSE). Nammuru Mysuru began from open-source code; the original copyright and what changed are in [NOTICE](NOTICE). If you run a version of it as a public website, its source has to be public too.
