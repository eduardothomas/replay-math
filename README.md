# replay-math: deterministic math for JavaScript games

`Math.sin` can give different results in Chrome and in Safari. This library gives the same one in both.

![Two double pendulums start in the same place, one per browser engine. With Math.sin they are together at 25 seconds and apart at 30. With replay-math they never separate.](docs/pendulums.svg)

`sin`, `cos`, `atan2`, `hypot` and a fixed-step clock, with the same bits in every JavaScript engine I have tried. One file, no dependencies.

## Why I made it

I make games in Panama, and one of them is a racing game. If two devices start the same race and get the same buttons, the race has to end in the same spot.

With the native functions nobody promises that. The JavaScript spec leaves `Math.sin` and its friends to each engine. I gave the same 20,000 inputs to V8 (Chrome, Node) and JavaScriptCore (Safari, Bun), both on Linux, and counted the results that weren't identical:

| Function | Different results |
| --- | --- |
| `Math.hypot` | 7,584 (38%) |
| `Math.atan2` | 4,818 (24%) |
| `Math.sin` | 682 (3.4%) |
| `Math.cos` | 681 (3.4%) |

The gap is in the last decimals, so you won't see it in one frame. You will see it after thousands of frames that each start from the previous one. That's the drawing above: same start, same code, two engines.

## Use it

It isn't on npm. Install it from here, or copy `src/index.js` into your project.

```sh
npm install github:eduardothomas/replay-math
```

```js
import { sin, cos, FixedStepClock } from "replay-math";

const clock = new FixedStepClock(60);

function frame(seconds) {
  clock.advance(seconds, (dt) => {
    x += cos(angle) * speed * dt;
    y += sin(angle) * speed * dt;
  });
}
```

The clock runs the same number of steps on a 30, 60, 120 or 240 Hz screen.

Your simulation also has to stay away from `Date`, `Math.random`, `**` and the rest of `Math`. These are safe: `sqrt`, `floor`, `ceil`, `round`, `trunc`, `abs`, `min`, `max`, `sign`, `fround`, `imul` and `clz32`.

## What I learned

- **`hypot` was the worst one, and the easiest to fix.** `Math.sqrt(x * x + y * y)` gives the same answer everywhere, because every engine rounds `sqrt` the same way.
- **You can't check this by looking.** The two pendulums look like one for 28 seconds.
- **Repeatable beats exact.** My `sin` is off by about 3e-13. For a game that's fine, as long as every device is off by the same amount.
- **Count steps, not seconds.** If you add up frame times, a 144 Hz screen and a 60 Hz screen drift apart.
- **Keep one number that must never change.** `fingerprint()` hashes 31,250 results. If a harmless cleanup changes a single bit, the test fails.

## Check your device

```js
import { fingerprint } from "replay-math";

fingerprint();     // "6eb25fcc" everywhere, I hope
fingerprint(Math); // depends on where you run it
```

So far it matches in V8, JavaScriptCore and QuickJS on Linux.

## Help wanted

The most useful thing takes a minute: open `demo/index.html` on your phone, and if the blue number doesn't match, open an issue with the device and the browser. I'd also like to have:

- Results from Firefox, Hermes (React Native) and old Android phones.
- `tan`, `exp`, `log` and `pow`.
- A faster `atan2` that keeps the fingerprint.

Pull requests need `npm test` in green. If a change moves the fingerprint, say why, because it breaks every replay that somebody already saved. I list everyone who helps here in the README.

## Limits

It's for games and simulations, not for science. The largest error I measured against the native functions is about 3e-13 in `sin` and `cos`, and 2e-10 in `atan2`. Beyond ±1e9, or with `NaN` or `Infinity`, `sin` and `atan2` return 0 and `cos` returns 1.

## Credits

Made by [Eduardo Thomas](https://eduardothomas.com), in Panama City. MIT license: use it in anything, free or paid, and keep the copyright line. If it saved you a weekend, a link to [eduardothomas.com](https://eduardothomas.com) is a nice way to say thanks.
