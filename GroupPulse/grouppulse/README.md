# GroupPulse (HTML, CSS, JavaScript + PHP/MySQL)

## Run it with PHP + MySQL (XAMPP)
1. Copy the `grouppulse` folder into `C:\xampp\htdocs\`.
2. Start **Apache** and **MySQL** in the XAMPP Control Panel.
3. Open **http://localhost/grouppulse/index.html** (or just http://localhost/grouppulse/).

The `grouppulse` database and its tables are created automatically on the first visit.
If your MySQL user or password is not the XAMPP default (`root` with no password), edit `config.php`.
You can also import `database.sql` by hand in phpMyAdmin.

## Open it directly (no server)
Double-click `index.html`. The app works exactly as before and saves data in the browser's LocalStorage.
PHP and MySQL are only used when the site is opened through Apache (`http://localhost/...`).

## How it works
Entry point: `index.html`. All pages are the original HTML files, and the CSS and UI scripts are unchanged.
Only the data layer (`js/storage.js`) talks to PHP.

```
Browser (unchanged pages + UI JS)                   Server (PHP)
---------------------------------                   ------------------------------------------
page loads -> js/storage.js  ── GET api.php ──>     gp_state() reads MySQL -> JSON
user action -> GP.* function ── POST api.php ──>    validate -> one transaction -> MySQL
```

1. **Loading:** when a page opens over `http://`, `storage.js` requests all data from `api.php`
   before the page renders. If PHP is not available (the file was opened from disk, or the server
   does not run PHP), it uses LocalStorage instead.
2. **Saving:** every `GP.*` function behaves the same as before. It also sends the change to `api.php`
   as an operation (`upsert`, `delete` or `reset`). All changes from one click go in one request.
3. **Validation:** `api.php` checks everything again on the server: required fields, lengths, dates,
   hours 0.5–500, allowed status and priority values, unique student IDs per project, and that an assignee
   belongs to the same project. If a change is rejected, nothing is saved, the user sees the reason
   and the page reloads to show the stored data.
4. **Selected project:** remembered per browser in the `gp_project` cookie.
5. **Relations:** foreign keys handle cleanup. Deleting a project deletes its members, tasks and history.
   Deleting a member leaves their tasks unassigned.

## Files
| File | Purpose |
|---|---|
| `index.html`, `dashboard.html`, `team.html`, `tasks.html`, `workload.html`, `activity.html` | Pages (original HTML) |
| `api.php` | JSON API: `GET` returns all data, `POST {ops:[...]}` saves changes |
| `includes/db.php` | PDO connection; creates the database and tables on first run |
| `includes/data.php` | Reads state, validates and writes each record type |
| `config.php` | Database settings |
| `database.sql` | Table definitions |
| `css/style.css` | Styles (unchanged) |
| `js/storage.js` | Same `GP` API as before, synced with PHP when available |
| `js/*.js` | Page scripts (unchanged apart from page links) |

## Security notes
- All SQL uses PDO prepared statements, so it is protected against SQL injection.
- The UI inserts text with `textContent` only, so stored text cannot inject HTML.
- `api.php` only accepts `application/json` POSTs. Other websites cannot send these without a CORS preflight.
- There is no login, same as the original app. Anyone who can open the site can edit the data.
