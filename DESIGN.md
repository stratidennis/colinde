---
name: Colinde
description: A Romanian carol book for singing outdoors at night.
colors:
  gold: "#e6c58d"
  blue: "#369cff"
  black: "#000"
  white: "#fff"
  panel: "#111110"
  line: "#282724"
  muted: "#b7b6b2"
  ink: "#19140d"
  current: "#112e24"
  pine: "#196047"
  hover: "#26241f"
  connected: "#88c7a2"
  error: "#ff958d"
typography:
  display:
    fontFamily: "'Alegreya Variable', Georgia, serif"
    fontSize: "2rem"
    fontWeight: 570
    lineHeight: 1.17
  title:
    fontFamily: "'Alegreya Variable', Georgia, serif"
    fontSize: "1.85rem"
    fontWeight: 620
    lineHeight: 1.1
  song-title:
    fontFamily: "'Alegreya Variable', Georgia, serif"
    fontSize: "1.45rem"
    fontWeight: 620
    lineHeight: 1.08
  lyrics:
    fontFamily: "'Roboto Condensed Variable', 'Arial Narrow', sans-serif"
    fontSize: "24px"
    fontWeight: 610
    lineHeight: 1.13
  cue:
    fontFamily: "'Roboto Condensed Variable', 'Arial Narrow', sans-serif"
    fontSize: "max(.74em, 13px)"
    fontWeight: 600
    lineHeight: 1.12
  chord:
    fontFamily: "'Roboto Condensed Variable', 'Arial Narrow', sans-serif"
    fontSize: "max(.72em, 12px)"
    fontWeight: 650
    lineHeight: 1
  body:
    fontFamily: "system-ui, sans-serif"
    fontSize: "100%"
    fontWeight: 400
    lineHeight: 1.4
  action:
    fontFamily: "system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 670
    lineHeight: 1.4
  status:
    fontFamily: "system-ui, sans-serif"
    fontSize: ".875rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  button: "8px"
  field: "10px"
  dialog: "16px"
  track: "25px"
spacing:
  gap: "8px"
  gutter: "10px"
  inset: "12px"
  margin: "18px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    height: "50px"
    padding: "0 24px"
  button-menu:
    textColor: "{colors.gold}"
    rounded: "{rounded.button}"
    size: "44px"
  button-text:
    textColor: "{colors.muted}"
    rounded: "{rounded.button}"
  password:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.field}"
    textColor: "{colors.white}"
  chord-track-on:
    backgroundColor: "{colors.pine}"
    rounded: "{rounded.track}"
    width: "42px"
    height: "25px"
  picker:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.white}"
    rounded: "{rounded.dialog}"
    padding: "0 12px"
  song-row:
    textColor: "{colors.white}"
    rounded: "{rounded.button}"
    padding: "9px 10px"
  song-row-current:
    backgroundColor: "{colors.current}"
    textColor: "{colors.gold}"
  verse:
    backgroundColor: "{colors.black}"
    textColor: "{colors.white}"
    typography: "{typography.lyrics}"
    padding: ".23em .12em .23em .97em"
  connection:
    textColor: "{colors.muted}"
    typography: "{typography.status}"
---

# Design System: Colinde

## Overview

**Creative North Star: "The Romanian Caroling Star"**

The folded star gives the carol book its shape and color. Carolers carrying the star through a snowy village appear above a short waiting message. A smaller version fits beside the title. Both leave the words room when people start singing.

On a phone held at arm’s length, the white lines of a verse form the brightest part of the screen. The narrow gold margin lets a singer find the next verse without losing sight of the words. The black background keeps the phone dim between songs.

**Key Characteristics:**
- White lyrics on true black
- Blue chords aligned with the words
- Book serif titles and condensed singing text
- A faceted eight-point star in two sizes

## Colors

Antique gold gives the musical directions a warm edge against black.

### Primary

**Antique gold** marks verse numbers, section labels, keys, primary actions, focus and the selected song. **Blue** marks chords above the lyrics. **Dark ink** keeps action text legible on a filled gold button.

### Secondary

**Leaf green** marks an open connection. The dot changes to berry red while reconnecting and the message changes with it. **Salmon** marks an error directly below the affected field or list.

