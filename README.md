# Weasels in Ties

**Play it now: [weaselsinties.com](https://weaselsinties.com)**

A modern, phone-first way to play the board game Secret Hitler online with 5 to 10 friends.
No accounts: create a room, share the link, play. The host can fill empty seats with computer
players, so one person can try a whole game.

## Layout

| Folder | What lives there |
| --- | --- |
| `src/engine/` | Game rules. Pure functions, no dependencies, no I/O. |
| `server/` | Node server: rooms, live updates over WebSocket, reconnecting. |
| `web/` | The site (Preact, built with Vite). |
| `test/` | Tests that cross folders, including full games over real sockets. |

Node runs the TypeScript directly, so relative imports carry the `.ts` extension and
only erasable syntax is allowed (no `enum`, no parameter properties).

## Run it

```sh
npm install
npm run build && npm start    # http://localhost:3000
npm test && npm run typecheck
```

While working on screens, run `npm run dev` and `npm run dev:web` side by side.

## Credit and licence

This is an unofficial adaptation of [Secret Hitler](https://www.secrethitler.com), a game
created by Mike Boxleiter, Tommy Maranges and Mac Schubert, © 2016-2021 Goat, Wolf, & Cabbage,
and licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). It is not affiliated
with or endorsed by them. Changes: adapted for online play, with original artwork and wording.
This project is non-commercial and shared under the same licence; see `LICENSE`.

The built site also contains Preact and a Vite script (MIT) and the Barlow fonts (SIL Open Font License), which keep
their own licences. Their notices are in `web/public/licences.txt`; update it when a package that
ends up in the browser is added or changed.

## Put it online

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/gauravraher/secret-hitler-online)

`render.yaml` describes the site for [Render](https://render.com). Any host that runs Node 22
and allows WebSockets also works: build with `npm ci --include=dev && npm run build`, run
`npm start`, and set `PORT`. Run a single copy, because rooms live in memory. Set
`BACKUP_SECRET` to a long random value and games survive a restart: each player's browser keeps an
encrypted copy of the room that only the server can open. Without it, a restart ends them.

Set `NYE_PASSCODE` to open the private room at `/nye`. Friends who know the passcode always meet
there; without the setting the room stays closed. Capitals and spaces don't count. Never put the
passcode in this repository, which is public. A new passcode takes effect when the server restarts.

The room can also know the friends by name and picture. Add a secret file called `nye-friends.txt` on
Render, holding `[{"name": "Ada", "picture": "<WebP in base64>"}]`. It is sent only to people who
typed the passcode, and must not be put in this repository either.

The private room has a scoreboard. The server stores nothing lasting, so each friend's browser keeps
an encrypted copy of every finished game, and the server joins the copies as friends come back.
The copies are locked with `BACKUP_SECRET`, or with the passcode if that is not set. A copy the server
cannot open is kept in the browser, so scores come back if the old value does.

Once the site has its own address, set `SITE_URL` to it, such as `https://example.com`. Search
engines are then told to use it, and visitors to any other address are sent there.
