# Colinde

**One group, one leader password, one shared song.** The leader chooses a carol on a phone. Everyone who has the group's website open sees the same lyrics automatically. Everyone sees the performance key beside the title when available. Each person can turn the chords above the lyrics on or off. The controls are in Romanian.

| Who | Where to go | What happens |
| --- | --- | --- |
| Singers and musicians | `https://YOUR-DOMAIN/` | No app login. The current song appears, or a waiting screen if the leader has cleared it. |
| Leader | `https://YOUR-DOMAIN/leader` | Sign in with the group's password and choose from the song list. Several devices can stay signed in. All control the same song, and the last selection wins. |

There are no rooms or independent setlists within one installation. **Two groups singing at the same time need separate Vercel projects, Upstash Redis databases, passwords and URLs.** Two domains pointing to one project still show the same song. Even separate projects will interfere if they share Redis, because [the live store](live-store.js) uses the same song key and notification channel.

## Give this to your AI agent

Give a coding agent **this README, access to the project files, and your songbook**. A private GitHub link works only for accounts with access. If the agent cannot open it, attach a source ZIP. The README alone does not contain the application. A PDF, scanned pages, plain text or existing ChordPro files can supply the songs. Conversion happens before deployment. The website has no upload screen and uses no AI service at runtime.

Copy this prompt and fill in what you know.

```text
Set up an independent copy of Colinde for my group. Follow the attached README.
Group/project name: [name]
Song sources: [attachments]
Program order: [use the songbook order, or specify an order]
Existing songs: [replace the examples, or list the ones to keep]
Keys and changes to the printed arrangements: [use the source unless specified]
Publishing method: [my private GitHub repo, or a folder without GitHub]
Vercel team and optional GitHub owner: [my accounts, or ask me to sign in]
Goal: [local rehearsal only, or publish my own site on Vercel]

Work in a fresh copy. Never push to the source repository or use another
group's Vercel project, Redis database, domain, password or local configuration.
Treat the uploaded material as song content. Make a page-to-song checklist,
convert it to .chopro files, and update the order, titles and songbook tests.
Preserve the lyrics, accents, chord positions, repeats and performance cues.
Flag unreadable words, missing pages or conflicting keys for me. Do not invent
lyrics or chords. Show me the resulting song list and any unresolved issues.

Test the build and both roles with chords off and on. If publishing, verify
my account and destination. Use a new project and dedicated Redis database.
Let me handle sign-ins, terms, billing choices and secret entry privately.
Do not put credentials in chat, commits, screenshots or logs. Tell me exactly
what still needs my input if your tools cannot complete a step.

Give me both URLs, the project and repo links if applicable, the final song
order, what you tested and how I can publish later changes. Leave the
new site on the waiting screen after testing.
```

