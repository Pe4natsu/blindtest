# Blind Test mini-app

A blind test to play alone or with friends, that runs entirely in the browser: a static [Vue](https://vuejs.org/) site that can be hosted for free on GitHub Pages.

- The **host** creates a room. Their browser runs the game (players, scores, answer checking).
- **Players** join from any device with the room code or invite link. Browsers talk to each other peer-to-peer over WebRTC ([PeerJS](https://peerjs.com/)).
- **Songs are links**: YouTube videos or direct links to audio/video files. Every device streams the song itself, so everyone hears it, even remotely.

[uv](https://docs.astral.sh/uv/) manages the Python tools that build and check song lists.

## How a game works

The home page is a short menu: **Solo mode**, **Multiplayer** (host or join a game) and **Song editor**.

### Multiplayer

1. Choose **Multiplayer**, then **Host a game**. Pick a username and **Create a room**. Share the room code or the invite link, which is simply the site address followed by the code, e.g. `https://<user>.github.io/blindtest/K7M2Q`. The host's address bar shows it too.
   For a private game, give the room a **password** when creating it, or set one in the lobby. Players then need it to join, and a change applies to the next people who join. The password stays in the host's browser: it is never sent to players, and only a hash of it is saved, so it can't be shown again after a refresh.
2. In the lobby, load a song list and adjust the settings (number of songs, snippet length, time to guess, typos allowed…), then **Start the game**.
3. For each song the host clicks **Play**: every device plays a snippet, and the guessing timer starts once everyone's song is playing. YouTube may show some players an ad first, so the timer waits for them, up to 20 seconds. Those who already hear the song can answer meanwhile. Players type the title. Case, accents and punctuation don't matter, and typos are tolerated: up to 2 in titles of 5 to 9 characters, 4 in longer ones (two swapped letters count as one). A guess that is closer to another title of the song list is refused, so "Naruto" doesn't pass for "Boruto". Everyone can see who has found it. A player who has no idea can **Give up**, which ends their time for this song.
4. Once every player has found the song, given up or run out of time, the host can click **Reveal** to show the video and the answer, then **Next**.
5. At the end, the ranking is shown and the host can start a new game. The host can also click **End game** at any time: the ranking then counts only the songs played so far.

Keep the host's tab open: closing it ends the room. Everyone, host included, can refresh the page and go straight back into the game: scores and the timer are kept. Players who lose their connection reconnect by themselves.

### Solo mode

Choose the songs and options, then **Start the game**. Songs start by themselves, the timer waits for the end of any YouTube ad (up to a minute), and the answer shows up once you find it, give up or run out of time. The game runs entirely in your browser, without the PeerJS server, and survives a page refresh.

## Song lists

A song list is a JSON file. The full form:

```json
{
  "songs": [
    { "url": "https://www.youtube.com/watch?v=XXXXXXXXXXX", "answers": ["My Hero Academia", "Boku no Hero Academia"], "start": 45 },
    { "url": "https://media.example.com/songs/naruto-op1.mp3", "answers": ["Naruto"] }
  ]
}
```

- `url`: a YouTube link (`youtube.com/watch?v=…`, `youtu.be/…`, `/shorts/…`) or a direct link to an `.mp3`, `.mp4`, `.webm`… file. Use `https://` links: browsers block `http://` media on an `https` site.
- `answers`: every accepted answer. The first one is displayed at the reveal.
- `start` (optional): where the snippet starts, in seconds. A `?t=90` in a YouTube link works too. Otherwise a random start is used.

Or the shorthand dict: the key holds the answers separated by `_`, the value is one link or a list of links:

```json
{
  "Naruto": "https://youtu.be/XXXXXXXXXXX",
  "Attack on Titan_Shingeki no Kyojin": ["https://youtu.be/YYYYYYYYYYY", "https://youtu.be/ZZZZZZZZZZZ"]
}
```

The host can load a list in the lobby from:

- **the bundled list**: put it in `src/frontend/public/songs.json` and it is deployed with the site;
- **a JSON file** from their computer;
- **a URL**, e.g. the "raw" link of a GitHub Gist.

The last list used is remembered by the host's browser.

### Editing a list in the app

**Song editor** on the home page, or **Edit the list** when preparing a game (a room and its players stay), opens the current list. Each song has its link, its accepted answers (one per line, the first one is displayed at the reveal) and an optional start time. Long lists are split into pages; choose how many songs each one shows.

- **Save as .json** downloads the list and uses it for your games. To deploy it with the site, put the file in `src/frontend/public/songs.json`.
- **Use this list** uses it without downloading it.
- **Open a .json file** and **New list** start from another list.
- **List from playlist** starts a list from a public or unlisted YouTube playlist, with one song per video (YouTube gives the first 200 at most). Each answer is guessed from the video's title, so check them and add the other accepted answers. Videos that were removed, are private or can't be embedded are skipped.

> Some YouTube videos (often official music videos) don't allow being embedded in other sites and won't play. `blindtest-songs validate --online` finds them.

### Song-list tools (uv)

```sh
uv sync                                                   # install the tools
uv run blindtest-songs validate songs.json                # check the format, http links, duplicates
uv run blindtest-songs validate songs.json --online       # also check that every link plays
uv run blindtest-songs from-folders ./songs --base-url https://media.example.com/songs --limit 1 -o songs.json
```

`from-folders` converts the old layout (one folder per title, named with the answers separated by `_`) into a song list. Upload the folders as they are to any static file host and pass its address as `--base-url`.

## Development

Requirements: [Node.js](https://nodejs.org/) 20.19+ and [uv](https://docs.astral.sh/uv/).

From the repository root (the root `package.json` forwards to `src/frontend`):

```sh
npm install        # installs the app's dependencies in src/frontend
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run build      # static site in src/frontend/dist
uv run pytest      # Python tests
```

To try multiplayer locally, open the dev server in two browser windows (one hosts, the other joins). Use `npm run dev -- --host` to join from a phone on the same Wi-Fi.

### Working on a screen

While `npm run dev` runs, <http://localhost:5173/dev> shows every screen (home, song list, lobby, game, results, errors) with made-up players and songs: no room, no network, and a timer that stands still. The bar at the top chooses the screen, host, player or solo, the moment of the game and the number of players. The page updates as you save a file.

**Alt+click** anything to open the component it comes from in your code editor. These previews (`src/dev/`) are not part of the built site.

### Project layout

```text
src/frontend/          Vue 3 + Vite + TypeScript app
  src/lib/game.ts        game rules (runs in the host's browser)
  src/lib/localSession.ts  a game run by this browser, shared by solo mode and the host
  src/lib/soloSession.ts   solo mode
  src/lib/session.ts     PeerJS networking for the host and the players
  src/lib/match.ts       answer matching (normalization + Levenshtein distance)
  src/lib/songs.ts       song-list parsing and selection
  src/components/        atoms, molecules, organisms and pages (atomic design)
  src/dev/               previews of every screen (development only)
  src/style.css          colours, fonts and shared styles
  src/assets/fonts/      bundled fonts (SIL Open Font License)
src/blindtest/songs.py  song-list CLI (uv)
tests/                  Python tests
```

## Deploying to GitHub Pages

Two workflows:

- `.github/workflows/ci.yml` runs the checks (ruff, pytest, type-check, Vitest, build) on every push to `main` and every pull request towards `main`.
- `.github/workflows/pages.yml` deploys when a version tag (`v*`) is pushed. It runs the same checks first and deploys only if they pass.

One-time setup:

1. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Open **Settings → Environments → github-pages → Deployment branches and tags**, and add a **tag** rule `v*`. By default, only the default branch may deploy, so a tag would be refused.

To release:

```sh
git tag v1.0.0
git push origin v1.0.0
```

The game is then at `https://<user>.github.io/<repo>/`, and rooms at `https://<user>.github.io/<repo>/<ROOM>`.

GitHub Pages can't route `/<repo>/<ROOM>` to the app, so the build also writes `404.html`, a copy of `index.html`, which Pages serves for unknown paths. The game works normally, but room links are technically answered with a 404 status. The workflow passes the site's path to the build (`BASE_PATH`). For a local build that mimics Pages, run `BASE_PATH=/blindtest npm run build`.

### Limitations

- Rooms are created on the free public PeerJS server, which only helps browsers find each other; game data goes directly between browsers. Some strict networks (corporate, some mobile carriers) block peer-to-peer connections. A player on such a network cannot join.
- Every player's browser receives the song link to play it, so a determined player could find the answer in the browser's developer tools.
- Browsers may block autoplay with sound until the page has been clicked. If a song doesn't start, a **Tap to play** button appears.
- YouTube "error 5" means its player failed to play the video. The app retries twice with a fresh player. If it keeps failing, it is usually a browser extension (ad blocker, privacy shield): allow the site and youtube.com in it.
- If a song's start is past the end of its YouTube video, YouTube plays the video from the beginning instead.

## Updates

### v1.0
Rewrite as a static Vue app that can be hosted on GitHub Pages: no Python server anymore <br>
Peer-to-peer multiplayer with room codes and invite links <br>
Songs are YouTube or direct links streamed by each device <br>
Song-list tools managed with uv (`validate`, `from-folders`) <br>
Fairer answer checking: accents and punctuation ignored, short titles must be exact <br>
New look inspired by CD packaging <br>
Solo mode <br>
Song-list editor in the app, saved as a .json file <br>
Game settings in the lobby, ranking at the end, players can rejoin <br>

### v0.3
Add song counter <br>
Add a metric to limit spelling mistakes' influence <br>
Replace ``-`` by ``_`` so that ``-`` can be used with ``lst_songs.py``<br>

### v0.2
Add a timer and a penalty system <br>
Trim answer to remove space at the beginning and at the end <br>
Enable `Enter` key for submission <br>
Remove user when the tab is closed/disconnected <br>
When using ``lst_songs.py``, you can now set a limit per anime <br>

### v0.1
Works using <a href="https://ngrok.com/"> ngrok </a> and ``localhost`` if there is no device with a slow interaction (e.g. web browser too slow to load) <br>
Caps don't matter <br>
No ``:``, ``-`` or ``.`` will lead to a valid answer if you use ``lst_songs.py`` to create your songlist <br>
Can submit multiple answer until you find the correct one <br>
