# 10 — Presentation notes

*A running log for the class presentation (slideshow due around December 8, 2026).
Updated as features land: what we planned, what got in the way, and what got built.*

## The story in one line

A personal dashboard for school, work, gym, food and money that I can **talk to from my
iPhone** — built from scratch with Claude Code, for **$0**, in a web browser.

## 1. The brainstorm (Nov 10)

- Assignment: build a personal dashboard with Claude. Only hard rule: it runs in a web browser.
- What I wanted: homework and classes, calendar and to-dos, gym, calories, money, habits,
  notes, my job (Loan Officer Assistant at PRMI), and later friends and leaderboards.
- The big wish: **pick up my phone, press one button, talk, and it's saved.** No opening
  three apps.
- Limits I set: Claude Pro only, no paid APIs, free hosting, no App Store app.
- Research (docs 02 and 03): no existing app or open-source project did all of it, so we
  built it from scratch and only borrowed *ideas*, never code (doc 05).

## 2. How it's built

| Piece | What we used | Why |
| --- | --- | --- |
| Website | Next.js + React + TypeScript + Tailwind | Runs in any browser; one codebase for phone and computer |
| Database + login | Supabase (free) | Real database with per-user security (Row Level Security) |
| Hosting | Vercel (free) | Every push to GitHub goes live in about a minute |
| iPhone app | PWA (Add to Home Screen) | App icon and full screen without the App Store |
| AI | My Claude Pro plan through a custom **connector** (MCP) | No API key to pay for |
| Phone button | Apple Shortcut "Log It" | One tap, talk, saved |

## 3. Roadblocks and how we got past them

| Roadblock | What we did |
| --- | --- |
| AI usually needs a paid API key | Claude reads and writes the dashboard through a custom connector on my Pro plan, plus the Shortcut. $0. |
| An iPhone app normally needs the App Store | Made it an installable web app (PWA) with its own icon, offline shell and push reminders. |
| Pages stuck on "Loading" after the first deploy | Supabase was used before the request was ready; fixed the order. |
| Wrong idea of my job (a "window-washing business" got in) | Removed it; the Work area is about PRMI and my loan officer, Mike. |
| Voice heard words but got the meaning wrong ("tricep school crusher") | Wrote our own parser and stress-tested it like a real teenager talks: 3 batches, then a **1,260-sentence generated test** that runs on every change. |
| Stats page crashed on the live site, then was 1,020 px wide on a phone | Found it on the real site at phone size; fixed the crash and the layout. |
| The gym code grew to a 1,300-line file | Split it into small files so it's readable. |
| **The iPhone mic only worked the first time** after opening the app | Six attempts. Guessing didn't work, so we made the phone send a tiny log of what the mic did (timings only, never words) and read it on the server. The log showed the phone handing a *silent* microphone to the page. Fix: every listen happens in a brand-new hidden page that's thrown away after. **Fixed Nov 24.** |
| Vercel's free plan keeps server logs for only 30 minutes | Tested right after each change and read the logs right away. |
| A newer Supabase command-line tool was blocked on my PC | Used the older version that works. |
| "Cal AI" photo calorie apps: every open-source one needs a paid AI key or a big GPU | Claude (on my plan) looks at the food photos through the connector, and we built our **own food library** of 1,000+ foods so typing and talking work instantly. |

## 4. What it can do (by area)

- **Talk to it:** in-app mic, Siri/Shortcut "Log It", or Claude. Whole lists in one breath
  ("homework due Friday and bench 3x10 at 135 and spent 12 on lunch") go to the right places.
  Everything shows a preview first or lands in the Inbox.
- **School:** classes, homework, grades with weighted averages and "what do I need on the
  final", syllabus upload that Claude turns into assignments.
- **Calendar and tasks:** week and month views, reminders with snooze and nag levels,
  morning plan and evening shutdown, focus timer.
- **Work (PRMI):** its own area and progress ring; understands loan words (LE, VOE, pre-approval, Mike).
- **Gym:** 483 exercises with 750+ nicknames, muscle tree, split rotation with "Up next",
  live workouts with rest timer and PRs, coach tips, progress charts, fix a past workout by voice.
- **Money:** expenses from anywhere, Cash App statement import.
- **Life:** habits with streaks, XP and levels, stats page.
- **Food (Nov 24 →):** see section 5.

## 5. The food tracker ("our own Cal AI")

- Plan: snap a photo → Claude estimates it → review → saved with calories, protein, carbs, fat.
- Own food library: 1,000+ foods with real serving sizes, including fast-food menus
  (McDonald's, Chick-fil-A, Chipotle, Starbucks, Cane's, Subway, Panda, In-N-Out…).
- Understands how people say meals: "2 scrambled eggs, 3 slices of bacon and a glass of OJ",
  "chick fil a sandwich and fries", "half an avocado on toast", typos like "stawberries".
- Brand smarts: "fries" alone = French fries; after "Chick-fil-A" = their waffle fries.
- **13,224 USDA foods** added (FoodData Central, public domain): search finds almost anything,
  and anything the library doesn't know gets looked up there.
- **Food page:** calorie ring (cal left), protein/carbs/fat bars, meals, a day picker,
  a 2-week chart with the goal line, and "food coach" notes (protein behind, average vs goal, streak).
- **Five ways to add:** search with an amount picker (cups, slices, grams, oz), say or type a
  whole meal, a photo for Claude, scan a barcode, or type the numbers ("My foods").
- **Photos → Claude:** the photo is saved privately; in Claude you say "log my food photos",
  Claude sees the pictures through our connector, estimates, shows the list, saves after "yes".
- **Fixing is easy:** tap a food → ×½ / ×2, change numbers, move meals, remove with Undo,
  "same as yesterday's breakfast".
- **Goals:** suggested from body weight + plan (lose/maintain/gain) and how often I train.
- Barcodes: scan with the camera → Open Food Facts (a free open database of packaged foods).
  Our rule is to ask before adding any outside service, so it waited for my OK first.
- Your usual foods per meal are one tap; a whole meal (your usual Chipotle order) can be saved as one food. Ask Claude "how did I eat this week?" for a check-in.
- **Food camera:** snap a photo and the phone itself names the food (a free open-source AI model, OpenAI CLIP, running right in the browser: no account, photo never uploaded). Barcodes check their last digit and read twice before trusting a scan.

## 6. Numbers worth a slide

- 130+ commits (every one small and explained, the history is part of the project)
- 5,400+ automated tests
- 483 exercises · 1,000+ library foods + 13,224 USDA foods
- $0 spent

## 7. What I'd do next

- Friends, groups and school-wide leaderboards (Phase 5).
- Reading work email (waiting on PRMI IT).

## The slideshow (Nov 30)

- Built: `presentation/dashboard.pptx`, 14 slides for a ~10 minute talk, with note cards on every
  slide (`presentation/speaker-notes.md`) and a PDF backup. See `presentation/README.md`.
- Redone the same day (my feedback: too many slides, needed to look more professional): a
  cleaner, techier style with one accent color, thin lines and numbered labels.
- Order: title → the idea → rules + stack → roadmap → Today → four things in one sentence →
  app tour → AI for $0 → personalized → by the numbers → the mic bug → still improving + next →
  questions + QR code.
- Every screen in it is a real screenshot of the app with sample data (never my account).
- Found while making it: "speech journal due friday, bench 3x10 at 135, spent 12 on chipotle
  and primary send mike the henderson files by 5" only splits into 2 items (comma lists). Said
  with "and" between the items it gets all 4. Fixed Nov 30 (commit 18f5540, 1,201 new tests); the slide tells that story.
