# Winter Escape to Ooty

A private trip planner for five friends: Peenya → Salem → Ooty → Bandipur → home, 25–27 December 2026.

**Live:** https://ooty-trip-delta.vercel.app (sign-in required; friends use the invite link the planner sends them)

One person (the planner) signs in and sees everything. The other four get one invite link where they add their first name, photo and WhatsApp number, and then get a read-only copy of the app at `/trip` (Home, Plan, Map, Places, Crew and Info, plus their own money on Home). They cannot open or change the planner; they can only ask you to add a place, and you add or dismiss it under **Places**.

<img src="docs/home.jpg" alt="Home page on a phone" width="300"> <img src="docs/join.jpg" alt="Friend invite form on a phone" width="300">

## Home page

Everything on the Home page, from top to bottom.

### 1. Trip header
- **Dates and title:** "December 25–27 · Dates confirmed", *Three days in the blue hills*.
- **Counters:** travellers (5) and how much of the packing list is done.
- **Weather pill:** Ooty temperature range and rain chance, marked live or saved with its time. Tap it to jump to the forecast.
- **Quick links:** the day's driving route in Google Maps, add the trip to Google Calendar, share the plan on WhatsApp, and the official Nilgiris e-pass portal.
- **Animated scene:** hills, forest, a car and a walker, with a Pause button. It stays still if the device asks for reduced motion.
- **Route line:** Peenya → Salem → Ooty → Bandipur → home.

### 2. Jump bar
Weather · Up next · Ready check · Balance · Numbers · Stay & drive.

### 3. Photo
Ooty town on a winter morning (Tagooty, CC BY-SA 4.0).

### 4. Up next
The next item in the plan, how long until it starts, the one after it, and **Open this day**. It begins with the 03:00 start from Peenya on Friday.

### 5. Weather: "What the sky may do"
- Warnings for fog, heavy rain or storms at the times you will be on the road or outside.
- Day switch for Fri, Sat and Sun.
- Temperature, sky, rain chance and fog at each stop, at the planned time.
- Day range for Ooty, Coonoor and Mettupalayam.
- What to wear, plus links to IMD and Google weather.

The forecast loads live from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) each time the app is opened; your browser asks Open-Meteo directly for the route towns. If that fails, a saved copy is shown with its time. Refresh the saved copy with `node tools/get-weather.cjs` and deploy again.

### 6. Ready to roll?
A before-Friday checklist: everyone joined, drivers set, packing, real names, rental car and budget. Tap a line to fix it.

### 7. Countdown
Days, hours and minutes to departure. During the trip it turns into a "Today" card, and afterwards into a wrap-up.

### 8. Quick actions
Add expense · Add a spot · Vote on places · Packing · Post a moment.

### 9. Your balance and the crew
What you owe or are owed, and everyone's picture and name.

### 10. The trip in numbers
Total spent, biggest category, busiest spending day, group favourite place, checklist progress, moments posted, and who paid how much.

### 11. Stay and drive
Two nights at Livora, Mettupalayam; about 930 km (estimate); rental car to be decided; group budget and share per person.

### 12. See it before you go
Travel videos to preview the hill towns.

## Other pages

| Page | What it does |
|---|---|
| Plan | Three days with timings, stops, food and tea, and weather backup plans |
| Map | Pinned places on real roads, filters, next stop, one-tap Google Maps navigation |
| Places | Photo cards, your own spots, votes |
| Crew | Five seats, friends' WhatsApp links, drivers, packing list, moments |
| Money | Quick expense entry, day log, PDF per day or whole trip, who owes whom, budget and estimate |
| Info | Road, safety, language and food notes |
| Settings | Backup and restore, CSV, trip summary, sign out |

## Privacy and security

- **Sign-in:** one passphrase, checked on the server. Only a salted scrypt hash is stored. Wrong guesses are slowed down.
- **Session:** signed, HTTP-only, secure cookie for 14 days. Changing the passphrase signs every device out.
- **Encryption:** all saved data, including friends' photos and numbers, is encrypted with AES-256-GCM before it is written to a private Vercel Blob store. Connections use HTTPS. This is encryption at rest, not end-to-end: the server holds the key.
- **Friends:** the invite link adds a card and keeps that phone signed in to the read-only copy for 30 days. They see the day plan, places, weather, packing, crew names and photos, the stay address, their own share and who pays whom. They do not get WhatsApp numbers, budget, history, notes or any editing. The one thing they can send is a request for a place (five waiting per friend). Four seats at most. A friend who has already joined can get back in at `/trip` by typing their number, so anyone who knows the address and a joined friend's number can read what that friend sees. Anyone who has the invite link can take a free seat, or update a card if they also know its number, so send it only to your friends. Freeing a seat ends that phone's access.
- **This repository is public.** It holds no friend data, no secrets and no street address. It does show the trip dates and start time.

## Put it online (Vercel)

You need [Node 22 or newer](https://nodejs.org) and the Vercel CLI (`npm i -g vercel`).

```bash
npm install
node tools/setup.cjs
```

The script signs you in to Vercel, creates a private Blob store, generates the keys, asks you to choose a passphrase, and deploys. To keep the stay's street address out of the code, put it in a local file named `.stay` first. To change the passphrase later, run `node tools/setup.cjs --passphrase`.

Free Vercel Hobby limits are enough for five people. Nothing paid is switched on.

## Run locally

```bash
npm run dev
```

Opens on http://localhost:8770 with test secrets printed in the terminal and data in a temporary folder.

```bash
npm test
```

## What differs from the earlier hosted version

The "Check live weather" button is hidden here, because it used Claude. Data from the earlier version moves across with a JSON backup: export it there, then use Settings → Restore here.

## Credits

Photos are from Wikimedia Commons under open licences; each one is credited in the app under **More → Photo credits** (`assets/photos/credits.json`). Map data © OpenStreetMap contributors.
