# Note cards: My Dashboard

*One card per slide. Made from the speaker notes in `dashboard.pptx` (run `node notes.cjs` after a rebuild).*

## 1. My Dashboard

Hi, I'm Ethan. For this project I built my own personal dashboard: one app for school, my job, the gym, food and money.
The idea was simple: I pick up my phone, press one button, talk, and it ends up in the right place.
Everything you'll see is real: these are screenshots of the actual app, which runs in any web browser and installs on my iPhone like a normal app.
I built it with Claude Code, and it cost zero dollars.

## 2. Pick up my phone.

This is the whole idea in one slide.
Normally if I want to write down homework, log a workout and track what I spent, that's three different apps.
I wanted one button. I press it, I talk like I normally talk, and the app figures out what's homework, what's a workout, what's food and what's money.
Everything else in this presentation is built around that one wish.

## 3. Everything in one place

On November 10th I brainstormed everything I wanted. School: classes, homework and grades. A calendar with reminders. My job: I'm a Loan Officer Assistant at PRMI and work with my loan officer, Mike. The gym, food and calories, money, and habits.
Friends and leaderboards are on the list too, but I saved those for later.
The point was to stop jumping between apps: one place, made for how I actually live.

## 4. Four rules from day one

Before writing any code we set four rules.
One: zero dollars. No paid apps and no paid AI. Everything runs on free plans.
Two: it has to run in a web browser, because that was the teacher's one hard requirement.
Three: it has to feel like a real app on my iPhone, without going through the App Store.
Four: everything is written from scratch. We looked at other apps for ideas, but we never copied anyone's code.

## 5. No app did all of it

Before building, we researched about two dozen apps and open-source projects.
Every one of them did one piece well: a to-do list, a calendar, a gym log, a calorie counter, a budget app, a habit tracker. None did all of it together, and none let me just talk to it.
So we built our own from scratch. We took ideas from the research, like features and layouts, but all the code is ours.

## 6. Free tools, wired together

Here's how it's built, with all free tools.
On my iPhone, I use the in-app mic or an Apple Shortcut, and the app installs on my home screen.
The website is Next.js and React, hosted free on Vercel. Every time we save a change to GitHub, it goes live in about a minute.
Data lives in Supabase, a free database with logins and security so only I can see my data.
And Claude connects through a "connector" on my normal Claude Pro plan, so there's no AI bill. Total: zero dollars a month.

## 7. Three weeks, six steps

This is our roadmap. On November 10th we planned: the brainstorm, the research, and the rules.
November 17th was the biggest building day: the Today screen, classes, calendar and login.
Then the mic, the review Inbox, the Claude connector and money. Around Thanksgiving week we rebuilt the gym and stress-tested the voice parser. The last week was all about food: a full calorie tracker with photos and barcodes.
Next on the list is the social part: friends and leaderboards.

## 8. The app

Now let me show you the actual app. Every screen in this part is a real screenshot of the app running.

## 9. Today, at a glance

This is the home screen, called Today. It's the first thing I see.
The ring at the top shows how many things I need to get done today and fills up as I finish them.
Right under it, it knows what class I'm in right now, because it has my real schedule.
Then the gym card tells me what day of my split is up next and gives me a tip from my last workout, like "bench felt easy, try 140."
And the big Talk button is right there.

## 10. Same app on my phone and laptop

It's one website that changes shape. On a laptop you get a sidebar with every page, and on my phone you get a bottom bar with big buttons for my thumb.
On the iPhone I tap "Add to Home Screen" and it becomes a full-screen app with its own icon. No App Store needed. It even sends me reminder notifications.

## 11. Say it the way I'd say it

This is the part I'm proudest of. I tap the plus button and just talk.
On the left I said "for lunch I had a chicken bowl from Chipotle and a large Coke". It found both items, about a thousand calories, and it knows that goes to Food.
In the middle I said my whole chest workout in one breath, with sets, reps and weights, and it goes to Gym.
On the right I rambled about an anatomy lab report, and it made the assignment, set the due date to Thursday and kept the details as notes.
Every time, I see what it understood before anything is saved.

