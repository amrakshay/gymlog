<h1 align="center">GymLog</h1>

<p align="center">
  <img src="icons/icon-192.png" width="84" height="84" alt="GymLog icon">
</p>

<p align="center">
  <b>A daily gym &amp; weight tracker that lives on your phone's home screen and works with no internet.</b><br>
  No account. No server. No App Store. Nothing to pay for.
</p>

<p align="center">
  <a href="https://amrakshay.github.io/gymlog/"><b>▶ Open the app</b></a> &nbsp;·&nbsp;
  <a href="#install-it-on-your-iphone">Install guide</a> &nbsp;·&nbsp;
  <a href="#make-it-yours">Make it yours</a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-0f766e">
  <img alt="Dependencies: none" src="https://img.shields.io/badge/dependencies-none-0f766e">
  <img alt="Works offline" src="https://img.shields.io/badge/works-offline-0f766e">
  <img alt="No build step" src="https://img.shields.io/badge/build%20step-none-0f766e">
</p>

---

## What it looks like

| Today | Log | Timer | Stats | More |
|:--:|:--:|:--:|:--:|:--:|
| <img src="docs/screenshots/today.png" width="170" alt="Today screen: attended toggle, gym time, trainer, workout chips and weight"> | <img src="docs/screenshots/log.png" width="170" alt="Log screen: history grouped by month"> | <img src="docs/screenshots/timer.png" width="170" alt="Timer screen: a countdown ring mid-hold with 46 seconds left, duration presets and a pause button"> | <img src="docs/screenshots/stats.png" width="170" alt="Stats screen: attendance, streak, weight chart, workout split"> | <img src="docs/screenshots/more.png" width="170" alt="More screen: backup, workout list, weight goal"> |
| Log the day in a few taps | Your whole history | Hold a plank | Trends and streaks | Backup &amp; settings |

<p align="center">
  <img src="docs/screenshots/stats-dark.png" width="220" alt="Stats screen in dark mode">
  <br><sub>Dark mode follows your phone's setting automatically.</sub>
</p>

---

## Why this exists

It replaces a Google Sheet. A sheet works, but it needs a signal, it is fiddly on a
phone, and dropdown cells are a poor way to log a set between exercises.

GymLog keeps the same columns and the same dashboard numbers, but it is a real
home-screen app: it opens instantly, it needs no network, and every tap saves itself.

**It is a web app, not a native one.** That is the point — a native iOS app signed with
a free Apple ID stops working after 7 days and has to be re-installed from a Mac. This
has no expiry, needs no Xcode and no Mac at all.

---

## Install it on your iPhone

> You need internet **only for this first step.** After that the app runs entirely from
> your phone's own storage.

1. Open **https://amrakshay.github.io/gymlog/** in **Safari**.
   It must be Safari — Chrome and Firefox on iOS cannot add apps to the home screen.
2. Tap the **Share** button (the square with an arrow, in the toolbar).
3. Scroll down and tap **Add to Home Screen**, then **Add**.
4. Close Safari and open **GymLog** from the new icon.

It now runs full-screen with no address bar, and works in aeroplane mode.

### Android

Open the same link in Chrome, then menu **⋮ → Add to Home screen** (or tap the
**Install app** prompt). Same result.

### Desktop

It works in any browser as an ordinary page. In Chrome or Edge you can also use the
install icon in the address bar to get it as its own window.

---

## Using it

**Today** — tap **Attended** or **Missed**, then fill in gym time, whether a trainer was
around, which body parts you trained and your weight. There is no Save button; every tap
is written to storage immediately.

The seven squares across the top are your last seven days — filled teal for attended,
pink for missed, hollow for not logged. Tap any one to go back and fill it in. The
calendar button jumps to any date at all.

**Log** — every day you have logged, newest first, grouped by month. Tap a row to edit
that day.

**Timer** — a hold countdown for planks and similar. Pick a duration (presets from 20
seconds to 3 minutes, or step it up and down), hit Start, and you get a five second
"get ready" count before the clock starts, so you have time to get into position. The
ring drains as you hold, turning amber in the last 30% and red in the last 10%. It
beeps through the lead-in, on the last three seconds and at zero — so you can hold form
with your eyes on the floor instead of on the phone. The screen is kept awake while a
set is running, and the sound can be muted from the header.

