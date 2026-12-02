# Note cards: My Dashboard

*One card per slide. Made from the speaker notes in `dashboard.pptx` (run `node notes.cjs` after a rebuild).*

## 1. My Dashboard

Hi, I'm Ethan. For this project I built my own personal dashboard: one app for school, my job, the gym, food and money.
The big idea is that I can just talk to it. Everything on these slides is the real app, which runs in any web browser and installs on my iPhone.
I built it in about three weeks with Claude Code. Apart from the $20 a month I pay for Claude Pro, it cost nothing.

## 2. My day was spread across five apps

Before this, my life was spread across five apps: homework, work tasks, the gym, calories and money.
So the idea was simple: one button. I pick up my phone, press it, and say what I need. The app figures out where it belongs.
The phone shows a real example: I said "chest day bench 3x10 at 135, incline 3 sets of 8 at 50 and cable flys," and it came back as one whole workout, ready to save to the gym.
Everything else in the project is built around that one button.

## 3. Free to run, except Claude Pro

We set four rules on day one. Free to run: free hosting, a free database and free tools. It has to run in a web browser, which was the teacher's one hard requirement. And we made it a real app, not just a website: it installs on my iPhone's home screen, opens full screen with its own icon, and doesn't need the App Store. That's called a PWA, and it makes it way easier to use every day, because it's one tap away like any other app. And everything is written from scratch: we took ideas from other apps, never their code.
On the right is the stack. The website is Next.js, hosted free on Vercel. Data lives in Supabase, a free database where only I can see my data. And Claude plugs in through a connector on my Claude Pro plan. That's my one real cost, $20 a month, and it's also what I used to help write the code. Everything else is free.

## 4. Three weeks, start to now

Here's the timeline. On November 10th we planned: what I wanted, research on other apps, and the rules. That's the docs folder on the left, written before any code.
November 17th was the biggest building day: the Today screen, classes, calendar and login.
Next came the mic, the review Inbox, the Claude connector and money. Then we rebuilt the gym and stress-tested how the app understands my voice.
This last week was all food: a full calorie tracker with photos and barcodes. Under each step is a real screen from that week. Next up is the social part: friends and leaderboards.

## 5. Today: what needs me, at a glance

This is the home screen, called Today. It's what I see first.
Number one: a ring showing what's left to do today. It fills up as I check things off.
Number two: it knows which class I'm in right now, because it has my real schedule.
Number three: the gym card says which day of my split is next, with a tip from my last workout, like "bench felt easy, try 140."
And the Talk button is right there at the top.

## 6. One sentence, four places

This is how the app actually works when I talk to it. Here's one real sentence: "bench 3x10 at 135 and spent 12 on lunch and speech journal due Friday and send Mike the Henderson files by 5."
Step one, the iPhone's speech recognition turns my voice into text. Step two, our own parser splits that one sentence into four separate things. Step three, it sorts each one: is it gym, money, school or work, what day, and which class. All of that happens right on my phone.
Step four is the screen on the right: I always see this review before anything is saved, so nothing wrong gets saved by accident. I tap Save all.
Step five, it's sent over the internet to my Supabase database, where only I can see my data. Claude saves to the same place when I use it.
And then each item shows up on its own page: the workout in Gym, twelve dollars in Money, the Speech assignment due Friday, and a work task for 5 PM.
We wrote the parser ourselves, and it's tested against thousands of made-up sentences written the way people actually talk.

## 7. Every part of my day, in one app

Here's a quick tour. School has my eight real classes, homework, and grades with "what do I need on the final." I can upload a syllabus and it turns into assignments.
Gym follows my four-day split. Workouts open already filled in from last time, with a rest timer, 483 exercises and a coach that reads every set.
Food is a full calorie tracker: over 14,000 foods, plus photos and barcode scanning.
Money tracks what comes in from my paycheck and what goes out, and imports my Cash App statement.
There's also a calendar, reminders, habits and a morning and evening planner, all in the same app.

## 8. Two kinds of AI, no API bill

Apps usually pay for AI per use, through something called an API key. We found two ways around that.
On the left: a connector, using a standard called MCP, that lets Claude on the Pro plan I already pay for read and write my dashboard. I can say "log my food photos," Claude looks at them, estimates the food, and only saves after I say yes.
On the right, and completely free: for quick food photos, we found an open-source image model called CLIP that runs right inside the browser on my phone. That's the real Add food screen. It guesses the food, I check the amount, and it's saved. The photo never gets uploaded.

## 9. Open source did the heavy lifting

I didn't build everything from nothing. Open source did a lot of the heavy lifting, and I want to give it credit.
The app itself runs on free, open-source tools: Next.js and React for the app, Supabase for the database and login, Tailwind for the look, and a small date library so times are right in Arizona.
The AI parts are open too. OpenAI's CLIP model names the food in a photo, and Transformers.js runs it right on my phone. MCP is the open standard that plugs Claude in. ZXing reads barcodes.
And the data is free: 14,000 foods from the USDA, which is public domain, and packaged foods from Open Food Facts. pdf.js reads my class syllabus PDFs, and Vitest runs all 7,200 of my tests.
How I used AI to build it: Claude Code was my coding partner. Before writing anything, we studied about 30 open-source apps for ideas. And the rule was: we install these tools as packages, the normal way, and never copy anyone's code into my project. Their licenses are on the slide.

## 10. Built around my life, not a template

This is what makes it mine instead of a generic app.
It has my eight real classes. It knows my job at PRMI, my loan officer Mike, and loan words like LE and VOE. It follows my exact gym split.
It understands how I talk. When the iPhone mic heard "tricep school crusher," we taught it that I meant skull crushers.
It runs on Arizona time, since we don't do daylight saving. And it remembers what I usually eat for breakfast, so logging it is one tap.

## 11. Three weeks of building

Some numbers. 155 commits: a commit is one saved step, and my teacher can read every one of them on GitHub.
About 40,000 lines of code, all written from scratch. More than 7,000 automated tests run on every change, so new features don't break old ones. And besides Claude Pro, zero dollars.
The chart shows commits per day. November 17th was the biggest day with 39, when the foundation went in. The second spike, November 23rd, was the gym rework and the voice stress tests. It came in bursts around school and work.

## 12. The iPhone mic only worked once

The hardest bug: the mic on my iPhone worked the first time I opened the app, and then never again.
We tried five different fixes based on guesses, and none of them worked.
So we stopped guessing. We made the phone send a tiny log of what the mic was doing, only events, never my words. The log showed the iPhone was handing the page a silent microphone. The fix was to do every listen in a brand-new hidden page that gets thrown away afterward. It's been fixed since November 24th.
The biggest lesson of the whole project: when you're stuck, stop guessing and measure.

## 13. What I'm fixing right now

This is what I'm working on right now. I use the mic and the food camera every single day, so those come first.
The mic: while making this presentation I found that when I said a long list with commas, it merged things together. I fixed it that same week and added 1,201 new tests. Every time it mishears something I actually said, like "skull crushers," that sentence becomes a new test, so it only gets better. And I still need to set up my one-tap Lock Screen button.
The food camera: barcodes sometimes read wrong, so now it reads twice and checks the last digit. A full plate is harder, because the phone picks one food, so for now Claude helps with those. And the first photo is slow because the AI model has to download once.
After that comes the social part: friends and school-wide challenges.

## 14. Questions?

That's my dashboard: one app for school, work, the gym, food and money that I can just talk to. Built from scratch and made for me, and the only thing it costs is my Claude Pro plan.
The QR code opens the live site. Thank you! Any questions?