## 12. Four things, one sentence

Here's a real sentence: "bench 3x10 at 135 and spent 12 on lunch and speech journal due Friday and send Mike the Henderson files by 5."
The app splits it into four things: a workout set for the gym, twelve dollars of spending, a Speech assignment due Friday, and a work task for 5 PM.
We wrote our own parser for this, which is the code that reads the sentence. It's tested against more than a thousand made-up sentences written the way a teenager actually talks.

## 13. No silent mistakes

A rule from the start: the app never quietly saves wrong data.
Everything I say shows a preview first. If it's not sure, it puts the item in the Inbox for me to approve.
For example, I have two history classes, World History and Church History. So when I said "history reading notes due Monday," it asked me which one I meant instead of guessing.

## 14. Classes, homework, grades

School has all eight of my real classes, each with its own color, the same color everywhere in the app.
The School page shows what's overdue, due today and coming up. Grades shows my average for each class with weighted categories, and it can tell me what I need on the final to keep an A.
I can also upload a syllabus PDF. Claude reads it and turns it into a batch of assignments I approve with one tap.

## 15. Week view, morning plan, evening shutdown

Planning has three parts. The calendar shows my week with classes, homework, work tasks and gym days.
In the morning, Plan My Day shows what's due and helps me pick my top three.
At night, Evening Shutdown asks what got done today, so nothing slips through.
It also sends notifications to my phone, like a reminder an hour before something's due, and I can snooze them.

## 16. My job has its own space

I work as a Loan Officer Assistant at PRMI, and my loan officer is Mike. So work gets its own area and its own progress ring.
The app understands how I talk about work: I call it "work," "primary" or "the office," and it knows loan words like LE, VOE, pre-approval and appraisal.
If I say "primary, send Mike the Henderson files by 5," it becomes a work task due at 5 PM.

## 17. Lifts, splits and a coach

The gym part follows my four-day split: chest, back and biceps, legs, then shoulders and triceps. It always knows what's up next.
When I tap Start, the workout opens already filled in with what I did last time, and a rest timer runs between sets.
It knows 483 exercises and over 750 nicknames, so "RDL" or "pec deck" just work.
The coach reads every set I've logged and gives tips, like when to add weight, and it notices muscles I haven't trained.

## 18. Five ways to log a meal

The newest part is a full calorie tracker. It shows calories left in a big ring, plus protein, carbs and fat.
There are five ways to add food: search, just say the meal, take a photo, scan a barcode, or tap one of "my foods."
Search knows more than 14,000 foods: our own list of over a thousand foods with real serving sizes, including fast-food menus, plus 13,000 foods from the USDA's free public database.
It even remembers my usual breakfast, so it's one tap.

## 19. The phone names the food

I wanted something like the photo calorie apps, but every one we found needs a paid AI key.
So we found a free, open-source image model called CLIP that runs right inside the browser on my phone. I take a photo, the phone itself guesses the food, I check the amount, and it's saved.
The photo is never uploaded anywhere, and it costs nothing. Claude can also look at food photos through the connector when I want a closer estimate.

## 20. Money in, money out. Habits that stick.

Money tracks what comes in from my paycheck and what goes out. I can say "spent 12 on lunch," add it by hand, or import my Cash App statement, and it sorts everything into categories.
Life is for habits, like drinking water, reading or meditating. Each habit has a streak and a strength ring. Finishing things earns XP, so I level up. Right now I'm level 6, a "Grinder."

## 21. Claude can read and write my dashboard

AI usually costs money through something called an API key. We got around that.
We built a "connector," using a standard called MCP, that lets Claude on my regular Pro plan read and write my dashboard.
So I can open Claude and say "log my food photos." It looks at the pictures, estimates the food, shows me the list, and saves it only when I say yes.
These are the tools Claude can use: see my day, add tasks, log food and workouts, read my gym history, and even fix a past workout.

