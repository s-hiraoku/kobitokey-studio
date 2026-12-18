# Agent rules

Before you push, run what CI runs (Garden Verify and the Pages release gate):

```sh
npm run check:version && npm run lint && npm test && npm run build
```

`npm run lint` is ESLint plus `check:css-colors`.

## Rule table

Each rule comes from a mistake agents made here more than once. Prefer a rule
that a check enforces. When you are corrected, fix the mistake and add or tighten
a row. If the row was already here and nothing enforces it, add enforcement in
the same change. Drop a row once its mistake can no longer happen.

| Rule | Why (past mistakes) | Enforced by |
| --- | --- | --- |
| Colours in `src/styles.css` are `var(--token)`. New tokens go in `:root` **and** the two dark blocks (`:root[data-color-scheme="dark"]`, `prefers-color-scheme: dark`). | Dark mode re-fixed in 1533ea2, c7e8951, b7b0cd1, 2655959, 34f13be | `scripts/check-css-color-tokens.mjs` (in `npm run lint`). Existing literals are a baseline in `scripts/css-color-baseline.json` that may only shrink (`--update` after removing some). |
| Compare key bindings with `sameBinding()` from `src/lib/directKeymap.ts`, never `===`. | Untouched keys shown as changed: 1ca4135, da27a58, PR #11, PR #19 | ESLint `no-restricted-syntax` in `eslint.config.js` |
| Bump the version with `npm run set:version -- <x.y.z>`, not by hand. | Cargo.lock left behind (PR #41) | `npm run check:version` |
| UF2 write and eject outcomes live only in `src/lib/browserUf2Write.ts`. Change one only together with its row in `browserUf2Write.test.ts`. | Eject-as-success flipped back and forth in 959855b, 0c26dfb, 5bface8, 070038d, 6f9ddd0, aad856e, 8055318 | `src/lib/browserUf2Write.test.ts` |
| Direct writes in flight: drop stale *feedback* when the user moves to another key, but never abort a batch already writing, and keep the keys that were written if a later one fails. | PR #9, PR #18 | Nothing. Judgment call. |
| No `alert` / `confirm` / `prompt`. Ask through `FlashConfirmationDialog` or an in-page message. | Browser dialog removed in 0ccaf6c to unblock the release gate | ESLint `no-restricted-properties` / `no-restricted-globals` in `eslint.config.js` |

## Exceptions

An exception goes on the offending line with a reason, an expiry date and the
human who approved it, for example:

```css
color: #ffd458; /* color-literal-ok: brand keycap gradient expires 2027-03-01 approved-by s-hiraoku */
```

For ESLint: `// eslint-disable-next-line no-restricted-syntax -- <reason>, expires YYYY-MM-DD, approved-by <human>`.
