# Examinatooooor

An exam app for students. Next.js on Vercel, with a Postgres database on Supabase.

## First setup

Only the owner can do these steps, because they need the accounts of the owner.

| # | Step | Needed for |
| --- | --- | --- |
| 1 | Install the Vercel CLI and link the repository to a Vercel project | Part 1 |
| 2 | Make the database: install the Supabase integration from the Vercel Marketplace on the free plan. Connect it to all environments | Part 1 |
| 3 | Select a Supabase region near the students. Set the function region of the Vercel project to the nearest region | Part 1 |
| 4 | In the Supabase project, turn the Data API off | Part 1 |
| 5 | Make `BETTER_AUTH_SECRET` and `CRON_SECRET` and add them to Vercel. Set `BETTER_AUTH_URL` to the production address | Part 1 |
| 6 | Get the variables for local work with `vercel env pull`. Add the local-only values to `.env.local` | Part 1 |
| 7 | In the settings of the Vercel team, turn off the use of the project content for AI model training | Part 1 |
| 8 | Make `MCP_ADMIN_TOKEN` and add it to Vercel. Add a different local value to `.env.local` | Part 2 |
| 9 | Install the packages and apply the database schema: `pnpm install`, then `pnpm db:migrate` | Part 1 |
| 10 | Deploy to production. Check that `/api/auth/ok` answers and that a sign-up of a test account works | Part 1 |
| 11 | Connect the agent and call `get_exam_schema` | Part 2 |

- Do the steps in this order. A deployment on an empty database starts, and `/api/auth/ok` answers, but each sign-up and each page that reads data fails.
- A change of an environment variable has an effect only after a new deployment.

### 1. Install the Vercel CLI and link the repository

```bash
npm i -g vercel
vercel login
vercel link
```

The commands with `--type secret` below need the Vercel CLI 64.6 or later (`vercel --version`). The dashboard of Vercel can also add a variable.

### 2. Make the database

1. In the Vercel dashboard, open the project, then Storage (Vercel Marketplace), then Supabase. Install it on the free plan.
2. Connect it to all environments: Production, Preview, and Development.
3. The integration adds `POSTGRES_URL` and `POSTGRES_URL_NON_POOLING`. Check the port of each value: `POSTGRES_URL` is the transaction pooler (port 6543), `POSTGRES_URL_NON_POOLING` is the session pooler (port 5432).
4. In the Supabase dashboard, open the database settings and download the CA certificate (a `.crt` file with PEM text). Add it to all environments:

```bash
vercel env add POSTGRES_CA_CERT --environment production < prod-ca-2021.crt
vercel env add POSTGRES_CA_CERT --environment preview < prod-ca-2021.crt
vercel env add POSTGRES_CA_CERT --environment development < prod-ca-2021.crt
```

The certificate is public, so it does not need the type "Secret". Thus `vercel env pull` can read it again.

### 3. Select the regions

1. When you make the Supabase project, select a region near the students.
2. In the Vercel project, open Settings, then Functions, then Function Region. Select the Vercel region nearest to the Supabase region. The default region of Vercel is in the United States.

### 4. Turn the Data API of Supabase off

In the Supabase project, open Integrations, then Data API, and turn off "Enable Data API". The app reads the database only through its own server.

### 5. Make the secrets and add them to Vercel

Each secret has the type "Secret": Vercel cannot show its value again after you save it.

```bash
openssl rand -base64 32          # copy the output: it is BETTER_AUTH_SECRET of production
vercel env add BETTER_AUTH_SECRET --environment production --type secret

openssl rand -base64 32          # copy the output: it is BETTER_AUTH_SECRET of preview
vercel env add BETTER_AUTH_SECRET --environment preview --type secret

openssl rand -hex 16             # copy the output: it is CRON_SECRET
vercel env add CRON_SECRET --environment production --type secret

vercel env add BETTER_AUTH_URL --environment production    # type the production address, for example https://examinatooooor.vercel.app
```

