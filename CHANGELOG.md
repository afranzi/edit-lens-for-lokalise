# Changelog

## 0.11.0 - 2026-12-23
- New "All closed tasks" button on the Tasks page. The list now shows type, people, languages, size, closing date, outcomes, TER and chrF, grouped by month
- Find tasks by title, language or person, filter by type, and sort by date, keys or words, 20 tasks per page
- Language flags, from Lokalise, in the list, the panel and the task cards
- The panel and its buttons use Lokalise's own theme colours, light and dark
- "Heavy edits" label on tasks with a TER of 0.35 or more, and explanations for TER and chrF
- "Closed tasks" link, or Escape, to go back from a task to the list, with your search and place kept
- Fewer requests: scores load only for rows that stay on screen, are remembered until the browser closes, and aren't asked for when the team has scoring off
- Only closed tasks are requested from Lokalise, instead of all of them
- Fixed: assignees could fail to load on tasks with an empty group
- New look for the settings page, which now asks before removing the token

## 0.10.0 - 2026-12-22
First version in this repository.
- TER and chrF on closed task cards, with a View changes button
- Language rows with assignee, status, outcomes and scores on expanded cards
- Side panel with inline and split diffs, plural forms, source changes, author, AI score, TER and chrF
- A line on each key showing where its starting text came from
- Search, filters, sort by TER, paging and CSV export
- Keys are requested only when needed, and unchanged keys only when asked for
- Settings: token with owner name, default layout, source text and sorting
- Light and dark theme