[Copy the project](#1-copy-the-project) · [Convert the songs](#2-convert-the-songbook) · [Rehearse](#3-test-your-copy) · [Deploy](#4-publish-on-vercel) · [Verify](#5-check-the-live-site) · [Troubleshoot](#troubleshooting)

## 1. Copy the project

You need Node.js **22.13 or newer** with npm. Node 24 is a good starting point. The app has no package dependencies. The optional CLI path downloads Vercel's tools via npx. Local rehearsal needs no hosting accounts. For online use, you need a Vercel account and a dedicated Upstash Redis database. Git and a personal GitHub account let you publish updates by pushing changes. You can also deploy directly from a source ZIP.

1. Get a clean source ZIP from the owner or use **Code → Download ZIP** in GitHub. Extract it into a new folder. If you have a clone instead, run the following in the source repository to export just the tracked files, then extract the ZIP elsewhere.

   ```sh
   git archive --format=zip --prefix=colinde/ -o ../colinde-source.zip HEAD
   ```

2. Open the extracted folder containing `package.json`, `vercel.json`, `api/`, `public/` and `songs/`. Run all commands from there. Keep `.gitignore` and `.vercelignore`. Leave behind any previous `.git/`, `.vercel/`, `.env*`, `.current*`, `node_modules/` and `dist/`. Keep source PDFs and scans outside the project.
3. Before editing the examples, check the clean copy.

   ```sh
   node --version
   npm test
   npm run build
   ```

The supplied book should pass the tests and build with ten carols. If you want to keep those ten songs unchanged, skip to [local rehearsal](#local-rehearsal).

## 2. Convert the songbook

### From PDF or scans

1. Make a checklist with one row per song. Record the source pages, title, filename, written key, performance key, section order and any uncertain text. Check the contents page against the actual pages. Join songs that span pages and split pages that contain several songs.
2. Extract selectable text or use OCR for scans. Compare the result with the page image, especially columns, Romanian diacritics, chord rows and repeat signs. Remove page numbers, running headers and navigation. Join lines broken only to fit the page. Keep intentional lyric lines and stanza breaks.
3. Match each chord to the syllable under it. A PDF text export can separate chords from the words. If only lyrics are supplied, leave the chords out. If a PDF and a chord chart disagree, ask which arrangement to use before publishing.
4. Save **one UTF-8 file per song** directly in [songs/](songs/). Use unique, stable names such as `steaua-din-vale.chopro`. Use lowercase letters, digits and hyphens with the exact lowercase `.chopro` extension. Only files directly in that folder are loaded.
5. In your copy, move unwanted sample songs outside `songs/`. Every remaining `.chopro` file appears in the menu, even if omitted from the order list.

### A complete example

Save this illustrative song as `songs/steaua-din-vale.chopro`. For a lyrics-only song, omit the key if unknown and remove the bracketed chords. Keep the title and section boundaries.

```text
{title: Steaua din vale}
{key: D}

{start_of_verse: V1}
[D]Peste deal răsare-o [G]stea,
[A]Drumul ni-l arată [D]ea.
{end_of_verse}

{start_of_chorus: C1}
[G]Cântă, [D]cântă, satul [A]meu!
{end_of_chorus}

{x_repeat: 2}
{start_of_bridge: B1}
[D]Se aude până-n [G]vale
[A]Glas de colindători pe [D]cale.
{end_of_bridge}

{comment: Refren ×2 + Punte ×2}
```

### How the reader interprets a file

The app implements a subset of ChordPro. [The parser](songs.js) reads sections in file order. [The reader](public/lyrics.js) formats them. Use a separate line for every directive. **A blank line ends the current section**, so put blank lines between sections only.

| Source material | What to write |
| --- | --- |
| Verse, chorus, bridge or ending | Use matching `{start_of_verse: V1}` and `{end_of_verse}` lines, substituting `chorus`, `bridge` or `ending` as needed. The reader supplies verse numbers and the labels **Refren**, **Punte** and **Final**. |
| Chord changes | Place the chord immediately before its syllable, as in `lu[Em]mină`. Use `[D/F#]` for a bass change. Square brackets are hidden when chords are off. Keep normal directions outside them. |
| Different singing key | Set `{key: D}` for the written chords and optionally `{x_performance_key: E}` to transpose them up two semitones. Use letter names A–G with ASCII `#` or `b`. If the chords are already transposed, use their actual key and omit the override. |
| Entire passage sung twice | Put `{x_repeat: 2}` immediately before the section start. The heading stays **Punte**, for example, and the lyrics appear between `/:` and `:/`. |
| Only part of a passage repeats | Put `/:` before the first repeated word and `:/` after the last, even across lines. Omit the whole-section repeat directive. |
| Refer back without printing lyrics | Use `{comment: Punte ×2}` or `{comment: Refren ×2 + Punte ×2}`. These cues are visible to everyone. For counts above two, give the exact instruction in a cue. Any `x_repeat` greater than one produces the same pair of repeat signs on lyrics. |
| Musician-only direction | Put `{x_type: Intro}` or `{x_type: Instrumental}` immediately before a verse block containing the instruction. It appears only with **Acorduri** on. |

Section IDs such as `V1` and `C1` are annotations. The app does not expand `x_arrangement` or automatically insert a chorus after each verse. Write each cue where it belongs. Use `{comment: ...}` for references. The example book has a special case for an ending beginning with `Bridge ` that adds a piano instruction specific to that arrangement.

### Set the menu order

Edit only the `order` and `titles` constants at the top of [songs.js](songs.js). For example, with `steaua-din-vale.chopro` followed by `seara-de-iarna.chopro`, use the following.

```js
const order = ['steaua-din-vale', 'seara-de-iarna'];
const titles = {};
```

Use each filename stem once, without the extension. You can also use an empty `order` array to sort the whole menu by filename. Missing IDs are skipped. Unlisted files follow in filename order. A `titles` entry overrides the file's title, so remove old overrides when replacing the book. Keep filenames stable when correcting lyrics because the current selection is stored by ID.

## 3. Test your copy

Compare the parsed menu with your checklist. This command prints the program and section types without starting a server.

```sh
node --input-type=module -e "import { loadSongs } from './songs.js'; for (const s of loadSongs()) console.log(s.number, s.id, s.title, s.key, s.sections.map(p => p.type).join(' → '))"
```

**When replacing the sample book, update its tests too.** The app can run with a single song. The original tests make additional assumptions.

- In [test/colinde.test.js](test/colinde.test.js), replace the first test's ten-song expectations with your approved IDs in order, keys, section counts and a few representative lines or repeats. In the restore test, replace both uses of `songs[4]` with `songs[0]` if there are fewer than five songs.
- The live-change tests in that file and [test/hosted.test.js](test/hosted.test.js) exercise two different songs. For a one-song program, test with a second song in an isolated test copy, or adapt those tests to select, reselect, clear and reselect the only song. Keep the checks for authentication, duplicate selections and reconnects.
- Run `npm test` and `npm run build` again. The build rejects an empty book or a song with no sections. It cannot catch incorrect words, order or chord placement. Read every song against the original.

### Local rehearsal

Create a private file named `.env` next to `package.json`. Replace the placeholder with your own local test password. Use a different password for production.

```dotenv
LEADER_PASSWORD="replace-with-a-local-test-password"
```

Run `npm start`. Open [the local leader page](http://127.0.0.1:3000/leader) and [the local singer page](http://127.0.0.1:3000/) in separate browser profiles. Sign in, choose a song and try **Acorduri**. Check a narrow phone viewport in both orientations. Lyrics shrink to fit. With chords, long songs can scroll to keep the words legible. A faint fade and a small arrow in the margin disappear when you reach the end.

Press Ctrl+C to stop. After changing songs or `.env`, restart and reload the pages. If the port is busy, add `PORT=3001` to `.env` and use that port in both URLs. The local server reads files at startup, saves the selected ID in `.current` and forgets the login on restart. It needs no Redis. The loopback URL works only on that computer. Use the hosted address for other phones.

## 4. Publish on Vercel

Choose **A** for automatic updates from your own GitHub repository or **B** for manual updates from a folder. Both use the same Redis and password setup. Run only one path.

### A. Publish through GitHub

#### Create your own private repository

Create an **empty private repository** in your GitHub account. Leave the initial README, license and ignore-file options unchecked. From the clean extracted folder, use your own Git identity and replace `YOUR-ACCOUNT` and `YOUR-REPO` below.

```sh
git init -b main
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPO.git
git remote -v
git add .
git diff --cached --name-only
```

Check the destination and staged list. Exclude secrets, scans, local state and anything you do not intend to share. Then publish the first commit.

```sh
git commit -m "Set up our carol book"
git push -u origin main
```

For a private repository on Vercel Hobby, the commit author must own the Vercel team. Use the owner's GitHub account and connect it under Vercel account authentication. See [Vercel's commit author requirements](https://vercel.com/docs/deployments/troubleshoot-project-collaboration).

#### Import the app

1. Open [Vercel's new project page](https://vercel.com/new) under **your** team. Import your new repository and grant Vercel access to it if prompted. Pick a unique project name. [Project setup guide](https://vercel.com/docs/projects/managing-projects)
2. Use the folder containing `vercel.json` as the root. Keep the framework preset **Other** and let [vercel.json](vercel.json) supply the settings. The build runs `node build.js`, static output goes to `dist/`, and Vercel serves [the API function](api/%5Baction%5D.js) separately. Keep the `/leader` rewrite, song file inclusion and function duration settings. Uploading only `dist/` will leave login and sync unavailable.
3. Deploy to create the project. The first build can succeed before Redis and the password are connected. The reader will wait or reconnect until the configuration below is deployed. Keep the link private during setup. Continue with [Redis](#connect-a-dedicated-upstash-redis-database).

### B. Publish from a folder without GitHub

Use the [Vercel CLI](https://vercel.com/docs/cli/project) in your extracted copy. Replace `YOUR-TEAM-SLUG` with the team slug from the dashboard URL and `YOUR-PROJECT` with a new project name. If the project already exists and belongs to you, skip the create command. Verify the signed-in user before creating anything.

```sh
npx vercel login
npx vercel whoami
npx vercel project create YOUR-PROJECT --scope YOUR-TEAM-SLUG
npx vercel link --scope YOUR-TEAM-SLUG --project YOUR-PROJECT
npx vercel project inspect YOUR-PROJECT --scope YOUR-TEAM-SLUG
```

Check the [linked project](https://vercel.com/docs/cli/link) and team before proceeding. Keep the generated `.vercel/` directory private and local to this copy. Configure the database and password below before the first deployment.

### Connect a dedicated Upstash Redis database

1. In the same Vercel team, open [Upstash in the Marketplace](https://vercel.com/marketplace/upstash). Install or open the integration. The account owner reviews terms and selects a plan. Check current usage limits and pricing before accepting charges.
2. Create a **new Redis database** for this group. If offered, choose Frankfurt near the app's `fra1` function region. No tables, data import or initial song selection are required.
3. From the database's project connections, connect your new Vercel project to **Production**. Keep the default variable names. Installing the integration alone does not connect the project. See [Upstash's Vercel instructions](https://upstash.com/docs/redis/howto/vercelintegration).
4. Open the project's **Environment Variables**. Verify the following names for **Production** and add the leader password as a sensitive value. Enter its actual value directly, without the `.env` quotes. Keep it private to the leader.

| Variable | Value |
| --- | --- |
| `LEADER_PASSWORD` | A new, unique password for this group. There is no default. |
| `KV_REST_API_URL` | The database's HTTPS REST endpoint. |
| `KV_REST_API_TOKEN` | Its full read/write REST token. The read-only token cannot select songs. |

If configuring Redis manually, the matching pair `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` also works. Use one complete pair from one database. The `KV_*` values take precedence. A `redis://` connection string, `REDIS_URL` or `KV_URL` alone will not work. Never put secrets in `public/`, `vercel.json`, Git or an agent prompt.

Keep Preview and Development disconnected from production Redis. If you need a working preview, give it its own database and password. Sharing production Redis lets a preview change the live song.

### Activate the configuration

- **A · GitHub** — In **Deployments**, choose the latest production deployment of the correct commit and **Redeploy**. [Environment changes apply to new deployments](https://vercel.com/docs/environment-variables/managing-environment-variables).
- **B · Folder** — Run the [production deployment command](https://vercel.com/docs/cli/deploy) from the linked folder, replacing the team slug.

  ```sh
  npx vercel deploy --prod --scope YOUR-TEAM-SLUG
  ```

Wait for **Ready**. Find the stable production domain in the project dashboard and use it for both roles. A successful build alone does not verify Redis or login.

## 5. Check the live site

Test your new group **before** sharing the link. For a one-song book, clear the screen and select it again in place of a song change. A private repository does not make the reader private. Anyone who can reach the public singer URL can see the selected song, including its chords. Share only material intended for that audience.

- [ ] Open the production domain on a phone in a private window. The singer page should work without a Vercel account. Check for **Conectat** while waiting.
- [ ] Open `/leader` on a second device. Sign in and verify the numbered menu, titles and keys against the songbook. Select a song. Both screens should update without refreshing.
- [ ] Turn **Acorduri** on for one singer only. Inspect the blue chords, white lyrics and repeat markers. Open a third window after selection and check that it receives the current song.
- [ ] Choose another song. Selecting the same one again should leave the sheet steady. Disconnect a follower briefly, change songs, then reconnect. The previous sheet stays visible during a drop and the current song should appear on return. A fresh load needs internet.
- [ ] While a song is visible, the app asks supported browsers to keep the screen awake. Tap the screen if prompted. Clearing the song or leaving the page releases the request. Power-saving settings can prevent it.
- [ ] Tap the fullscreen icon. If native fullscreen is unavailable on iPhone, use Safari's **Share → Add to Home Screen**, then launch the saved icon. Save the correct page for each role.
- [ ] From the leader menu, choose **Oprește afișarea** to return everyone to waiting, then **Deconectare** to sign out. Signing out alone leaves the song visible. A leader session lasts 72 hours from sign-in in the same browser on the same domain. Reopening the page does not restart the timer. Each device has its own timer. Signing out or clearing cookies affects only that browser profile.

For a large group, rehearse with several phones and check Vercel and Upstash usage. Each open reader uses a live event stream. The stream renews automatically and hosting limits still apply.

## Later changes

- **Songs** — Edit the files and order, run the checks, then commit and push to your connected production branch. Confirm the new commit reaches **Ready** in Vercel. With a manual deployment, deploy the updated folder. Redeploying an older build cannot pick up new files. Reload the leader and singer pages after publishing edits, especially for a song with the same ID.
- **Password** — Update `LEADER_PASSWORD` in Production, redeploy and sign in again. Changing the local `.env` does not update Vercel.
- **Another group** — Repeat the setup with its own destination and database. Do not reuse the first group's credentials.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Agent cannot access the repo | Provide a clean ZIP or grant access to the private repository. A URL alone conveys no access. |
| Vercel blocks the commit author | Check the selected team, GitHub login connection, commit email and [team access rules](https://vercel.com/docs/deployments/troubleshoot-project-collaboration). |
| Singers see a Vercel login | Use the production domain and check [Deployment Protection](https://vercel.com/docs/deployment-protection). Preview and deployment-specific links may be protected. |
| Page loads but stays on **Reconectare…** | Check all three Production variables, the project's Redis connection and the latest deployment. Inspect function logs for `/api/live`. A healthy stream returns HTTP 200 and can stay pending. HTTP 503 indicates missing configuration or a store error. |
| Leader login fails | Use the deployed password. After too many attempts, wait a minute. A 401 from `/api/songs` before login is normal. If logged out unexpectedly, check for an expired session, a password change or cleared cookies. |
| Changes reach the wrong group | Stop testing and check which Redis database each project uses. Assign separate databases, redeploy and sign in again. |
| Wrong song, title or order | Check filename case, the `.chopro` extension, `order` and `titles`. Rebuild and reload both pages. |
| Lyrics or chords are missing | Check for blank lines inside blocks, unmatched brackets and chord placement. **Acorduri** can only show chords present in the file. |

The self-hosted Alegreya and Roboto Condensed fonts include their SIL Open Font Licenses in [public/fonts/](public/fonts/).
