# Edit Lens for Lokalise

Chrome extension that shows what changed in a closed Lokalise task, key by key, with post-edit effort scores on every task card.

- **On each closed card:** TER and chrF, and a **View changes** button
- **On an expanded card:** one row per language with assignee, status, outcomes and scores
- **In the closed task list** (**All closed tasks**, next to Collapse all): every closed task by month, with people, languages, size and scores, plus search, type filter and sorting
- **In the side panel:** every changed key as a red/green diff, inline or split, with author, AI score, TER and chrF, plus search, filters, sorting and CSV export

![The side panel](store/screenshots/1-panel-inline.png)

_Not affiliated with, endorsed or sponsored by Lokalise. Screenshots use invented data._

## Install (unpacked)
1. Download the zip from Releases and unzip it, or clone this repo and use the `extension` folder. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and pick this folder.
2. The settings page opens. Paste a **read-only** Lokalise API token and click **Test and save**.
3. Open or reload a project's Tasks tab: `app.lokalise.com/tasks/<project_id>/`.

Closed cards get TER and chrF columns and a **View changes** button. Expanded cards list each language, and clicking a row opens the side panel on it.

**All closed tasks** above the cards, or the extension's toolbar icon, lists every closed task. The icon works even if nothing appears on the page; in that case, **Copy page diagnostics** at the end of the list copies the page structure (labels, no content, digits masked).

The line on the left of each key shows where its starting text came from, in the same colours as "Where the edits came from". Hover it, or an author, for details.

Shortcuts in the panel: `j` / `k` next and previous key or task, `/` search the task list, `Esc` back to the list or close.

## How it works
| File | Role |
|---|---|
| `extension/background.js` | Holds the token, calls the API (GET only, 5 requests/s, retries on 429) |
| `extension/content.js` | Extends the task cards; reads the task ID from each card's keys link |
| `extension/ui.js`, `styles.js` | Language rows and side panel, in shadow DOM |
| `extension/tasklist.js` | Closed task list in the side panel |
| `extension/lib/` | Word diff, plural forms, breakdowns, CSV |

## What is requested, and when
| Moment | Request |
|---|---|
| A closed card scrolls into view | `/tasks/{id}/edit-metrics` (scores only) |
| A card is expanded | `/tasks/{id}`, for the assignees |
| View changes or a language row is clicked | `/edit-metrics/keys` for that language, changed keys only, 100 per request |
| Next page | The next 100 keys, when they aren't loaded yet (50 are shown per page) |
| Search or Sort by TER | Missing keys if 200 or fewer; otherwise it works on what's loaded and offers "Load all" |
| All or Unchanged filter | The first 100 keys not loaded yet |
| Export CSV | Every key in the filter; Stop cancels it |
| A token is saved | `/projects?limit=1` and `/projects/{id}/contributors/me`, to check it and show whose it is |
| Any page other than `/tasks/...` | Nothing. The extension isn't loaded there |
| All closed tasks or the toolbar icon is clicked | `/projects/{id}/tasks`, closed tasks only, 500 per request |
| A row of that list stays on screen | `/tasks/{id}/edit-metrics`, once. A page has 20 tasks, so 20 requests at most. Stops if the team has scoring off or Lokalise refuses |
| A language is shown | Its flag from `static.lokalise.com`, as Lokalise's own pages do. No token is sent |

## Token protection
The token is saved unencrypted in the Chrome profile, so use a read-only one. Someone with access to your computer account could read it. Other extensions and web pages can't:

- Storage is limited to the extension's own pages and worker. Content scripts can't read it, and the token isn't used if that rule can't be applied.
- Nothing outside the extension can message it (no `externally_connectable` entry, so pages can't connect, and no external message listener, so other extensions get no answer), and no page can frame its settings.
- Finished scores are kept in Chrome's session storage, in memory and out of reach of content scripts, until the browser closes.
- A content security policy lets the extension's own pages and worker connect only to `api.lokalise.com`.
- The unit tests fail if any of these rules is loosened. `node test/hostile.js` loads a hostile extension with broad permissions next to this one and checks that it can't get the token.

## Known limits
- Rows exist only after Lokalise has scored a task, so open tasks have no diff.
- Relies on the Tasks page's `aria-label`s ("Task card", "Created", "Closed at"). If they change, cards are left untouched.
- TER per starting source is a plain mean over edited keys, calculated here. The API has no word counts, so it can differ from the word-weighted figure in the app.
- "Author" is who wrote the final text, per the API. It is "Unknown" when several people worked on the language and nobody can be singled out.
- Classic projects only, not Vantage.

## Develop
No build step and no runtime dependencies.

```
node --test test/unit.test.js      # logic and security rules
node test/e2e.js [screenshot-dir]  # real Chrome against a fake Lokalise (needs Playwright)
node test/hostile.js               # a malicious extension tries to get the token
node test/perf.js                  # cost per page, with and without the extension
node demo/build.js                 # demo/demo.html, a clickable demo with invented data
```

`TD_CHROME` or `TD_CHANNEL` choose the browser for the Playwright scripts. Never load `test/hostile` in your own Chrome.

To release: update `extension/manifest.json` and `CHANGELOG.md`, commit, then push a tag such as `v0.11.0`.

[Privacy policy](PRIVACY.md) · [Changelog](CHANGELOG.md) · [MIT licence](LICENSE)
