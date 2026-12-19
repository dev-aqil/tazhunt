<p align="center">
  <img src="public/brand/tazhunt-logo.svg" alt="TazHunt" width="280">
</p>

<p align="center"><strong>Find knowledge. Gather together.</strong></p>

TazHunt (Tazkirah Hunter) helps students in Malaysia find nearby ceramah, check they're still on, and plan how to get there.

Built by team **6ix7even** for the Conf Muslim '26 Hackathon.

- **Student app:** https://tazhunt.sheikhaqil.com/
- **Mosque dashboard:** https://tazhunt.sheikhaqil.com/organizer
- **Demo video:** https://youtu.be/qfAk5n79wZk
- **Pitch slides:** [docs/pitch/TazHunt_pitch.pdf](docs/pitch/TazHunt_pitch.pdf)

> The live demo uses sample events. Changes are saved only in your browser, so open both pages in the same browser to see a mosque's confirmation appear for students.

## The problem

Ceramah and tazkirah announcements are scattered across WhatsApp groups, Instagram and posters. Students often miss them, don't know how to get there without a car, or can't tell if an event is still happening.

## What it does

### For students

![Five TazHunt student screens: upcoming events, nearby events by distance, travel times on a map, a confirmed event, and the attendance streak prototype](docs/images/features-student.jpg)

- See upcoming events around a campus or your current location
- Search by event, mosque or speaker, and filter by date and distance
- See whether the mosque has confirmed the event
- Compare walking, motorcycle and car travel times
- Save events
- Track attendance streaks and meal coupons (prototype)

### For mosques

![Four mosque dashboard screens: confirming an event, creating one from a poster, larger text, and light mode in Bahasa Melayu](docs/images/features-mosque.jpg)

- Create, edit, publish, confirm and cancel events
- Upload a poster and let AI suggest the details, which a person checks before publishing
- Blur QR codes and bank details on posters in the browser, before upload
- Use larger text, light or dark mode, and English or Bahasa Melayu

### Event import

A script collects public announcements from configured sources and saves them as drafts for a person to review. It never publishes them.

## What is real and what is a demo

| Part | Status |
|---|---|
| Student app, mosque dashboard, database schema and APIs | Working code |
| Maps and travel times | Live data from OpenStreetMap and Valhalla |
| Events on the live demo | Sample data, saved in the browser |
| Poster reading | Needs an AI key and a signed-in organizer. Demo mode returns sample details |
| Attendance streaks and meal coupons | Prototype with no real sponsors |

## Built with

Next.js, React, TypeScript, Supabase, OpenStreetMap, Leaflet, Valhalla and Tesseract.js.

## Run it locally

You need Node.js 22 or newer.

```bash
git clone https://github.com/dev-aqil/tazhunt.git
cd tazhunt
npm ci
npm run dev
```

Open http://localhost:3000 for the student app and http://localhost:3000/organizer for the dashboard. Without any settings, the app runs in demo mode with sample events.

### Settings

Copy `.env.example` to `.env.local` and fill in only what you need. Never commit real keys.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Use the real database. See [supabase/README.md](supabase/README.md) |
| `NEXT_PUBLIC_USE_API` | Set to `false` to force demo mode |
| `VALHALLA_BASE_URL` | Your own routing server. The default public one is for light use only |
| `POSTER_AI_API_KEY` | Read posters with AI |
| `POSTER_AI_MODE` | Set to `demo` for sample poster details |

### Commands

| Command | What it does |
|---|---|
| `npm test` | Run the unit tests |
| `npm run build` | Build for production |
| `npm run ingest` | Import public events as drafts |

## Project layout

| Folder | Contents |
|---|---|
| `app/` | Student app, mosque dashboard and API routes |
| `components/` | Poster, travel and rewards components |
| `lib/` | Shared contracts, event, poster, routing and import logic |
| `supabase/` | Database migrations, seed data and setup guide |
| `ingestion/` | List of public event sources |

## Contributing

Read [AGENTS.md](AGENTS.md) for the team workflow and [context.md](context.md) for product decisions.

## License

[PolyForm Strict License 1.0.0](LICENSE)