### Neutral

**Black** covers the page and **white** carries the text people sing. **Warm gray** gives supporting messages, list numbers and secondary actions less weight. **Charcoal** raises fields and the song picker just above black. **Dark stone** rules separate the list from its controls. **Warm coal** marks hover and **dark pine** marks the current song.

**The Singing Rule.** Keep sung words white, including the refrain. Use gold for the instructions a singer follows.

## Typography

Alegreya Variable gives the headings a book serif with Georgia as fallback. Roboto Condensed Variable fits long lines in a narrow space and falls back to Arial Narrow or sans-serif. Both ship with Latin Extended characters. Controls and messages use the system sans-serif.

### Hierarchy

- **Display** sets the waiting message. At phone widths it drops to 1.5rem. The sign-in title uses 2.4rem.
- **Title** names the book. **Song title** takes less height during singing. At phone widths the two sizes become 1.6rem and 1.18rem.
- **Lyrics** start at the token size before measurement. The reader fits the rendered song in quarter-pixel steps up to 80px. Only chord sheets use a 15px minimum. Refrains and bridges are italic.
- **Cues and chords** scale with the words. Verse numbers sit in the margin at .65em. The label for a repeated section includes the count.
- **Body, action and status** distinguish explanations, primary controls and connection messages. Balance the waiting message within 24ch.

**The Syllable Rule.** Stack each chord above the syllable where it starts. Keep the word together when the line wraps.

## Layout

Use the dynamic viewport inside the safe area. Let the title and connection message take their natural height and give the reading area the rest. During singing the header contracts from 84px to 54px minimum and the outer margin narrows from 4vw to 1.5vw.

At widths up to 600px the header contracts from 66px to 48px during singing. The reading area has 10px side margins. At heights up to 520px the header minimum becomes 44px and the large star disappears.

Fit the song again after a resize, font load or chord change. Keep stanzas intact across columns, with a 3vw gap. Try up to two columns in portrait and three in landscape. Prefer fewer columns for small gains. Tighten stanza spacing for dense sheets. Fit all lyrics without scrolling unless chords require more height.

## Elevation & Depth

There are no shadows. A thin warm edge and an 80% black backdrop lift the charcoal picker above the page. A tonal change within the list identifies the current song.

**The Flat Page Rule.** Keep stanzas on the same continuous black surface.

## Shapes

The star uses angular facets and fine rays. Controls have gently rounded corners, with progressively wider curves on the password field and dialog. Only the switch and status dot use fully rounded silhouettes. Line icons have round ends and a 1.8-unit stroke.

## Components

### Controls

Use the filled button for signing in or choosing a carol. It lightens on hover and darkens on press. The gold menu icon opens the list. Quiet text buttons sit in its footer. Keep targets at least 44px square. A busy control dims to 58% opacity.

### Password field

A thin border encloses the input and eye button together. The border turns gold on focus. Keep the label visible above the field and the action as wide as the form, up to 340px.

### Chord switch

Keep “Acorduri” beside the track. The pale thumb moves 17px to the right and stays white as the track turns pine green. The transition takes 180ms and disappears with reduced motion. The song refits immediately.

### Fullscreen

Keep the four-corner control at the right edge of the header. Reverse its corners when fullscreen is active. On iPhone, offer the Home Screen steps when the browser cannot enter fullscreen.

### Song picker

Limit the dialog to 94% of the viewport width or 480px, whichever is smaller. Let the list scroll between the heading and actions. Align tabular numbers in a 2ch column, titles on the left and keys on the right. Highlight the current row in gold on pine.

### Song sheet and connection

Reserve a .97em left inset for numbered stanzas. Center a single section without the inset. Hide the connected message while a song is open and retain the words during reconnection.

## Do's and Don'ts

### Do

- **Do** check Romanian diacritics in the headings, lyrics and controls.
- **Do** test the longest song with chords in both orientations.
- **Do** keep every verse reachable when a song exceeds the viewport.

### Don't

- **Don't** use a fixed type size for every song.
- **Don't** split a word from its chord at a line break.
- **Don't** repeat the star behind the lyrics.
