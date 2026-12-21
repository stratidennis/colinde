# Colinde

A shared Romanian carol sheet. The web client and single-process server run without a package install. Use Node.js 22.13 or newer.

## Try it locally

1. Run `npm start` from this folder. If setting up a fresh copy, first create a private `.env` file containing `LEADER_PASSWORD=your-chosen-password`. This local copy already has one.
2. Open http://127.0.0.1:3000/leader and sign in. The numbered list opens automatically. Choose a carol to send it to everyone. Tap the menu to change it.
3. Open http://127.0.0.1:3000/ in a second window. In the browser's device emulator, try 390 × 844 and rotate the phone. The follower needs no login.
4. Switch **Acorduri** on to see the key and written chord changes. The preference is saved in that browser. Test with separate browser profiles for fully independent preferences.
5. **Oprește afișarea** returns all screens to waiting. **Deconectare** signs out the leader and leaves the song visible. A new login replaces the previous session. Sessions last 12 hours. Restarting the local server clears its login.

Use Ctrl+C to stop the server in its terminal. The selected filename is stored in `.current` and restored at startup. The default listener is local to this computer. Set `PORT` to change the port. Run `npm test` for the parser and synchronization tests.

## Fullscreen

Use the four corners next to **Acorduri** to enter or leave full screen. The setting affects just that device. On browsers that support native fullscreen, the song refits when the available space changes.

On iPhone, the same control explains how to open the saved page without Safari's toolbar. In Safari use Share → Add to Home Screen, enable Open as Web App if offered, and open the new icon. Save the leader page for the leader and the root page for singers. A phone needs a reachable address for this step. The local computer's loopback address works for desktop testing only.

## Song files

Drop a UTF-8 `.chopro` file into `songs/`, restart and reload the leader page. New files follow the original nine in filename order. Edit `order` and `titles` in `songs.js` to adjust the program or display titles. The supplied files are unchanged.

The reader supports the subset of ChordPro used here, including bracketed chords, verse, chorus, bridge, repeat counts, performance notes and endings. For example,

```text
{title: Exemplu}
{key: D}
{x_performance_key: E}
{start_of_verse: V1}
[D]Primul vers [A]aici
{end_of_verse}
```

The optional performance key transposes chords from the written key. “O, ce veste minunată” uses D# from its song file. To match the E printed in the PDF, change its `x_performance_key` to E and restart. Chords only appear where the source includes them. Instrumental instructions are shown with chords. The reader keeps all verses, including those omitted from the PDF. Lyrics alone shrink to fit the screen. With chords, the reader allows vertical scrolling when the words would otherwise fall below 15 CSS pixels.

## Hosting

Use [the public reader](https://colinde-bujac.vercel.app/) for singers and [the leader page](https://colinde-bujac.vercel.app/leader) for song selection. The [production project](https://vercel.com/proiectie/colinde) belongs to the Proiectie team.

Vercel serves the static reader from `dist/`. The Node function in `api/[action].js` uses private Upstash Redis over HTTPS. The production environment needs `LEADER_PASSWORD` as a secret and the Redis integration’s `KV_REST_API_URL` and `KV_REST_API_TOKEN`. These values stay on the server. Never put them into a browser build or a Git commit.

The leader writes a song ID and publishes a notification in one Redis operation. On each phone a server-sent event stream receives the current selection on connection and when it changes. The stream renews before the hosting timeout. The last sheet stays visible if signal drops. A fresh page load requires a connection. Local and online sessions are separate.

### Publishing changes from this Mac

GitHub pushes save the source. Automatic deployments are currently disconnected. Vercel blocked a CLI deployment because the GitHub commit author lacked access to Proiectie. Before deploying changes, make sure the commit author has access to that team. Redeploying a previously successful build refreshes its environment but cannot pick up new songs or code.

Once access is configured, deploy from the project root. This Mac has a separate Vercel login for Proiectie. Check that the selected project is `colinde` under `proiectie` before publishing.

```sh
vercel project inspect colinde --scope proiectie --global-config "$HOME/.config/vercel-colinde"
npm test && npm run build && vercel deploy --prod --scope proiectie --global-config "$HOME/.config/vercel-colinde"
```

On a new machine, sign in with `vercel login --global-config "$HOME/.config/vercel-colinde"` and run `vercel link --project colinde --scope proiectie --global-config "$HOME/.config/vercel-colinde"` first.

Self-hosted Alegreya and Roboto Condensed fonts are distributed under their included SIL Open Font Licenses.
