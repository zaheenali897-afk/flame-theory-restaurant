# Design system

**The idea:** a flame's colour tells you its temperature. So temperature drives the design. Every dish shows the heat it was cooked at, letters get wider as they get hotter, and colour moves from deep burgundy to blue.

## Colour

| Name | Value | Use |
| --- | --- | --- |
| Burgundy | `#4a0a1f` | Text, dark grounds |
| Tomato | `#cd2b18` | Main buttons, alerts |
| Blush | `#f0b9b8` | Soft grounds |
| Cobalt | `#1f3fd0` | The hottest flame, focus rings, selection |
| Ivory | `#fbf3ef` | Page ground |
| Sage | `#9fb08c` | Completed, fresh |

Owners can change these in Settings, Brand. Dish pictures are full fields of one colour, so the menu reads as blocks of colour.

## Type

- **Archivo** (variable, width 62 to 125) for headings and interface. Width is the brand's signature: the wordmark widens from left to right, and headings expand as they appear.
- **Newsreader** for longer reading.
- Sentence case everywhere except the wordmark.

## Shape and space

Corners are 3 px. Page gutters run from 20 to 72 px. Sections breathe on public pages; ordering, account and admin pages are denser because people are there to get something done.

## Motion

One easing curve, `cubic-bezier(0.16, 1, 0.3, 1)`: fast ignition, long cooling. The home page opens on a 3D burger whose layers separate as you scroll, then a heat scale that moves with the page. Everything else uses a small set of presets: fade, reveal, slide, scale, parallax, fill with scroll, and lines one by one.

Scrolling is never taken over. With reduced motion switched on, content is simply there. If the 3D model cannot run, a picture takes its place.

## Accessibility

Text meets 4.5:1 contrast in the default colours. Focus is always visible. Forms name their fields, tie errors to them, and move focus to the first problem. Dialogs use the native `dialog` element.
