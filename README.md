# Project EL

Report an injured animal in New Delhi, get it to a nearby rescue team, and follow the case until it is closed.

> **Status: early prototype.** Project EL is not yet a verified emergency service. Rescue partners are still being onboarded, so a report may not be answered. In an emergency, contact a local animal helpline directly.

## The idea

When an animal is injured, people want to help but don't know who to call, and nobody tells them what happened afterwards. Project EL connects the public to rescue organisations and keeps the case visible to the reporter until the animal is treated, returned to its area, adopted or sheltered.

## Planned features (first release)

- **Reporters:** a 3-step report (photo, map pin, short note), safety tips, and a live case timeline. Hindi and English.
- **Responders (NGOs and rescue teams):** one-tap accept, decline and status updates. Accounts are approved by an admin.
- **Coordinator:** a live map of open cases, with unanswered cases highlighted.

Later: adoption listings, vaccination records, WhatsApp alerts, more cities.

## Tech

Next.js, TypeScript, Tailwind CSS, Supabase (database, login, photo storage), MapLibre with OpenStreetMap, deployed on Vercel.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in your own values
npm run dev
```

Open http://localhost:3000.

Never commit `.env.local` or any secret key.

## License

MIT. See [LICENSE](LICENSE).
