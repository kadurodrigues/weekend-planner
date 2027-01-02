# Weekend Planner

A phone-first page for the weekly DFW weekend list. Carlos and Flavia open an unlisted link, scan the weather and the easy plan, then filter the events. There is no account, no database, and no server. Vite bundles the JSON in `data/weekends/` at build time, and Vercel republishes when `main` changes.

The page is not for search engines. `index.html` sends `noindex`, `vercel.json` sets `X-Robots-Tag`, and `public/robots.txt` disallows every crawler. Do not turn on Deployment Protection; access is the unlisted URL itself.

## Scripts

```bash
npm install
npm run dev        # local site
npm run validate   # check data/weekends against the schema
npm test
npm run lint
npm run build      # validates data, typechecks, then builds the static site
```

`npm run validate` is the gate for a new week. It has to exit 0 before a commit.

## For the Friday writer

This section is the contract for the automated Friday run. Follow it exactly. Do not guess missing facts. If a field was not in the research, set it to `null` (or `[]` for `occurrences` and `tags`). Never invent an event, a URL, a time, a price, a drive time, or a street address to make the file look complete.

There is no `current.json`. The site decides which weekend is "this weekend" from the clock in `America/Chicago`. Publishing means adding one file and updating the index.

### Files

| File | Purpose |
| --- | --- |
| `data/weekends/YYYY-MM-DD.json` | One weekend. `YYYY-MM-DD` is the **Saturday**. |
| `data/weekends/index.json` | Every Saturday, newest first. |
| `schema/weekend.schema.json` | Structural JSON Schema for a weekend file. |
| `schema/index.schema.json` | Structural JSON Schema for the index. |

`npm run validate` checks those JSON Schemas' rules and the extra rules below. The JSON Schema files are generated from `src/lib/schema.ts`. Do not hand-edit them.

A finished example is `data/weekends/2026-12-05.json`. A sparse backfill, with only what an older chat message actually said, is `data/weekends/2026-11-14.json`.

### Publish steps

1. Research the Saturday–Sunday weekend the way the Friday roundup already does. Skip sports. Skip anything you cannot verify. Do not repeat last week's one-off picks unless they are still running.
2. Create `data/weekends/YYYY-MM-DD.json`, named with that Saturday. Include every key in the shape below. Use `null` for unknown scalars. Use `[]` when there are no occurrences or tags.
3. Insert that Saturday at the **front** of `weeks` in `data/weekends/index.json`. Leave older dates in place, still newest first, with no duplicates.
4. Run `npm run validate`. Fix every reported `file: message` line. Do not commit a file that fails.
5. Commit only the new weekend file and `data/weekends/index.json` to `main`. Vercel builds from that commit and the new week is on the site. The browser does not fetch a JSON URL.
6. If validation, the commit, or the deploy fails, still send the full chat roundup and say the site was not updated.
7. After a clean publish, the chat message can be the weather, the easy plan, and the site link.

The newest date in the index is the latest publish. It must set `generatedAt`, and a file with `generatedAt` must also set `weather` (Saturday and Sunday) and `easyPlan`. Older backfill files may leave those `null` when the original message did not include them.

### Weekend shape

Keys are required. Do not add keys. Do not omit keys.

```json
{
  "weekOf": "2026-12-05",
  "generatedAt": "2026-12-04T12:37:00-06:00",
  "timezone": "America/Chicago",
  "home": { "city": "Little Elm", "state": "TX" },
  "weather": {
    "summary": "Plan indoor Saturday, outdoor Sunday.",
    "source": null,
    "days": [
      {
        "date": "2026-12-05",
        "label": "Saturday",
        "condition": "storms",
        "highF": 76,
        "lowF": null,
        "outdoorRecommended": false,
        "notes": "Risk of damaging wind, hail, and isolated tornadoes."
      },
      {
        "date": "2026-12-06",
        "label": "Sunday",
        "condition": "sunny",
        "highF": 65,
        "lowF": 42,
        "outdoorRecommended": true,
        "notes": "Sunny, about 42°F at night."
      }
    ]
  },
  "easyPlan": "One sentence itinerary.",
  "events": []
}
```

`home.city` is always `"Little Elm"` and `home.state` is always `"TX"`. `timezone` is always `"America/Chicago"`. Do not put a home street address anywhere in the file.

### Event shape

```json
{
  "id": "2026-12-05-merry-little-elm-christmas",
  "name": "A Merry Little Elm Christmas",
  "category": "holiday",
  "url": "https://example.com/event",
  "image": null,
  "occurrences": [
    { "date": "2026-12-05", "start": "17:00", "end": "21:00", "notes": null }
  ],
  "location": {
    "name": "The Lakefront",
    "city": "Little Elm",
    "address": null,
    "lat": null,
    "lng": null,
    "driveMinutesFromHome": null
  },
  "price": {
    "isFree": true,
    "adultMin": 0,
    "adultMax": null,
    "childNote": null,
    "parkingNote": null,
    "display": "Free"
  },
  "kidFriendly": "yes",
  "kidNotes": null,
  "indoorOutdoor": "unknown",
  "strollerFriendly": null,
  "ticketsRequired": null,
  "status": "scheduled",
  "statusNotes": null,
  "summary": null,
  "tags": []
}
```

