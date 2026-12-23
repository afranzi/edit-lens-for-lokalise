# Privacy policy

_Edit Lens for Lokalise. Last updated: 23 December 2026._

**Edit Lens has no server. The developer receives none of your data, and nothing is sold or shared.** Your browser talks directly to Lokalise with your own API token.

## What the extension does
It runs only on `https://app.lokalise.com/tasks/*`. There it reads the task links and labels on the page, asks the Lokalise API for the edit metrics of those tasks, and shows them on the page.

## What it handles
- **Your Lokalise API token**, which you paste in the settings.
- **Your name and email in Lokalise**, to show whose token is connected.
- **Task content from Lokalise**: key names, task titles, descriptions and dates, source and translated texts, scores, and the names or emails of authors, assignees and whoever closed a task. It is held in memory while you view it.

## What it stores
In Chrome's local storage, on your computer only: the token, the name and email that belong to it, and your display settings. They aren't encrypted, so use a read-only token. They aren't synced. Finished scores are kept in the browser's memory until you close it, so they aren't requested again. Other task content is never stored, unless you export a CSV file yourself.

**Remove token** in the settings deletes the token, name and email. Uninstalling the extension deletes everything.

## What it sends
Requests with your token go only to `https://api.lokalise.com`, and only read data. Language flags are loaded from Lokalise's own image server, `https://static.lokalise.com`, without your token. There are no analytics, tracking, ads or third-party code.

## Permissions
- `storage`: to save the token and your settings.
- `https://api.lokalise.com/*`: to read tasks and edit metrics.
- Access to `https://app.lokalise.com/tasks/*`: to show them on the Tasks page.

## Contact
Questions or concerns: open an issue at <https://github.com/afranzi/edit-lens-for-lokalise/issues>.
