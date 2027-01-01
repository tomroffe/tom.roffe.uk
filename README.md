# tom.roffe.uk

My personal site: CV, GPG identity and a blog. Next.js, with PostgreSQL for the
blog and the CV editor. Without a database the home page, CV and identity still
work.

## Run it locally

With Docker, at <http://localhost:3001>:

```
make build-development start-development
```

Or with Node 24, at <http://localhost:3000>:

```
docker compose -f docker/development/compose.yaml up -d postgres
cp .env.example .env.local      # then fill in the two secrets
npm ci
npm run dev
```

Run `npm ci` again whenever `package-lock.json` changes. In Docker, rebuild with
`docker compose -f docker/development/compose.yaml up -d --build -V`.

## Settings

| Variable             | What it is                                                     |
| -------------------- | -------------------------------------------------------------- |
| `DATABASE_URL`       | PostgreSQL. Tables are created and updated when the app starts |
| `BETTER_AUTH_URL`    | The site's exact address. Passkeys only work on this one       |
| `BETTER_AUTH_SECRET` | Signs sessions: `openssl rand -hex 32`                         |
| `ADMIN_SETUP_TOKEN`  | Only while creating the first passkey: `openssl rand -hex 32`  |

## Write a post

Sign in at `/admin`. Posts are Markdown, with tables, task lists and highlighted
code. HTML is shown as text. Images can be PNG, JPEG, WebP or GIF, up to 2 MB,
and are kept in the database.

- Drafts save by themselves. Edits to a public post stay private until you
  press **Publish changes**.
- **Publish → Later** schedules a post, in London time.
- **Save** also adds a version to the post's history. The last 50 are kept.
- **More → Private preview link** lets someone read a draft without signing in.

Each server caches what visitors see for a minute, so a change can take that
long to appear everywhere.

## Passkeys

**The first one:** set `ADMIN_SETUP_TOKEN`, restart, open `/admin/setup` and
enter the token. The page closes for good once a passkey exists. Then remove the
token.

**Another device:** on one that is signed in, choose **Admin → Account → Link
another device**. Open `/admin/link` on the new device and enter the code. It
works once, for 10 minutes.

**If every passkey is lost:** delete them in the database, then do the above
again.

```sql
DELETE FROM passkey; DELETE FROM session;
```

## Edit the CV

Under Admin → CV. Changes are a draft until you press **Publish**, and every
published version can be restored.

`app/cv/data.json` is shown until the first version is published, and whenever
the database can't be read after a restart. To bring it up to date, choose
**More → Export JSON** and commit the file.

The PDFs are made by hand: publish, open the CV, choose a style, print it as a
PDF and upload it under Admin → CV → PDFs. The files in `public/` are used for
any style without an upload.

## Change the database

Edit `db/schema.ts`, run `npm run db:generate` and commit the new files in
`db/migrations`. During a release the old version runs beside the new one for a
moment, so do not remove or rename a column that it still uses.

## Test

```
npm run lint && npm run typecheck && npm test
```

The database tests are skipped unless `TEST_DATABASE_URL` points to an **empty**
database. They delete everything in it.

## Release

1. Change the version: `npm version --no-git-tag-version <version>`.
2. Merge to `master`. GitHub Actions publishes `latest`, the commit and the
   version to `ghcr.io/tomroffe/tom-roffe-uk`. An existing version is never
   replaced.
3. In `household-infra`, set the version in
   `projects/tom-roffe-uk/compose.yml.j2` and run `site.yml`.

`make build-push-multiarch` publishes from your own machine instead.
