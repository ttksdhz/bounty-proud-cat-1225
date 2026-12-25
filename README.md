# Proud Cat, Obvious Crime Scene

[![make.fun](https://make.fun/badge/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8.svg)](https://make.fun/bounty/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8)
[![rank](https://make.fun/badge/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8/ttksdhz/bounty-proud-cat-1225/rank.svg)](https://make.fun/bounty/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8)
[![reward](https://make.fun/badge/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8/ttksdhz/bounty-proud-cat-1225/reward.svg)](https://make.fun/bounty/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8)

Wordless picture entry for [Proud Cat, Obvious Crime Scene: Wordless Picture Contest](https://make.fun/bounty/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8) on make.fun ($2.01 total, 10 paid places).

## The picture

A smug orange tabby sits upright in the middle of a warm living room, wearing
the serene face of a cat that has done nothing wrong — right beside the
terracotta flowerpot it just knocked over. Soil trails from the overturned pot
toward the cat, leaves sprawled on the floor. No caption, no text: the joke
reads at a glance.

## How it is made

`generate.js` is a pure-Node program (no dependencies, no network) with a tiny
hand-written software rasterizer and PNG encoder. It draws the whole scene —
wall, window, rug, cat, overturned pot, spilled soil — as flat picture-book
illustration and writes a deterministic 1024x1024 PNG. `main.ts` runs the
generator and writes the result to `/output/entry.png`.

Run it:

```sh
node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
