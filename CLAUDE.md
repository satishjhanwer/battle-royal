# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Express 5 + Mongoose 9 REST API over a Game of Thrones battles dataset, with JWT auth. `README.md` documents each endpoint with sample payloads and responses.

## Commands

Package manager is Yarn 4 (`packageManager` in `package.json`; `package-lock.json` is gitignored).

- `yarn install`
- `yarn build`: wipes `build/` and transpiles the repo into it with Babel
- `yarn start`: build, then run `build/server.js`
- `yarn lint`: ESLint **with `--fix`**, so it rewrites files. Use `yarn eslint .` to check only.
- `yarn test`: build, then run `test/api.test.js` end to end with Node's test runner. Needs MongoDB on `localhost:27017`; uses and drops its own `battle-royal-test` database. For a single test, after a build: `node --test --test-force-exit --test-name-pattern="stats" ./build/test/api.test.js`

Env vars: `PORT` (default 3000), `DB_URL` (default `mongodb://localhost:27017/battle-royal`), `TOKEN_SECRET` (required; the app throws at startup without it). Nothing loads `.env`; set them in the shell.

## Known breakage (verified 2026-12-30; delete entries as they are fixed)

- **Lint reports `linebreak-style` errors on every line in CRLF checkouts** (`core.autocrlf=true`). Blobs in git are LF.

## Architecture

- `server.js` wires everything. Under `/user/*`, signup and login are public; `GET /user/` applies the token middlewares itself. `/api/*` goes through `tokenMiddleware` (403 if the `x-access-token` header is missing), then `verifyJWTMiddleware` (401 if the token is invalid), then `routes/battle-route.js`.
- `db/mongoose.js` connects as an import side effect; importing `server.js` therefore opens a DB connection and starts listening.
- `/api/stats` is assembled from two aggregation statics on the Battle model, `findMostActiveData` and `defenderSize`. The route treats the most frequent `attacker_outcome` as wins and the second as losses, and returns 500 if the collection has fewer than two outcomes.
- `/api/search` uses query params as Mongo field names, returning 400 for anything that is not a string value on a Battle schema path; only `king` is special, matching attacker or defender. With no params, `$and` is empty and the request returns 500.
- Collection names are set explicitly: `battle` (singular) and `users`.
- `utils/data-import.js` (CSV seeding) is unused and cannot run as is: it expects `app.schema.battles` and `file/battles.csv`, neither of which exists. The `battle` collection must be populated some other way.

Models and routers use `export default`; `db/`, `middlewares/` and `utils/` mix ESM `import` with `module.exports`, which only works when Babel outputs CommonJS.