`price` itself is `null` when the roundup did not give a price. Do not write `"Price not listed"` into the file; the page does that.

### Field rules

- `weekOf` and the filename are the Saturday (`YYYY-MM-DD`). The validator rejects any other weekday.
- `generatedAt` is an ISO timestamp with the real `America/Chicago` offset for that instant (`-06:00` in winter, `-05:00` in summer). `Z` is invalid. Set it to the time the roundup was produced.
- `id` is `weekOf` plus a hyphen plus a lowercase slug of the name: `2026-12-05-short-name`. Digits are fine. It must stay stable so archive links do not churn. Ids are unique across the whole directory.
- `category` is one of `holiday`, `concerts`, `food`, `outdoors`, `day-trip`. Free or cheap is not a category. One category per event.
- `url` is an `http` or `https` link that was checked, or `null`. Do not fabricate a search URL.
- `image` is `{ "url", "alt" }` or `null`. Use the picture the event page itself publishes (its `og:image`). `url` must be `https`. `alt` is a short description of that picture; use the event name when the page does not describe it. Leave `image` null when there is no picture, or when the only picture shows a part that was canceled or changed. Do not substitute a stock photo. The page hides the photo on changed or canceled events so an old poster does not lead the card.
- `occurrences` lists each day the event runs. `date` is that Saturday or the following Sunday. `start` and `end` are 24-hour `HH:MM` in Central time, with no offset, or `null` when the message did not give a clock time. `end` must be later than `start`. Use an empty array when the day was not stated. An event on both days gets two objects.
- `location.name` or `location.city` is required. The other may be `null`. `address`, `lat`, and `lng` stay `null` until a map exists. `driveMinutesFromHome` is a whole number of minutes from Little Elm, or `null`. "About an hour" can be `60`. "About 15 minutes" can be `15`. "Right at home" without a number stays `null`; put the phrase in `summary`.
- `price.isFree` is `true` only when someone can attend for free. `adultMin` is the lowest adult price (`0` when free). `adultMax` is the top of a stated range, or `null`. Paid add-ons (bleachers, parking) go in `display`, `childNote`, or `parkingNote`, not into `adultMin` when the event can be free. `display` is the exact price phrase from the source, such as `"Free"` or `"$10 adults, free for kids 5 and under"`.
- `kidFriendly` is `yes` (toddler-friendly), `with-caveats` (toddler-OK if…), `no` (not for the toddler, or better as a date), or `unknown` when the message did not say. The toddler-friendly filter keeps only `yes`. Put the caveat in `kidNotes`.
- `indoorOutdoor` is `indoor`, `outdoor`, `either`, or `unknown`. Use `unknown` unless the source said which.
- `strollerFriendly` and `ticketsRequired` are `true`, `false`, or `null`. Use `null` when it was not stated.
- `status` is `scheduled`, `changed`, `moved`, or `canceled`. `statusNotes` is `null` for `scheduled` and required otherwise. Say what changed in the source's words.
- `summary` is a short note from the source, or `null`. `tags` is an array of short lowercase labels, or `[]`.
- `weather.days` uses `label` `"Saturday"` or `"Sunday"` and the matching date. `condition` is a short word from the forecast (`storms`, `sunny`). Temperatures are numbers in Fahrenheit, or `null`. `outdoorRecommended` follows the forecast. `source` is the forecast source, or `null` if it was not named.
- `easyPlan` is the one suggested itinerary, or `null` only on old backfill files.

### How the page reads the fields

The home page shows the weekend for this Saturday in `America/Chicago`: Friday, Saturday, and Sunday count as that weekend, and Monday through Thursday look ahead to the next Saturday. If that file does not exist, the home page says the list is not in yet. Past weekends (Sunday already over) are the archive.

Filters:

- Day uses `occurrences[].date`. Events with an empty `occurrences` array show up only on Sat & Sun, under "Day not listed".
- Category uses `category`.
- Toddler-friendly keeps `kidFriendly: "yes"` only.
- Free keeps `price.isFree === true`. Under $20 also keeps a free event, or an event whose `adultMin` is under 20. A `null` price is hidden for both of those filters and still shows on Any price.
- Distance is ≤20, ≤40, or ≤60 minutes using `driveMinutesFromHome`. Events with `null` drive time are hidden while a distance filter is on.

The card shows `price.display`, `statusNotes`, and `summary` as written. Do not rely on the page to clean up a vague price.

## Stack

Vite, React, TypeScript, and Tailwind. Static files only. Client routes are `/`, `/archive`, and `/w/YYYY-MM-DD`, rewritten to `index.html` by `vercel.json`.
