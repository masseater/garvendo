# ガルヴェンドの開発

対戦の結果は `src/sim` だけで決まり、`src/view`、`src/view3`、`src/app` はその状態を読んで描く。同じ種と同じ入力から必ず同じ状態になることを、再生と検査の両方が前提にしている。

- `src/sim` では小数、`Math.random`、時刻、`Math.sin` などブラウザで値が変わりうる計算を使わない。長さは `src/tuning.ts` の `U` を掛けた整数で持つ。
- 人物の立体は `tools/sculpt.ts` が `public/body` に書き出す。`pnpm dev` と `pnpm build` が先に実行するので、コミットしない。
- 曲と効果音は `tools/sound` で `public/audio` に書き出す。素材の音源はリポジトリに入れず、出所を `docs/sound-sources.md` に書く。
- 技の数値は `src/sim/cast.ts` にだけ書く。変えたら `tests` と `tools/combos.ts`、`tools/tournament.ts` を通す。1つの乱数列だけで釣り合いを判断すると、別の乱数列で崩れる。
- 当たり判定を変えたら `tools/sheets.cjs` で連続画像を作り、絵と判定が合っているかを見る。
- 人物の姿勢は `src/view/pose.ts`、つなぎ方は `src/view/track.ts`、足の運びは `src/view/gait.ts`、手の形は `src/view/grasp.ts`、宙と床と起き上がりは `src/view/fall.ts`、投げの運びは `src/view/toss.ts`、鎖での振り回しは `src/view/whirl.ts`、近くで引いて頭の上を越えさせる動きは `src/view/sling.ts`、宙で打たれた1枚の形は `src/view/midair.ts`、倒れた相手を見下ろす形と密着したときの構えは `src/view/loom.ts`、勢いとやられの足運びは `src/view3/flesh.ts`、布は `src/view3/cloth.ts`、投げで組み合う2人と体を避ける鎖は `src/view3/clinch.ts`、当たった瞬間に手足と体を合わせるのは `src/view3/contact.ts`、床に触れる面は `src/view3/floor.ts` が受け持つ。変えたら `tests/motion.test.ts`、`tests/impact.test.ts`、`tests/flight.test.ts`、`tests/weight.test.ts` を通し、`tools/film.cjs` で1フレームずつ並べて見る。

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
