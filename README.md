# Ember Derby

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/weni2601/ember-derby-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/weni2601/ember-derby-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A six-a-side night derby at a small harbour stadium: the Ember Foxes in
orange against the Harbour Kites in teal, on one floodlit pitch with packed
terraces at both ends. You run the Foxes against a pressing, passing Kites
side over a full 90-minute clock compressed into about three real minutes.
Build moves with ground passes, sprint into space while your stamina lasts,
charge a rising shot past a diving keeper, and win the ball back with timed
tackles. Goals set the crowd jumping under confetti; throw-ins, corners and
goal kicks keep the match flowing to the full-time whistle and a rematch.

## Controls

- **WASD / arrow keys** — move the highlighted Fox
- **Mouse** — aim passes and shots (dashed line shows the target)
- **Left click** — ground pass toward the aim marker (or tackle when defending)
- **Hold Space or right mouse, release** — charged shot that rises off the turf
- **Shift** — sprint, draining the stamina bar
- **F** — tackle / press for the ball
- **Q** — switch to another Fox
- **P** — pause · **R** — restart · **Enter** — rematch after full time

Sound (whistle, kicks, crowd) is synthesised in the browser and starts on
your first click or key press. The game is plain static files under `game/`
with no network requests; serve that folder with any static server and open
`index.html`. Adding `?demo=<seed>` to the address runs a repeatable
AI-versus-AI match instead.
