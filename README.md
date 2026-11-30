# Ethan's Personal Dashboard

A personal "life dashboard" web app, built with Claude for a class assignment. It brings school, fitness, food, money, habits, notes and my job at PRMI into **one place**, with friends and leaderboards. It works on a computer browser and installs on my iPhone like an app.

> **Status:** Live at https://ethan-s-personal-dashboard.vercel.app. Phases 1–2 (school dashboard, iPhone capture, reminders, Claude connector, voice, syllabus import) are done, most of Phase 3 (gym, food) and Phase 4 (habits, XP, money, grades, day planning) is done, and Phase 5 (social) is next. See the [Roadmap](docs/06-roadmap.md).

## The idea in one minute

- **One dashboard** for everything: homework and classes, calendar and to-dos, gym, calories, habits and goals, budget, and work tasks for my job.
- **One button to talk to it:** press a Lock Screen button on my iPhone, say "bio lab report due Friday" or "ate two eggs and toast," and it's saved, sorted, and on the dashboard.
- **Claude is the brain:** it reads syllabus PDFs, looks up and fixes my workouts and tasks, and plans my week. It connects through a Claude custom connector, so there are no extra paid AI services.
- **Social (next):** invite friends, groups, or the whole school for challenges and leaderboards.
- **$0 to run:** free hosting (Vercel), free database (Supabase), and my existing Claude Pro plan.

## What it does today

| Section | Highlights |
|---|---|
| **Home** | What's due now, classes today, the gym day that's up next (one tap to start), and tiles for work, money, food, habits and stats |
| **School** | Homework by class, due dates and times, syllabus import, grades with "what do I need on the final?" |
| **Work** | My PRMI tasks for Mike, sorted by what's due today |
| **Gym** | A 4-day split, live workouts pre-filled from last time, 520 exercises in a muscle tree, a coach that reads every set, progress charts, and fixing a past workout by voice |
| **Voice** | Say anything ("bench 185 for 8, no wait 6", "Mike wants the Garcia LE sent out before 3") and it's sorted into the right place, with a preview before saving |
| **Life** | Habits with streaks and XP, food and calories, money (Cash App import), morning plan and evening shutdown |
| **Food** | Calories and protein/carbs/fat by meal: search 14,000+ foods, say a meal, snap a photo (the phone names the food with a free open-source model, OpenAI CLIP via Transformers.js), or scan a barcode. Food data from USDA FoodData Central (public domain). |

Everything is checked by about 550 automated tests (`npx vitest run`), most of them real sentences the mic has to understand.

## How this project was planned

Everything below came from a planning session with Claude:

1. **Interview:** what I need, which devices I use, and my limits (no extra paid services).
2. **Competitor research:** 14 top planner, calendar and student apps (MyStudyLife, Motion, Shovel, DormWay, Sunsama, TickTick, Due, Todoist, Fantastical, Amie, and more), picking the single best idea from each.
3. **GitHub research:** about 100 GitHub searches across 10 categories to find the top open-source projects in each, then reading 30 of their READMEs for underrated features.
4. **Phone research:** the fastest ways to capture by voice on an iPhone 13, and how to keep everything in one place.
5. **Rules:** no copying or paraphrasing anyone's code. Ideas only; we build everything ourselves.

## Documents

| Doc | What's in it |
|---|---|
| [01 – Brainstorm & requirements](docs/01-brainstorm-and-requirements.md) | The interview, everything I want, and decisions made |
| [02 – Competitor app research](docs/02-competitor-app-research.md) | 14 apps studied, category winners, our combined designs |
| [03 – GitHub repo research](docs/03-github-repo-research.md) | Top 10 repos in each of 10 categories, plus underrated features |
| [04 – iPhone capture & AI plan](docs/04-iphone-capture-and-ai-plan.md) | One-button voice, Claude connector, "one app" plan |
| [05 – Code & license rules](docs/05-code-and-license-rules.md) | How we use other projects (ideas only, no code) |
| [06 – Roadmap](docs/06-roadmap.md) | Build phases and feature backlog |
| [07 – Architecture](docs/07-architecture.md) | Folders, database, capture API, parser, Claude connector, PWA plan |
| [08 – My schedule & UI wishes](docs/08-my-schedule-and-ui-wishes.md) | My classes, study time, and how I want it to look and feel |
| [09 – Design direction](docs/09-design-direction.md) | Dark, clean, techy look; screens per life area; highlights and animations |

### Setup guides (step by step)
| Guide | What it does |
|---|---|
| [Setup 1 – Supabase & Vercel](docs/setup/01-supabase-and-vercel.md) | Database, login and hosting (done) |
| [Setup 2 – Install on iPhone](docs/setup/02-install-on-iphone.md) | Home Screen app + turning on reminders |
| [Setup 3 – Log It Shortcut](docs/setup/03-log-it-shortcut.md) | One button / "Hey Siri, Log It" |
| [Setup 4 – Claude connector](docs/setup/04-claude-connector.md) | Let Claude read and add to the dashboard |
| [Setup 5 – Talk to your dashboard](docs/setup/05-talk-to-your-dashboard.md) | Every voice option, fastest to most powerful |

A live, editable copy of the research is also kept as a Claude Doc: *Personal Dashboard — Best-of-the-Best Research Blueprint*.

## Tech stack

- **Next.js + React + TypeScript**: the web app, installable on a phone as a PWA
- **Supabase** (free tier): login, database, file storage, realtime leaderboards
- **Vercel** (free Hobby plan): hosting
- **MCP server** inside the app: lets Claude (web, desktop, iPhone) read and write dashboard data
- **Apple Shortcuts:** the one-button "Log It" voice capture on iPhone

## Built with

Planned and built with [Claude](https://claude.ai) (research and planning) and Claude Code (coding).