## 22. Built around my life

This is what makes it mine and not a generic app.
It has my eight real classes. It knows my job and my loan officer. It follows my exact gym split.
It understands how I talk. When the iPhone mic heard "tricep school crusher," it learned that I meant skull crushers.
It runs on Arizona time, where we don't do daylight saving. And it remembers what I usually eat for breakfast.

## 23. Dark, glowing, mine

For the look, I wanted dark navy with a glowing neon teal, soft rounded cards and big clear numbers. This presentation uses the same colors as the app.
Each area has its own color: teal for school, amber for work and food, coral for the gym, green for money.
There's also a design gallery with 20 color themes and 20 layout ideas. Tap one and the whole app changes on every device.

## 24. By the numbers

Now some numbers about what went into it.

## 25. Three weeks of building

In about three weeks the project has 137 commits. A commit is one saved step in GitHub, and my teacher can read every one of them.
It's about 38,000 lines of code, all written from scratch.
There are more than 5,400 automated tests that run on every change, so new features don't break old ones. That matters a lot for the voice parser.
And the total cost is still zero dollars.

## 26. When it got built

This chart shows how many commits we made on each day we worked.
November 17th was the biggest day, with 39 commits. That's when the foundation went in: the Today screen, classes, calendar and login.
November 23rd was second, with the gym rework and three rounds of mic stress tests.
The work came in bursts around school and my job, which is how a real project goes.

## 27. Where the code goes

Here's where the code goes. The biggest part is the logic, almost 18,000 lines. That's the brain: the voice parser, the food matching, the gym coach and the grade math.
The rest is the screens, the database setup and the pages.
On the right is the data the app knows: 483 exercises, more than a thousand foods we entered with real serving sizes, and 13,224 foods from the USDA's free public database.

## 28. The iPhone mic only worked once

The hardest bug: the mic on my iPhone worked the first time I opened the app, and then never again.
We tried five different fixes based on guesses, and none of them worked.
So we stopped guessing. We made the phone send a tiny log of what the mic was doing, just timings and never my words, and read it on the server.
The log showed the iPhone was handing the page a silent microphone. The fix was to do every listen in a brand-new hidden page that gets thrown away afterward. It's been fixed since November 24th.
The lesson: when you're stuck, measure instead of guessing.

## 29. Problem → what we did

Here are some other roadblocks and how we got past them.
AI usually costs money, so we used a connector on my Pro plan instead.
Real apps usually need the App Store, so we made a web app that installs on the home screen.
The mic heard words like "tricep school crusher" when I said "tricep skull crusher," so we wrote our own parser and a test with 1,260 generated sentences that runs on every change.
And photo calorie AI normally needs a paid key, so we found a free model that runs right on the phone.

## 30. Not perfect yet

It's not perfect yet. Here's a real example I found while making this presentation.
I said a long sentence with commas: "speech journal due Friday, bench 3x10 at 135, spent 12 on Chipotle and primary send Mike the Henderson files by 5." It only found two things, and mixed them up. Said with "and" in between, it gets all four, like you saw earlier. So splitting long sentences is still being improved, and every fix gets a new test.
Photo guesses on mixed plates can be off, so you always check before saving. The first photo is slow because the AI model has to download once.
And I still need to build the Log It Shortcut on my phone.

## 31. What's next

Here's what's next.
Phase 5 is the social part: friends, groups and school-wide challenges with live leaderboards.
For work, I'd like the app to help sort my PRMI email, but only after the IT department says that's OK.
And I want rewards, where I earn coins for a wishlist, plus monthly budgets.

## 32. Thank you

That's my dashboard: one app for school, work, the gym, food and money, that I can just talk to. It's built from scratch, it's personal to me, and it cost zero dollars.
The QR code goes to the live site. Thank you! Any questions?
