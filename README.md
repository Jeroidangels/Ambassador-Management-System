# Jeroid Angels: clickable demo

A working front-end demo of the ambassador dashboard, for internal review. It covers both roles and all 14 designed screens. The core loop works for real in the browser: an ambassador submits proof, an admin reviews it, and points and the leaderboard update.

**Everything is sample data.** It is stored only in the browser of whoever opens the demo. Nothing is sent anywhere, and there is no backend.

## Open it

- **Online:** the live demo is published with GitHub Pages at `https://<github-user>.github.io/<repo-name>/` (the link is in the repository's About box).
- **On your computer:** download or clone this repository, then open `index.html` in Chrome, Edge, Safari or Firefox.
- **Share a link:** drag the whole `demo` folder onto <https://app.netlify.com/drop>. You get a public link in a few seconds. Vercel and GitHub Pages also work, because it is plain static files with no build step.

Each person who opens the link gets their own copy of the data. Use **Reset demo data** in the sidebar to start over.

## A 3-minute walkthrough

1. Choose **Ambassador** (Adaeze Okafor, UNILAG).
2. On **My Tasks**, open *Quote-tweet the Crypto Swap launch thread*, paste any `https://` link, add any image and choose **Submit for review**.
3. Choose **Switch to admin** in the top bar (Haleem Taiwo, Campus Coordinator).
4. Open **Review Queue**. Adaeze's submission is at the bottom (oldest first). Select it and press **A** to approve, or use the buttons. **J** and **K** move through the list, **R** requests a redo, and **X** rejects. Redo and reject need feedback.
5. Choose **Switch to ambassador**. Points, rank, recent activity and the notification bell have updated.
6. Other things worth trying:
   - **Tasks → New task:** target one campus and watch the audience count change.
   - **Ambassadors:** open Adaeze, then verify her pending referral and record one more. The referral task completes itself at 5.
   - **Support Tickets:** reply to a ticket using a template.
   - **Announcements:** schedule an announcement, or publish one and pin it.

## What works and what is simulated

| Works in the demo | Simulated or not included |
|---|---|
| Task create, edit, duplicate, archive, with targeting for all, a campus or one person | Real sign-in. The first screen is a role picker on purpose, so a shared link can't pass for a Jeroid login page |
| Proof forms that change by proof type, with validation and image upload (shrunk and kept in the browser) | Email, WhatsApp and Telegram delivery. Alerts are logged in **Notifications → Delivery log**. Email shows as "sent (demo)", and WhatsApp and Telegram show as "skipped: provider not configured" |
| Review queue with approve, redo and reject, version history and keyboard shortcuts | The referral webhook. Admins can record and verify sign-ups by hand from an ambassador's profile instead |
| Points ledger: every point has a reason. Manual adjustments need a reason | Scheduled jobs. Scheduled announcements publish the next time a page loads after their time |
| Tiers, leaderboard with a campus filter, inactive and slowing flags, nudges | Password reset and the apply form |
| Analytics with 4, 8 or 12 week ranges, plus CSV exports (report and ambassadors) | Row-level security. The demo hides admin pages from ambassadors (try an admin URL as an ambassador), but this isn't a security boundary |
| Support tickets: threads, templates, resolve, referral check card | |
| Mobile layout: bottom tab bar, tables become cards, dialogs become full-screen | |

## Design changes from the mockups

The layouts, brand colours (navy, blue, cyan), Poppins and the logo are unchanged. These generic-looking patterns were replaced:

- **Icons:** one consistent set, [Phosphor](https://phosphoricons.com) (MIT licence), used only where an icon identifies a task type or an action. The coloured icon squares on every card and row are gone.
- **Headline numbers:** the four separate stat cards with icon squares are now one panel split by dividers. Each number links to the screen behind it.
- **Gradients:** the gradient banner, podium and progress bars are now solid brand colours.
- **Avatars:** all ambassadors share one neutral avatar style. Only you are highlighted, so colour no longer suggests meaning it doesn't have.
- **Colour:** used only for status and urgency (overdue, due within 24 hours, inactive), never for decoration.
- **Wrong icons:** dropdowns used a filter funnel instead of a chevron, and "Pin" used a map pin. Both fixed.
- **Leaderboard trend:** shows places moved (▲2, ▼1) instead of an arrow alone.
- **Sign-ups chart:** the decorative sparkline under the referral code is now an 8-week bar chart with labels.

## Files

- `index.html`: entry point
- `styles.css`: design tokens and components
- `app.js`: screens and interactions
- `data.js`: sample data, generated relative to today so dates always look current
- `assets/`: logo, plus the Poppins font (Open Font License)
- `vendor/phosphor/`: icon font (MIT)

Data and field names follow `BUILD_PROMPT.md` section 4, so the logic carries over to the Next.js and Supabase build.
