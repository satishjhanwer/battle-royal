# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Express 5 + Mongoose 9 REST API over a Game of Thrones battles dataset, with JWT auth. `README.md` documents each endpoint with sample payloads and responses.

## Commands

Package manager is Yarn 4 (`packageManager` in `package.json`; `package-lock.json` is gitignored).

- `yarn install`
- `yarn build`: wipes `build/` and transpiles the repo into it with Babel
- `yarn start`: build, then run `build/server.js`
- `yarn lint`: ESLint **with `--fix`**, so it rewrites files. Use `yarn eslint .` to check only.
- There are no tests or test runner; `yarn test` always exits 1.

Env vars: `PORT` (default 3000), `DB_URL` (default `mongodb://localhost:27017/battle-royal`), `TOKEN_SECRET` (falls back to a secret hardcoded in `utils/token-generator.js`). Nothing loads `.env`; set them in the shell.

## Known breakage (verified 2026-12-30; delete entries as they are fixed)

- **The built app does not start.** `.babelrc` uses `@babel/preset-env` without `modules`, and Babel 8 then leaves `import` untransformed, so Node fails with `ERR_MODULE_NOT_FOUND` on extensionless imports. Setting `"modules": "commonjs"` on the preset fixes it.
- **`yarn build` fails on Windows.** `build-babel` single-quotes its `--ignore` glob and `build` calls it through `npm run`, so `cmd` passes the quotes literally and Babel compiles `node_modules`. Double quotes work.
- **`yarn dev` fails.** `nodemon` and `@babel/node` are not declared dependencies.
- **Every `/api` GET without a body returns 500, even with a valid token.** `verifyJWTMiddleware` sets `req.body.userId`, but `req.body` is `undefined` when no body is parsed.
- **`yarn install --immutable` fails.** `yarn.lock` is out of sync with `package.json` (e.g. `body-parser`).
- **Lint reports `linebreak-style` errors on every line in CRLF checkouts** (`core.autocrlf=true`). Blobs in git are LF.

## Architecture

- `server.js` wires everything. `/user/*` is entirely public, including `GET /user/`, which returns all user documents with password hashes. `/api/*` goes through `tokenMiddleware` (403 if the `x-access-token` header is missing), then `verifyJWTMiddleware` (500 if the token is invalid), then `routes/battle-route.js`.
- `db/mongoose.js` connects as an import side effect; importing `server.js` therefore opens a DB connection and starts listening.
- `/api/stats` is assembled from two aggregation statics on the Battle model, `findMostActiveData` and `defenderSize`. The route treats the most frequent `attacker_outcome` as wins and the second as losses, and returns 500 if the collection has fewer than two outcomes.
- `/api/search` passes query params straight into the Mongo filter as field names; only `king` is special, matching attacker or defender. With no params, `$and` is empty and the request returns 500.
- Collection names are set explicitly: `battle` (singular) and `users`.
- `utils/data-import.js` (CSV seeding) is unused and cannot run as is: it expects `app.schema.battles` and `file/battles.csv`, neither of which exists. The `battle` collection must be populated some other way.

Models and routers use `export default`; `db/`, `middlewares/` and `utils/` mix ESM `import` with `module.exports`, which only works when Babel outputs CommonJS.
