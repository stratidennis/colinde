# Colinde
<!-- impeccable:product-schema 1 -->

## Platform
web

## Stack
Delegated. Plain HTML, CSS and JavaScript with a small local Node server. A separate Vercel function uses Upstash Redis for the hosted song selection and leader session.

## Audience and purpose
One leader chooses the carol for everyone singing together outdoors. Followers open the root URL on their phones. The leader signs in at /leader and selects from a collapsible song list. Use Romanian for all controls.

## Evidence on Hand
Ten supplied ChordPro files in songs/ provide the words, chord placements and arrangements. The numbered source filenames establish the order. The Colinde 2026 PDF illustrates repeat marks and fitting a song on one phone screen.

## Product Principles
- Show the selection immediately and keep the current page steady between changes.
- Fit every verse on one screen with chords off. With chords on, allow scrolling only when needed for readability.
- Chords start hidden and are each singer's own choice.
- Stay lightweight and recover from interruptions independently.

## Accessibility & Inclusion
Support phone rotation, zoom, legible Romanian accents and control by keyboard or touch.

## Brand commitments
Use dark mode and white lyrics. Keep Christmas colors and the caroling illustration outside the sung words. Keep light emission low for the people around each singer, and consider phone battery life.
