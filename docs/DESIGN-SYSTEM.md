# Design system

**The idea:** a flame's colour tells you its temperature. So temperature drives the design. Every dish shows the heat it was cooked at, letters get wider as they get hotter, and the page is dark so that fire is the only light in it.

## Colour

| Name | Value | Use |
| --- | --- | --- |
| Obsidian | `#171715` | The main ground |
| Deep Charcoal | `#29231f` | Second ground: cards, panels, alternating sections |
| Burnt Orange | `#c65b32` | Main buttons and the few things that must be noticed |
| Ember | `#e8a06a` | Temperatures, focus rings, fine warm detail |
| Warm Ivory | `#f1e8d8` | Lettering, and the light sections |

They are CSS variables in `src/app/globals.css`, and owners can change them in Settings, Brand. Components do not use the five names for ground and lettering. They use roles (`ground`, `surface`, `ink`, `line`, `focus`), and `.on-dark` or `.on-light` on a section decides what the roles mean. A section gets the right one from its own background colour.

Orange is an accent. One main button per view, never a large orange field, no gold, no gradients of orange. Ivory on Burnt Orange measures 3.5:1, so it is only used for large bold lettering (19 px bold and up).

Food is pictured on dark stone with one soft window behind it and firelight from the right.

## Type

- **Archivo** (variable, width 62 to 125) for headings and interface. Width is the brand's signature: the wordmark widens from left to right, and headings expand as they appear.
- **Newsreader** for longer reading.
- Sentence case everywhere except the wordmark.

## Shape and space

Corners are 3 px. Page gutters run from 20 to 72 px. Sections breathe on public pages; ordering, account and admin pages are denser because people are there to get something done.

## Motion

One easing curve, `cubic-bezier(0.16, 1, 0.3, 1)`: fast ignition, long cooling. The home page opens on a burger in front of filmed fire. Its layers separate as you scroll, then a heat scale that moves with the page. Everything else uses a small set of presets: fade, reveal, slide, scale, parallax, fill with scroll, and lines one by one.

Scrolling is never taken over. With reduced motion switched on, content is simply there. If the film cannot play, a picture takes its place.

## Accessibility

Text meets 4.5:1 contrast in the default colours. Focus is always visible. Forms name their fields, tie errors to them, and move focus to the first problem. Dialogs use the native `dialog` element.

## The fire and the burger

**Fire.** `public/fire` holds a nine-second loop of real, filmed flames, made by `art/fire_plate.py`. Several clips are layered, and each one loops at its own moment, so there is no visible cut. Phones get an upright version. The video is added to the ground as light (`mix-blend-mode: screen`), loads after the page, stops when it is off screen, and stays a still picture for reduced motion or data saving.

**Burger.** `art/hero.py` renders the burger in Blender's path tracer, twice per frame: under studio light, and lit by the fire alone. `art/film.py` adds in-between frames and packs everything into a few files in `public/burger`. The page plays the frames on a canvas in step with the scroll, and adds the firelight pass at the brightness the filmed flames have at that moment (`flame-light.ts`), so the food flickers with the fire behind it. No 3D library is sent to the browser.

**Making them again.**

```bash
python3 art/hero.py seq 0 79 2 key    # and again with "fire"; PH=<Poly Haven folder> OUT=<frames folder>
python3 art/film.py <frames folder> public/burger
python3 art/hero.py layout src/components/cms/burger-layout.json   # where the notes attach
OUT=<folder> PH=<Poly Haven folder> sh art/render_all.sh && node scripts/images.mjs <folder>
```

**Sources.** Fire footage: [Mixkit](https://mixkit.co) clips 3463, 52284 and 52285, Mixkit Stock Video Free License. Bun scan, lighting and surface textures: [Poly Haven](https://polyhaven.com), CC0. All other food was modelled for this project.
