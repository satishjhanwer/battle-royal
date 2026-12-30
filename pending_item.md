# Pending items

Recorded 2026-12-30. **[tested]** = reproduced by running a scratch copy; **[read]** = found by reading the code, not run.
Tick an item in the same commit that fixes it.

## 1. App does not run

- [x] **Built app won't start** [tested]: Babel 8 leaves `import` untransformed. Set `"modules": "commonjs"` on `@babel/preset-env` in `.babelrc` (confirmed to work).
- [x] **Every `/api` GET without a body returns 500, even with a valid token** [tested]: `middlewares/token-middleware.js` sets `req.body.userId` while `req.body` is undefined. Store it on `req` instead; nothing reads it today.
- [x] **`yarn build` fails on Windows** [tested]: use escaped double quotes around the `--ignore` glob in `build-babel` (`package.json`).
- [x] **`yarn dev` fails** [tested]: `nodemon` and `@babel/node` are not in `devDependencies`.
- [x] **`yarn install --immutable` fails** [tested]: `yarn.lock` is out of sync; run `yarn install` and commit the lockfile.

## 2. Security

- [x] **`GET /user/` is public and returns all users with password hashes** [read]: require a token and exclude `password`, or remove the route.
- [x] **JWT secret is hardcoded as a fallback** [read]: in `utils/token-generator.js`. Fail at startup when `TOKEN_SECRET` is unset, and rotate the secret anywhere the fallback was used.
- [x] **Query operator injection** [read]: `/api/search` uses query params as Mongo field names, and `/user/login` passes `req.body.email` into the filter unchecked. Allow only known fields and string values.
- [x] **README shows a sample email and password** [read]: replace with dummy values; if the password was ever real, change it.
- [x] **Stack traces can reach clients** [tested]: non-XHR errors fall through to Express's default handler, which prints the stack unless `NODE_ENV=production`. Return a generic JSON error from `clientErrorHandler`.

## 3. Wrong behaviour

- [x] **Failed login returns 500** [read]: both a wrong password and an unknown email (`user` is null) should return 401.
- [x] **Invalid token returns 500** [tested]: should be 401.
- [x] **`/api/search` with no params returns 500** [read]: not a bug; testing showed it already returned every battle. A test now covers it.
- [x] **`/api/stats` win/loss is guessed by frequency** [read]: it assumes the most common outcome is a win, and returns 500 with fewer than two outcomes. Look outcomes up by value.
- [x] **Password is re-hashed on every user save** [read]: the `pre('save')` hook in `models/user.js` lacks an `isModified('password')` check. Not triggered today, but re-saving an existing user would break their login.

## 4. Tooling and cleanup

- [x] **No tests** [read]: `yarn test` always exits 1. Start with auth, search and stats.
- [x] **Lint fails on CRLF checkouts** [tested]: add a `.gitattributes` with `* text=auto eol=lf`.
- [x] **No working way to load battle data** [read]: `utils/data-import.js` is unused and needs a missing `file/battles.csv` and a nonexistent `app.schema`. Repair it or delete it along with `csvtojson`.
- [x] **Undeclared Babel plugin** [read]: `.babelrc` uses `polyfill-corejs3`, which is only installed transitively. Declare or remove it.
- [x] **Unused code** [read]: the `async` dependency, `comparePassword` in `models/user.js`, and the leftover `console.log(count)` in `routes/battle-route.js`.
- [x] **README deployment section is outdated** [read]: it relies on MLab, which has shut down; check whether the Heroku URLs still work.
