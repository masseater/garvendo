# 影も体の開発

対戦の結果は `src/sim` だけで決まり、`src/view` と `src/app` はその状態を読んで描く。同じ種と同じ入力から必ず同じ状態になることを、再生と検査の両方が前提にしている。

- `src/sim` では小数、`Math.random`、時刻、`Math.sin` などブラウザで値が変わりうる計算を使わない。長さは `src/tuning.ts` の `U` を掛けた整数で持つ。
- 技の数値は `src/sim/cast.ts` にだけ書く。変えたら `tests` と `tools/combos.ts`、`tools/tournament.ts` を通す。1つの乱数列だけで釣り合いを判断すると、別の乱数列で崩れる。
- 当たり判定を変えたら `tools/sheets.cjs` で連続画像を作り、絵と判定が合っているかを見る。

## 確かめる

```sh
pnpm check
pnpm test
node tools/tournament.ts 50 evidence/tournament.json
node tools/combos.ts 40 evidence/combos.json
node tools/pressure.ts
pnpm build && pnpm exec vite preview --port 5300
node tools/e2e.cjs http://localhost:5300/
```