**Stats** — attendance rate, attended vs missed, latest weight with net change over the
period, and your current streak. Below that: a weight trend chart, your workout split by
body part, a breakdown of *why* you missed days, trainer availability, and which part of
the day you actually train in. Filter by 30 days, 90 days, 1 year or all time.

**More** — backup and restore, the list of body parts (turn off ones you never use, add
your own), and a weight goal. Set a goal and it appears as a dashed line on the chart and
as a "x kg to go" hint while you are logging.

---

## Your data, and keeping it safe

Everything is stored in `localStorage` on the phone, under the key `gymlog.v1`.
It is **never uploaded** — there is no server to upload it to, and the app makes no
network requests at all once installed.

That privacy has one cost worth understanding:

> **Deleting the home-screen icon deletes your history with it.** iOS treats the app's
> storage as part of the app.

So use the backups:

- **More → Export backup (.json)** — the full fidelity backup. Save it to Files or
  iCloud Drive every few weeks. **More → Restore from backup** reads it back on any
  phone, merging into whatever is already there.
- **More → Export spreadsheet (.csv)** — opens straight in Google Sheets, Numbers or
  Excel if you want the data somewhere else.

---

## Make it yours

The repo ships with three weeks of **made-up sample history**, so a fresh install has
something to show on the Log and Stats screens instead of four empty cards. None of it
is anyone's real data. To run your own copy:

1. **Fork this repo** (or download it and push it as your own).
2. **Clear the sample history.** In [`app.js`](app.js), find the `SEED` array near the
   top and empty it:

   ```js
   const SEED = [];
   ```

   Alternatively, keep it and just tap **More → Erase all data** once on your phone.

3. **Change the defaults** if you like — also near the top of `app.js`:

   ```js
   const DEFAULT_WORKOUTS = ['Chest','Back','Shoulders','Biceps','Triceps','Legs','Abs','Cardio','Full Body'];
   const REASONS = ['Work / Late','Rest Day','Sick / Injury','Travel','Other'];
   ```

4. **Turn on GitHub Pages**: repo **Settings → Pages → Source: Deploy from a branch →
   `main` / `/ (root)` → Save**. A minute later your copy is live at
   `https://<your-username>.github.io/gymlog/`.
5. Install it on your phone with the steps above, using your own URL.

Pages needs the repo to be **public** on a free GitHub account. Only the code is public
— your logged data never leaves your phone either way.

---

## Running it locally

No build step, no dependencies, no bundler. Any static server will do:

```bash
python3 -m http.server 8777
```

Then open `http://localhost:8777`.

While editing, the service worker will keep serving the cached copy. Unregister it in
the browser console first:

```js
(await navigator.serviceWorker.getRegistrations()).forEach(r => r.unregister());
(await caches.keys()).forEach(k => caches.delete(k));
```

### Shipping an update

Bump `CACHE` in [`sw.js`](sw.js) (e.g. `gymlog-v1.0.1`) and push.

Serving is cache-first with a background refresh, so an installed phone takes **two opens**
to show an update: the first open (with a network available) serves the old copy and
re-downloads in the background, and the second shows the new one. The old cache is deleted
on activation. **Logged data is never touched by an update** — it lives in `localStorage`,
not in the cache.

---

## How it is put together

| File | What it is |
|---|---|
| `index.html` | All five screens — Today, Log, Timer, Stats, More |
| `app.js` | State, storage, stats, the SVG weight chart, the timer, CSV/JSON export |
| `styles.css` | Design tokens, light and dark themes, iOS safe-area insets |
| `sw.js` | Service worker — caches the app so it runs offline |
| `manifest.webmanifest` | Home-screen name, icons, standalone display |
| `icons/` | App icons, generated by `tools/mkicon.py` (pure Python, no image libraries) |
| `docs/screenshots/` | The images in this README |

About 1,100 lines in total, all of it vanilla HTML, CSS and JavaScript. The weight chart
is hand-drawn SVG rather than a charting library, which is most of why the whole thing —
app, icons and all — caches in under 70 KB.

**Browser support:** anything current. It needs service workers (iOS 11.3+), CSS custom
properties and `localStorage`. Tested on iOS Safari and Chrome.

---

## Contributing

Issues and pull requests are welcome. It is deliberately small and dependency-free —
changes that keep it that way are much more likely to be merged.

## License

[MIT](LICENSE) © 2026 Akshay. Use it, fork it, sell it, whatever — no warranty.
