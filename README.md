# Loci

Loci is a digital scrapbook that lets you revisit memories by **when** they happened on a timeline or **where** they happened on a map.

- **Add a memory.** Choose a place and date, write a short note, and attach up to six photos.
- **Explore your scrapbook.** Open the same memory from a timeline card or a map pin.
- **Share a link.** Anyone with the link can view a new scrapbook. Set a viewer PIN to make it private. Editing requires a separate editor PIN.

## How it works

Next.js and React display the scrapbook. Google Maps and Places power the map and location search. Django checks access and saves entries in PostgreSQL, with photos kept in private storage.

See [How Loci works](architecture.md) for diagrams, a walkthrough of how a memory gets saved, and a guide to the codebase.

## Developer notes

Run these commands from the repository root on macOS or Linux. Use **Node.js 24**, **Yarn Classic**, **Python 3.13** and a running **PostgreSQL** server.

<details>
<summary>Set up local development</summary>

### 1. Install dependencies

```sh
yarn install --frozen-lockfile
python3.13 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
```

### 2. Create the database

If you're starting fresh, run these commands as a local PostgreSQL administrator. Choose a password for `loci_app` when prompted.

```sh
createuser --pwprompt loci_app
createdb --owner=loci_app loci
```

If you already have a database and user, skip these commands and use their details below.

### 3. Configure the app

Copy the example files. The `-n` flag keeps existing settings intact.

```sh
cp -n .env.example .env
cp -n backend/.env.example backend/.env
```

- In `backend/.env`, set `DB_PASSWORD` to the password you chose. The defaults use database `loci` and user `loci_app` on `localhost:5432`. Adjust them if needed.
- In `.env`, keep `DJANGO_API_URL=http://127.0.0.1:8000`. For maps and place search, set `GOOGLE_MAPS_API_KEY` to a browser key with Maps JavaScript API and Places API (New) enabled. Allow `http://localhost:3000/*` in the key's website restrictions. You can leave `GOOGLE_MAPS_MAP_ID` blank for local development.

### 4. Start both servers

In the first terminal, create the database tables and start Django.

```sh
backend/.venv/bin/python backend/manage.py migrate
backend/.venv/bin/python backend/manage.py runserver
```

In a second terminal, start Next.js.

```sh
yarn dev
```

Open [Loci at localhost:3000](http://localhost:3000). On future runs, start both servers again. Repeat `migrate` when new database migrations are added.

</details>

<details>
<summary>Build and preview the frontend</summary>

Complete the local setup first. Leave Django running and stop `yarn dev` with Ctrl+C. Then build and serve the optimized Next.js app.

```sh
yarn build
yarn start
```

Open [localhost:3000](http://localhost:3000). The preview still uses your local Django server and database. Rebuild after changing `DJANGO_API_URL` so Next.js picks up the new API routes.

</details>

<details>
<summary>Run browser tests</summary>

Install the dependencies in step 1 above, then install Chromium.

```sh
yarn playwright install chromium
```

Stop any Next.js dev server running in this checkout, then run `yarn test:e2e`. To run a single file, use `yarn test:e2e tests/e2e/memories.spec.ts`.

Playwright starts Next.js on port 3011 and Django on port 8011. Each run gets a temporary SQLite database and photo directory. The browser uses a Google Maps and Places stub, so no API key is required. Live Google results, map tiles and PostgreSQL locking need separate checks.

GitHub Actions runs the suite on pull requests and pushes to main. Failed runs retain traces for seven days. Open a local failure with `yarn playwright show-trace test-results/<failed-test>/trace.zip`.

</details>
