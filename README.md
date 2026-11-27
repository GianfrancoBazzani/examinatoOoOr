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
| 6 | Get the variables for local work with `vercel env pull`. Add a local `BETTER_AUTH_SECRET` to `.env.local` | Part 1 |
| 7 | In the settings of the Vercel team, turn off the use of the project content for AI model training | Part 1 |

- A change of an environment variable has an effect only after a new deployment.
- After the first deployment, check that `GET /api/auth/ok` answers: `curl https://<production domain>/api/auth/ok`.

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

This command replaces `.env.local`. Values of the type "Secret" are not in the file. Then add the local values at the end of `.env.local`:

```bash
echo "BETTER_AUTH_SECRET=$(openssl rand -base64 32)" >> .env.local
echo "BETTER_AUTH_URL=http://localhost:3000" >> .env.local
```

Use a value for local work that is different from the value of production.

### 7. Turn off AI model training

In the Vercel dashboard, open the settings of the team, then the data preferences. Turn off the use of the project content for AI model training.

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

- `src/lib/env.ts` validates all variables. If one is missing or incorrect, the app stops with a message that names the variable.
- No variable has the prefix `NEXT_PUBLIC_`. The browser gets none of them.
- `.env.local` holds the local values. Git ignores all `.env` files.

### Migrations

- `pnpm db:generate` makes SQL migration files from `src/lib/db/schema.ts`. The files are in `drizzle/` and in git.
- `pnpm db:migrate` applies them. Both scripts read `POSTGRES_URL_NON_POOLING` (and `POSTGRES_CA_CERT`) from `.env.local`.
- **The owner applies a migration by hand before the deployment that needs it.** The build on Vercel does not apply migrations.
- All environments use one database. Thus a migration changes the database of production immediately. After students use the app, make a dump with `pg_dump` before each migration.
- A migration must keep the code of the current deployment in operation. Add a column first, deploy, and remove an old column in a later migration.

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
```

A database on `localhost` or `127.0.0.1` uses no TLS and needs no `POSTGRES_CA_CERT`.

## Development

```bash
pnpm install
pnpm dev       # http://localhost:3000
pnpm test
pnpm lint
pnpm build
```

`pnpm build` reads the environment variables, thus `.env.local` (or placeholder values in a CI job) must exist. The build does not connect to the database.
