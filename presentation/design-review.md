# Slide design review (Dec 1)

A slide-by-slide check of the deck against a few simple rules for talks:

- **One message per slide.** The title says the point; the rest is the proof.
- **Readable from the back of the room.** Body text 14 pt or more, labels 10 pt or more,
  no extra letter spacing, nothing blurry.
- **Few words.** The speaker notes carry the detail, not the slide.
- **Real screens, whole.** Show the full phone, not cut-out pieces of it.

## What was wrong, deck-wide

| Problem | Why it hurt | Fix |
| --- | --- | --- |
| Talk and Add food screens sat over a frosted, **blurred** page | The top half of three phones looked out of focus | Re-shot with the page behind **dimmed but sharp** |
| Phone images were stored at 600 px wide | Fine on a laptop, soft on a big projector | Frames now keep the full 1170 px |
| App text is small on a slide | Hard to read the screens | Shot at 350 pt wide (same pixels), so text is ~11% bigger |
| Code-font labels had **1 pt extra letter spacing** | Read as "N O V  1 0", weird gaps | Spacing removed |
| Labels at 8.5–10 pt, body at 12–13 pt | Too small from the back | Labels 10–12 pt, body 14 pt+ |
| Cropped "snippet" cards | Looked blocky and pasted-on | Whole phones only |

## Slide by slide

1. **Title**: works. Big name, one-line promise, three numbers, two real phones.
2. **The idea**: had three columns fighting (headline, phone, a 5-row list with
   subtitles, "said / went to" lines). Now: the headline, one sentence, the five areas as one
   evenly spaced line, and the real talk screen.
3. **Rules & stack**: box subtitles were 11.5 pt and repeated the "$0" point. Now only the
   two that add something stay ("MCP connector", "only I see my data").
4. **Roadmap**: six columns × five lines of text with thumbnail phones. Subtitles moved to
   the notes; phones are 25% bigger; commit counts no longer touch the screens.
5. **Today**: rows were pinned to the phone, so the spacing was uneven. Now evenly spaced,
   each line steps once to its spot on the phone.
6. **Talk to it**: works. The table is the readable version of what the phone shows.
7. **The app**: captions were 12 pt and long. Now 15 pt and three words each.
8. **AI for $0**: about 80 words. Cut to the essentials; the CLIP heading breaks on purpose.
9. **Personalized**: subtitles shortened and raised to 15 pt; nothing wraps.
10. **By the numbers**: works. Bars rise one by one; the two big days are labeled.
11. **Hardest bug**: about 75 words, and two text columns repeated the timeline. Now the
    proof is the timeline (what each try was), the log, and the score: 5 guesses, 1 log.
    Later pass: "Stop guessing." was dim gray and the 5 / 1 were thin; both are now bold.
12. **What's next**: seven items with subtitles. Now titles plus a status tag, and the
    Life screen.
13. **Questions**: works. Repeats the title numbers and has the QR code. The site address
    was the smallest text on the slide; it is now 15 pt in lowercase so people can type it.

## Dec 1, later: Ethan's changes

- **Honest cost.** "$0" alone was misleading, since I pay $20 a month for Claude Pro (the AI connector
  and the coding help). The title, numbers and closing slides now say "$0 + $20/mo Claude Pro", and
  slide 3's monthly bill is $20 (Claude Pro; everything else $0). The AI slide says "no API bill".
- **New slide 9: open source.** The free, open-source tools, AI models and data the app is built on,
  with their licenses, plus how AI helped build it. They're installed as packages, never copied.
- **Slide 13 is now about me.** "What I'm fixing right now": the mic and the food camera, the two things
  I use every day. Things I don't need yet (rewards, budgets) are off the slide.
- **Slide 6 is now the flow.** One real sentence → 01 hear (iPhone speech) → 02 split (my parser) →
  03 sort (area, day, class) → 04 review (the phone on the right) → 05 save (Supabase) → each item
  lands on its own page. It plays out step by step, slower than other slides, and the arrows wipe
  in the direction the data moves.
- **"An app, not a website."** Slide 3's rule now says App: a real app on my home screen, and the
  notes explain why that makes it easier to use every day.