Do not set `BETTER_AUTH_URL` for Preview: Better Auth then takes the address from the request.

### 6. Get the variables for local work

```bash
vercel env pull .env.local
```

This command replaces `.env.local`. Values of the type "Secret" are not in the file, and values that are set only for Production are not in it. Thus, after each `vercel env pull`, add all local-only values again at the end of `.env.local`:

| Variable | Local value |
| --- | --- |
| `BETTER_AUTH_SECRET` | A value that is different from the value of production: `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` |
| `MCP_ADMIN_TOKEN` | A value that is different from the value of production: `openssl rand -hex 32` (step 8) |
| `CRON_SECRET` | `openssl rand -hex 16`. Necessary only for a call of the maintenance job by hand |
| `POSTGRES_URL` and `POSTGRES_URL_NON_POOLING` | Only for the local database: the values of [Local database](#local-database). The pull writes the addresses of Supabase |

```bash
echo "BETTER_AUTH_SECRET=$(openssl rand -base64 32)" >> .env.local
echo "BETTER_AUTH_URL=http://localhost:3000" >> .env.local
echo "CRON_SECRET=$(openssl rand -hex 16)" >> .env.local
```

Add `MCP_ADMIN_TOKEN` with the command of step 8. A new local token also needs a change of the token that the agent uses for local work.

### 7. Turn off AI model training

In the Vercel dashboard, open the settings of the team, then the data preferences. Turn off the use of the project content for AI model training.

### 8. Make the MCP token

The MCP server at `/api/mcp` is the only way to manage exams. Its token gives full control of all exams and shows all answer keys. Keep it as safe as a root password.

```bash
openssl rand -hex 32          # copy the output: it is the MCP token of production
vercel env add MCP_ADMIN_TOKEN --environment production --type secret
```

Then add a different value for local work to `.env.local`:

```bash
echo "MCP_ADMIN_TOKEN=$(openssl rand -hex 32)" >> .env.local
```

- The token must have 32 characters or more. If `MCP_ADMIN_TOKEN` is not set, or is too short, the server refuses all requests.
- Do not set `MCP_ADMIN_TOKEN` for Preview. The standard Deployment Protection of Vercel puts the preview deployments behind a login, and then an agent cannot call them.
- A change of the variable has an effect only after a new deployment.

### 9. Apply the database schema

```bash
pnpm install
pnpm db:migrate
```

- `pnpm db:migrate` reads `POSTGRES_URL_NON_POOLING` and `POSTGRES_CA_CERT` from `.env.local`. It applies the migrations of `drizzle/` to the Supabase database.
- This is the first TLS connection to Supabase. If it fails with an error of the certificate, check that `POSTGRES_CA_CERT` in `.env.local` contains the full PEM text of the certificate that you downloaded in step 2.
- `.env.local` must contain the addresses of Supabase, not the addresses of the local database.

### 10. Deploy to production

```bash
vercel deploy --prod
```

- The build reads the environment variables (`src/lib/env.ts`). When `POSTGRES_URL` is not on `localhost` or `127.0.0.1`, the build fails until `POSTGRES_CA_CERT` is set in that environment of Vercel. The message names the variable.
- `BETTER_AUTH_URL` must be exactly the address that the students use. With a different address of the same deployment (for example the `*.vercel.app` alias next to a custom domain), the origin checks refuse the sign-in and the saves of the runner.

Then do the checks:

1. `GET /api/auth/ok` answers: `curl https://<production domain>/api/auth/ok`. This check does not use the database.
2. A sign-up of a test account at `https://<production domain>/sign-up` works. This check proves the connection to the database. Delete the test account later (refer to [Operation rules](#operation-rules)).

#### Checks after the first deployment

- After a sign-in, the `rate_limit` table (table editor of the Supabase dashboard) has a row whose `key` starts with an IP address, not with `no-trusted-ip`.
- Vercel accepts the `schedules` block of `vercel.json`: the deployment succeeds with no error about it. If not, use the daily Cron Job of [Maintenance job](#maintenance-job).
- Do one exam in the runner through the production address: the saves and the submit succeed.

### 11. Connect the agent

Keep the token in an environment variable of your computer, for example `EXAMINATOOOOOR_MCP_TOKEN` in the profile of your shell. Then the token is not in the history of the shell. Example for Claude Code:

```bash
claude mcp add --transport http examinatooooor https://<production domain>/api/mcp \
  --header "Authorization: Bearer $EXAMINATOOOOOR_MCP_TOKEN"
```

- Use the production domain, not the address of a preview deployment.
- Do not put a file that contains the token in git. A configuration file of the agent in the repository must use `${EXAMINATOOOOOR_MCP_TOKEN}`, not the value.
- For local work, the URL is `http://localhost:3000/api/mcp` with the token of `.env.local`.

Then ask the agent to call the tool `get_exam_schema`. The result contains the JSON Schema of the exam document, its rules, and an example.

Check the endpoint with curl (the token is in `EXAMINATOOOOOR_MCP_TOKEN`):

```bash
curl -s -X POST https://<production domain>/api/mcp \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -H "Authorization: Bearer $EXAMINATOOOOOR_MCP_TOKEN" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

The answer lists eight tools: the seven exam tools and `create_password_reset_link`. Without the token, the status is 401.

### Environment variables

| Variable | Used for | Environments | Notes |
| --- | --- | --- | --- |
| `POSTGRES_URL` | All database access of the app | All | The transaction pooler of Supabase, port 6543 |
| `POSTGRES_URL_NON_POOLING` | Migrations and database dumps | Local | The session pooler of Supabase, port 5432 |
| `POSTGRES_CA_CERT` | TLS to the database | All | The PEM text of the CA certificate that you download from the database settings of Supabase. Necessary when the database is not on `localhost` |
| `BETTER_AUTH_SECRET` | Better Auth | All | A different value for production and for local work. Make it with `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | Better Auth | Production and local | The address of the app. Do not set it for Preview: Better Auth then takes the address from the request |
| `MCP_ADMIN_TOKEN` | MCP server | Production and local | A different value for each. Make it with `openssl rand -hex 32` (part 2) |
| `CRON_SECRET` | Maintenance job | Production | 16 characters or more. Vercel sends it with each scheduled request |

- `src/lib/env.ts` validates all variables. The app and the build stop with a message that names the variable when a necessary variable is missing or when a value is incorrect. The necessary variables are `POSTGRES_URL`, `BETTER_AUTH_SECRET`, and `POSTGRES_CA_CERT` when the database is not on `localhost`.
- `MCP_ADMIN_TOKEN` and `CRON_SECRET` are optional. Without them, the app operates, but `/api/mcp` and `/api/cron/maintenance` refuse all requests.
- No variable has the prefix `NEXT_PUBLIC_`. The browser gets none of them.
- `.env.local` holds the local values. Git ignores all `.env` files.

### Migrations

- `pnpm db:generate` makes SQL migration files from `src/lib/db/schema.ts`. The files are in `drizzle/` and in git.
- `pnpm db:migrate` applies them. Both scripts read `POSTGRES_URL_NON_POOLING` (and `POSTGRES_CA_CERT`) from `.env.local`.
- **The owner applies a migration by hand before the deployment that needs it.** The build on Vercel does not apply migrations.
- All environments use one database: local work, the preview deployments, and production. Thus a migration changes the database of production immediately.
- After students use the app, make a dump before each migration. Refer to [Backups](#backups).
- A migration must keep the code of the current deployment in operation. Add a column first, deploy, and remove an old column in a later migration.
- For local work, use a test account, not the account of a student. A mistake in local work changes the data of the students.

The order for a change of the database:

1. Make a dump. Refer to [Backups](#backups).
2. `pnpm db:migrate`.
3. Deploy the code that needs the change.

When the Better Auth configuration (`src/lib/auth/auth.ts`) changes, make its schema again, and then make a migration:

```bash
pnpm dlx auth@latest generate --config src/lib/auth/auth.ts --output src/lib/db/auth-schema.ts --yes
pnpm db:generate
```

If `src/lib/db/auth-schema.ts` has no change, `pnpm db:generate` says "No schema changes" and makes no file.

## Local database

For development without the Supabase project, use a local Postgres 18 server in Docker on port 54329: user `postgres`, no password, database `examinatooooor`.

Make it one time:

```bash
docker run -d --name examinatooooor-pg -e POSTGRES_HOST_AUTH_METHOD=trust -e POSTGRES_DB=examinatooooor -p 127.0.0.1:54329:5432 postgres:18-alpine
```

Start it again later, for example after a restart of the computer:

```bash
docker start examinatooooor-pg
```

A Postgres server that you install with a package manager is an alternative. Its data is in `.local/pg`, which git ignores: `initdb -D .local/pg -U postgres --auth=trust`, then `pg_ctl -D .local/pg -o "-p 54329" -l .local/pg.log start`, then `createdb -h localhost -p 54329 -U postgres examinatooooor`.

`.env.local` for the local database:

```
POSTGRES_URL=postgres://postgres@localhost:54329/examinatooooor
POSTGRES_URL_NON_POOLING=postgres://postgres@localhost:54329/examinatooooor
BETTER_AUTH_SECRET=<output of: openssl rand -base64 32>
BETTER_AUTH_URL=http://localhost:3000
CRON_SECRET=<output of: openssl rand -hex 16>
MCP_ADMIN_TOKEN=<output of: openssl rand -hex 32>
```

A database on `localhost` or `127.0.0.1` uses no TLS and needs no `POSTGRES_CA_CERT`.

## Reset a password

The app sends no email. A student who forgot the password asks you, and you make a reset link with the MCP tool `create_password_reset_link`.

1. The student tells you the email address of the account.
2. Ask the agent for a reset link for that address, for example: "Make a password reset link for student@example.com".
3. The agent calls `create_password_reset_link` with the address. Capital letters and spaces at the start and the end are permitted.
4. The tool looks for the account. If no account has the address, the tool returns an error and makes no link. Ask the student for the address of the account.
5. The tool returns the URL of the link, the time when it expires (24 hours later), and the email address of the account as stored.
6. Send the URL in an email to the email address of the account, and to no other address. Thus only a person who can read that mailbox can use the link.
7. The student opens the URL. The app checks the link and opens the page "Set a new password".
8. The student types a new password and selects "Save password".
9. The app stores the new password, makes all links of the account unusable, and ends all sessions of the account on all devices. The student signs in with the new password.

- A link works one time and for 24 hours. A used or expired link shows "This link is not valid. Ask for a new link." Then make a new link.
- A reset stops all other links of the account. A change of the password in the profile also stops them. Before that, each link works until it is used or expires.
- **A reset link gives access to the account.** The result of the tool stays in the records of the agent (the conversation and its transcripts). Keep those records private.
- The app never writes a reset link or its token to its log. The log line of a call has only the tool name, the result, and the duration.
- The request log of Vercel shows the path of a link that a student opened, with its token, for 1 hour. Only you can read that log. A used link does not work again.
- Only the MCP tool can start a reset. The HTTP path `/api/auth/request-password-reset` answers 404.
- For local work, the tool makes a link for `http://localhost:3000`. If the tool says that the link has an incorrect address, set `BETTER_AUTH_URL` to the address of the app and deploy again.

## Backups

Supabase Free has no backups. Make a dump with `pg_dump`:

- before and after an important exam,
- before each migration.

`pg_dump` must have a major version that is equal to or later than the Postgres version of Supabase. Check the Postgres version in the Supabase dashboard (Settings, then Infrastructure), and check `pg_dump --version`.

In the repository, load the values of Supabase:

```bash
vercel env pull .env.local
set -a; source .env.local; set +a
node -e 'const u = new URL(process.env.POSTGRES_URL_NON_POOLING); console.log(u.hostname, u.port)'
```

- `vercel env pull` replaces `.env.local`. Add the local values again after the dump. Refer to step 6 of the first setup.
- The last command shows the host and the port, and not the password. The host must be the session pooler of Supabase (a host of `pooler.supabase.com`) and the port must be 5432. If the host is `localhost`, the dump is of the local database, not of Supabase.

Then, in the same shell, go to a folder outside the repository and make the dump:

```bash
mkdir -p ~/examinatooooor-backups && cd ~/examinatooooor-backups
pg_dump "$POSTGRES_URL_NON_POOLING" --no-owner --format=custom --file=backup-$(date +%F).dump
```

**The dump contains password hashes and session rows.** Keep the file in a safe place. Do not put it in git, and do not send it by email.

## Operation rules

- **A deployment during an exam is permitted.** The endpoints of the runner keep their addresses. A change of their format must stay compatible with the previous deployment.
- **To change the MCP token:** make a new value (`openssl rand -hex 32`), change `MCP_ADMIN_TOKEN` in Vercel, deploy again, and change the environment variable of the agent (`EXAMINATOOOOOR_MCP_TOKEN`). Do this immediately if the token was in a place that is not safe.
- **To delete the account of a student:** delete the row of the student in the `user` table, with the table editor of the Supabase dashboard. The database then deletes the sessions, the attempts, and the leaderboard entries of that student. The first version has no tool for this.
- **To change a display name that is not acceptable:** change the `name` column of that row in the `user` table.

## Limits of the free plans

| Limit | Value | Effect and action |
| --- | --- | --- |
| Supabase: database size | 500 MB | The estimate for the app is less than 50 MB |
| Supabase: pause | After 7 days of low activity | The maintenance job prevents it. If a pause occurs, resume the project in the Supabase dashboard. This is possible for one year |
| Supabase: backups | None | Before and after an important exam, make a dump. Refer to [Backups](#backups) |
| Supabase: connections | 200 pooler clients, 15 database connections | The app uses a small pool |
| Supabase: data that leave the database | 5 GB each month | The estimate for the app is less than 1 GB |
| Vercel: use | Personal and non-commercial | A university project is permitted |
| Vercel: functions | 1,000,000 calls and 4 hours of active CPU each month. 300 seconds for one call | A class of 300 students uses a small part |
| Vercel: request body | 4.5 MB | The exam document has a maximum of 512 KB |
| Vercel: logs | Runtime logs stay for 1 hour | Read the log soon after a problem |
| Vercel: deployments | 100 each day | No effect |

## Maintenance job

`vercel.json` runs the Route Handler `GET /api/cron/maintenance` each hour with Vercel Schedules. The job:

1. finishes each attempt that is "Time ended",
2. deletes the rows of Better Auth that are expired: sessions, verification values (also the reset links), and rate limit counters older than 24 hours,
3. keeps the Supabase project active with its queries, thus Supabase does not pause it.

- The handler accepts a request only with the header `Authorization: Bearer <CRON_SECRET>`. Vercel sends it.
- Each task is safe to run two times. The answer gives the number of rows that each task changed.
- If a task fails, the status is 500, and the list `failed` of the answer names the task. The other tasks still run.
- Check it by hand:

```bash
curl -s https://<production domain>/api/cron/maintenance -H "Authorization: Bearer $CRON_SECRET"
```

Vercel Schedules is a beta feature. If it is not available, replace the `schedules` block of `vercel.json` with a Cron Job of Vercel one time each day (the free plan permits one run each day):

```json
{
  "crons": [{ "path": "/api/cron/maintenance", "schedule": "0 3 * * *" }]
}
```

A student still gets the results of a "Time ended" attempt with the "Show results" button.

## Development

```bash
pnpm install
pnpm dev       # http://localhost:3000
pnpm test
pnpm lint
pnpm build
```

`pnpm build` reads the environment variables, thus `.env.local` (or placeholder values in a CI job) must exist. The build does not connect to the database.
