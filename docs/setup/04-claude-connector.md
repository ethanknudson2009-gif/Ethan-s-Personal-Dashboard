# Setup 4 — Connect Claude to your dashboard

After this, you can ask Claude (on claude.ai, the desktop app or the iPhone app) things like *"what's due this week?"* or *"add my AutoCAD project due Friday"*, and it reads and writes your dashboard directly. It uses your Claude Pro plan, with no extra AI accounts or keys. About 3 minutes, once.

## Step 1: Create a connector token
1. Dashboard → **Settings** → **Connections**.
2. Under **For the Claude connector**, tap **Create token** and **Copy** it. It starts with `dshm_` and is shown only once.

## Step 2: Add it to Claude (on a computer is easiest)
1. Go to **claude.ai** → click your name/initials → **Settings** → **Connectors**.
2. Click **Add custom connector**.
   - **Name:** `Dashboard`
   - **URL:** `https://ethan-s-personal-dashboard.vercel.app/api/mcp`
   - **Authentication:** choose **No sign in**
   - **Request headers:** add one header:
     - Name: `Authorization`
     - Value: `Bearer ` + your token (one space after Bearer)
3. Click **Add**. Claude lists the dashboard's tools (get_today, list_due, add_assignment, and more).

It now works everywhere you're signed in to Claude, including the Claude iPhone app.

## Things to say
- "What do I have today?" / "What's due this week?"
- "Add a Speech outline due Thursday." It goes to your **Inbox** for a one-tap check, unless you tell Claude "yes, save it" after it reads the details back to you.
- "I finished the Anatomy lab report." Claude checks it off.
- "What's in my Inbox?" / "Approve the AutoCAD one."
- **Food photos:** in the dashboard, Food → 📷 Photo → take a picture of your plate (or a Nutrition Facts label) → Save for Claude. Then tell Claude **"log my food photos."** Claude looks at each picture, estimates every food, shows you the list, and saves it after you say yes.
- "I had 2 eggs, toast and a coffee with milk for breakfast." Claude checks the numbers against the dashboard's food database and logs it after you say yes.
- "How did I eat this week?" Claude looks at your last 7 days (averages, days on goal, protein, streak) and gives you a short check-in.
- "How much protein do I have left today?" / "What did I eat yesterday?"
- "That burrito was a small, not a regular." Claude fixes it after you say yes.

## Fix things and get smart gym advice (Claude does the thinking, free with Pro)
- "On my last back day I actually hit dumbbell row for 12 reps, not 10." Claude looks up the workout, tells you exactly what will change ("Dumbbell row: 60×10 → 60×12"), and fixes it after you say yes.
- "Move my history reading to Friday" / "Add 'bring the calculator' to my algebra test notes." Same thing: Claude shows the change, you say yes.
- "Look at my last month of lifting. What should I change?" Claude reads every set plus the dashboard's coach tips and gives you a full breakdown.
- Works in the Claude iPhone app's voice mode too, so you can just talk.

## Import a syllabus (the big time-saver)
1. Dashboard → **Classes** → on the class, tap **📄 Upload syllabus** and pick the PDF (from Files, email or a download). It shows **Ready for Claude** when done.
2. In Claude, say: **"Import my Speech syllabus."**
3. Claude reads it and sends every assignment, quiz, test and project, with its date, to your **Inbox** as one batch. Grade weights and the late policy come along as a note.
4. Open **Inbox** → check the dates → **Approve all**. Anything with a date Claude couldn't read is flagged so you can fix it.

Photo or scanned syllabus? It shows **"Scan: attach in Claude"**. Attach the photo directly in your Claude chat and say "import this for Speech".

## Safety
- Claude only sees **your** dashboard, through this token. Revoke the token in Settings at any time and the connector stops working.
- Claude never stores your data. Everything lives in the dashboard. Claude is the brain, not a second storage place.
