# Colinde

A shared Romanian carol sheet. The web client and single-process server run without a package install. Use Node.js 22.13 or newer.

## Try it locally

1. Run `npm start` from this folder. If setting up a fresh copy, first create a private `.env` file containing `LEADER_PASSWORD=your-chosen-password`. This local copy already has one.
2. Open http://127.0.0.1:3000/leader and sign in. The numbered list opens automatically. Choose a carol to send it to everyone. Tap the menu to change it.
3. Open http://127.0.0.1:3000/ in a second window. In the browser's device emulator, try 390 × 844 and rotate the phone. The follower needs no login.
4. Switch **Acorduri** on to see the key and written chord changes. The preference is saved in that browser. Test with separate browser profiles for fully independent preferences.
5. **Oprește afișarea** returns all screens to waiting. **Deconectare** signs out the leader and leaves the song visible. A new login replaces the previous session. Sessions last 12 hours or until restart.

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

This build runs on one local HTTP server. The browser receives the current song over a server-sent event stream, then only changes and small connection checks. A reconnect gets the latest selection. While disconnected the last sheet stays visible in the open tab. A fresh page load needs a connection.

For a future Vercel deployment, keep the static client and song parser. Move selection and session state to shared persistent storage, use an HTTPS-aware login endpoint and configure a real-time transport that works across function instances. Keep the leader password in server-side environment variables.

Self-hosted Alegreya and Roboto Condensed fonts are distributed under their included SIL Open Font Licenses. All runtime assets are under `public/`.
