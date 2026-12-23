# samwise の台帳

このリポジトリに安全策がそろっているかを、正しさの 7 層に沿って 1 行ずつ確かめる表です。`check` はリポジトリの最上位で動かすシェルの 1 行で、終了コード 0 なら `pass` です。表の中の `\|` は `|` と読み替えて実行します。

- 層: 1 形（型と境界）、2 静的解析、3 テスト、4 形式手法、5 実行時、6 フィードバックループ、7 エージェントの判断
- `fail` は安全策がまだ無いという意味で、今動いているものが壊れているという意味ではありません。
- `manual` はコマンドで確かめられない行です。

| id | layer | row | check | status | note |
| --- | --- | --- | --- | --- | --- |
| ts-strict | 1 | TypeScript の strict が有効 | `node -e 'process.exit(JSON.parse(require("fs").readFileSync("tsconfig.json")).compilerOptions.strict===true?0:1)'` | pass |  |
| ts-indexed-access | 1 | 配列や辞書の要素が無い場合を、型が必ず扱わせる（noUncheckedIndexedAccess） | `node -e 'process.exit(JSON.parse(require("fs").readFileSync("tsconfig.json")).compilerOptions.noUncheckedIndexedAccess===true?0:1)'` | fail | いま有効にすると 108 件の型エラーが出る。 |
| lint-ci | 2 | ESLint と CSS の色の検査が、警告 0 件を条件に CI で動く | `grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE 'run: npm run lint$' && node -p 'require("./package.json").scripts.lint' \| grep -qE 'eslint .*--max-warnings=0.*check:css-colors'` | pass |  |
| lint-scripts | 2 | ESLint の対象に scripts/ のリリース用スクリプトも入っている | `node -p 'require("./package.json").scripts.lint' \| grep -qE 'eslint .*scripts/'` | fail | eslint.config.js には設定があるが、npm run lint は src だけを見る。 |
| unused-code | 2 | 使われていないコード（変数、import、export）の検出が CI で動く | `node -e 'process.exit(JSON.parse(require("fs").readFileSync("tsconfig.json")).compilerOptions.noUnusedLocals===true?0:1)' && { grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml; node -p 'const s=require("./package.json").scripts;[s.lint,s.build].join("\n")'; } \| grep -qE '\bknip\b'` | fail | ESLint の no-unused-vars は切ってある。いま noUnusedLocals と noUnusedParameters を有効にすると 17 件出る。 |
| lint-exceptions | 2 | lint や型検査を止めるコメントに、理由、期限、承認者が付いている | `! git grep -nE 'eslint-disable\|@ts-(ignore\|nocheck\|expect-error)' -- src \| grep -vqE -- '-- .+expires [0-9]{4}-[0-9]{2}-[0-9]{2}.*approved-by +[[:alnum:]@]'` | fail | src/main.tsx に 2 か所ある。書き方は AGENTS.md の Exceptions。 |
| rust-lint-ci | 2 | Tauri 側の Rust の clippy が CI で動く | `grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE 'cargo clippy'` | fail |  |
| unit-tests-ci | 3 | vitest のテスト全体が CI で動く | `grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE 'run: npm run check:browser-firmware$' && grep -qE 'vitest\.mjs", "run"' scripts/run-browser-firmware-check.mjs` | pass |  |
| ui-smoke-ci | 3 | 本物の Chromium で画面を描画する smoke テストが CI で動く | `grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE 'run: npm run check:browser-firmware:ui$'` | pass |  |
| rust-tests-ci | 3 | Tauri 側の Rust のテストが CI で動く | `grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE 'cargo (test\|nextest)'` | fail | src-tauri/src/lib.rs に #[test] が 16 個あるが、CI は一度も動かしていない。 |
| property-tests | 3 | キーマップの読み取りと書き戻しを、性質ベースのテストか fuzzing で確かめる | `git grep -qE 'from .(fast-check\|@fast-check/vitest\|@jazzer\.js/core)' -- 'src/*.ts'` | fail |  |
| mutation-tests | 3 | 変異テストが CI で動く | `grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE '\bstryker\b'` | fail |  |
| uf2-model | 4 | UF2 の書き込みと取り出しの結果の判定を、有界な全数探索かモデル検査で CI が確かめる | `git grep -qE 'browserUf2Write' -- '*.tla' '*.qnt' '*.als' '*.lean' '*.dfy' '*verify[_-]invariants.*' && grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE 'tlc\|quint\|alloy\|lake \|dafny\|verify[_-]invariants'` | fail | AGENTS.md によると、取り出しを成功とみなすかどうかの判定が 7 回直されている。 |
| worker-observability | 5 | wrangler.jsonc で Worker の実行の記録（observability）を有効にしている | `node -e 'process.exit(JSON.parse(require("fs").readFileSync("wrangler.jsonc")).observability?.enabled===true?0:1)'` | pass | 設定ファイルだけを見る。公開中の Worker に反映されているかは確かめていない。 |
| error-boundary | 5 | 画面の描画で例外が出ても、白い画面にせずエラーの画面を出す（error boundary） | `git grep -qE 'componentDidCatch\|getDerivedStateFromError' -- 'src/*.tsx'` | fail |  |
| deploy-gated | 5 | 公開用の 2 つの job（Pages と Worker）が、どちらもリリース検査の後にだけ動く | `for j in deploy deploy-browser-firmware-worker; do sed -n "/^  $j:\$/,/^    steps:/p" .github/workflows/pages.yml \| grep -q '^    needs: release-check' \|\| exit 1; done` | pass |  |
| same-command | 6 | CI の検査をすべて動かす 1 つの npm スクリプトがあり、CI も同じものを使う | `grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE 'run: npm run verify$' && node -e 'const s=require("./package.json").scripts.verify??"";process.exit(["check:version","lint","check:browser-firmware","check:browser-firmware:ui"].every(c=>s.split(/ *&& */).includes("npm run "+c))?0:1)'` | fail | スクリプトの名前は verify とする。AGENTS.md は 4 つのコマンドをつないで案内していて、CI の検査の一部しか含まない。 |
| locked-install | 6 | CI の依存パッケージが、すべての job で lockfile どおりに入る | `[ "$(grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -c 'run: npm ci$')" -ge 2 ] && ! grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE 'npm (install\|i)( \|$)'` | pass |  |
| node-version-source | 6 | CI の Node.js の版を .node-version から読む（workflow に版を直接書かない） | `! grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE '^ *node-version: *.?[0-9]'` | fail | pages.yml の 2 か所に 24 と書いてある。 |
| version-sync | 6 | package.json、Tauri、Cargo の版がそろっていて、CI でも確かめる | `npm run -s check:version && grep -hvE '^ *(#\|(- )?name:\|(- )?(run: *)?echo )' .github/workflows/*.yml \| grep -qE 'run: npm run check:version$'` | pass |  |
| actions-pinned | 6 | GitHub Actions がすべてコミット SHA で固定されている | `! grep -hE '^ *(- )?uses: ' .github/workflows/*.yml \| grep -vE 'uses: \./\|@[0-9a-f]{40}( \|$)' \| grep -q .` | fail |  |
| job-timeouts | 6 | このリポジトリの workflow に書いた job すべてに時間の上限がある | `for f in .github/workflows/*.yml; do [ "$(grep -c '^ *runs-on:' "$f")" -le "$(grep -c '^    timeout-minutes:' "$f")" ] \|\| exit 1; done` | fail | garden.yml が呼ぶ再利用 workflow の中の job は、別のリポジトリにあるので確かめていない。 |
| rules-enforced | 7 | AGENTS.md のルール表のどの行にも、機械で確かめる手段がある | `! grep '^\|' AGENTS.md \| tail -n +3 \| grep -vqE '(\.ts\|\.js\|\.mjs\|npm run )[^\|]*[\|]$'` | fail | Direct Mode の書き込み中の扱いの行が「Nothing. Judgment call.」のまま。 |

## 調査の記録

- 2026-12-23: 初回の調査。23 行を追加した（pass 8、fail 15、manual 0）。すべての check を 2 回ずつ実行した。pass の行は、写しの中で安全策を外すと fail になることを、fail の行は、写しの中で安全策を足すと pass になることを確かめた。
