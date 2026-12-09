# RollW

A tiny Overwatch hero randomizer that floats on your desktop.
Roll one hero for yourself, a 5v5 team, or a 6v6 team.

![RollW rolling a five-stack](docs/roll.gif)

## Download

**[⬇ Download RollW (Windows installer)](https://github.com/Ayay6/RollW-overwatch-hero-picker/releases/latest/download/RollW-overwatch-hero-picker-app-setup.exe)** · [all releases](https://github.com/Ayay6/RollW-overwatch-hero-picker/releases)

Windows 10 / 11, 64-bit. Run `RollW-overwatch-hero-picker-app-setup.exe`; it adds a `RollW-overwatch-hero-picker-app` shortcut to your desktop.

The installer isn't code-signed, so Windows may say *"Windows protected your PC"*.
Click **More info → Run anyway**. It only asks the first time.

Had the older **OW Hero Picker** installed? It's the same app under its old name: uninstall it from *Settings → Apps*.

## Use

| Action | Does |
| --- | --- |
| Click the OW logo | Roll |
| Team button left of the OW logo (solo) | Switch to a team (5v5 or 6v6, whichever you used last) |
| Person button left of the OW logo (team) | Back to solo |
| 5v5 / 6v6 toggle (team) | Switch team size |
| ✕ in the top-right corner | Quit |
| ☀ / ☾ in the bottom-right corner | Switch between a black and a white widget |
| ? in the top-left corner (hover) | Show every mouse action for the current mode |
| ↻ next to the ☀ / ☾ | Fetch the newest hero list now (new heroes show up without reinstalling) |
| Drag any empty spot | Move the widget |

**Solo:** the three role icons under the portrait choose which roles you can get.

**5v5 (1 tank, 2 damage, 2 support) and 6v6 (starts 2-2-2):**

| Action | Does |
| --- | --- |
| Click a slot | Turn that slot on/off |
| Right-click a portrait | Reroll just that hero |
| Double-click a portrait | Lock / unlock that hero |
| Click the role icon under a slot (6v6) | Change its role: Tank → Damage → Support → Flex (any hero) |

No hero is picked twice in one team. 5v5 and 6v6 keep separate teams. Every launch starts in solo with the black widget, and 6v6 starts as 2-2-2. Your 5v5 team and solo roles are kept.

## Build

```bash
npm install
npm run dev          # browser preview at http://localhost:1421
npm test
npm run tauri dev    # the real transparent, always-on-top window
npm run tauri build  # installer in src-tauri/target/release/bundle/nsis/
```

`tauri dev` / `tauri build` need [Rust](https://rustup.rs) and, on Windows,
Visual Studio Build Tools with "Desktop development with C++".

## Hero data

The hero list comes from the [OverFast API](https://overfast-api.tekrop.fr/docs) (unofficial, MIT).
A snapshot ships with the app, and it refreshes in the background at most once a day;
the ↻ button refreshes it right away.
`npm run sync:data` updates the bundled snapshot in `src/data/`.

Portraits load from Blizzard's CDN and are not redistributed here.

Overwatch, the Overwatch logo and its hero art are trademarks/copyright of Blizzard Entertainment.
This is an unofficial fan tool, not affiliated with or endorsed by Blizzard.
