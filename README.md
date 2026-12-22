# Scoundrel

A pixel art version of the solo card game Scoundrel. Runs in any browser, works offline, and can be added to a phone's home screen.

- Classic 44-card rules
- Daily dungeon with the same card order for everyone
- Guided tutorial, undo, sound, vibration (Android), ranks, trophies and a bestiary

Stats are saved in the browser on each device. Nothing is sent anywhere.

## Run it

It is plain HTML and JavaScript with no build step. Serve the folder, for example with `python3 -m http.server`, and open the address it prints.

## Files

| File | What it does |
|---|---|
| `rules.js` | Game rules, deck shuffling and scoring |
| `art.js` | Pixel art, drawn in code |
| `progress.js` | Ranks, trophies and bestiary, worked out from finished runs |
| `game.js` | Interface, animation, sound, vibration and saved stats |
| `index.html` | Page and styles |
| `sw.js` | Offline support. Change the cache name if you add or rename files |

## Credits

Scoundrel was designed by Zach Gage and Kurt Bieg (2011). This is an unofficial fan version. The font is Jersey 15, under the SIL Open Font License (`jersey-15-LICENSE.txt`).
