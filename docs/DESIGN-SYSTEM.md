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

Food is shown in real photographs with natural colour. Dishes are cropped 4:5 with the food whole and near the middle. Dark settings are preferred, and no orange filter is laid over a picture. Only the hero burger is 3D.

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
```

**Sources.** Fire footage: [Mixkit](https://mixkit.co) clips 3463, 52284 and 52285, Mixkit Stock Video Free License. Bun scan, lighting and surface textures: [Poly Haven](https://polyhaven.com), CC0.

## Photographs

`scripts/photos.json` lists every starter photograph with its Pexels number and crop. `node scripts/images.mjs <folder>` fetches the originals into that folder and writes the 480, 960 and 1600 pixel WebP files in `public/media`. After changing a picture, raise `MEDIA_VERSION` in `src/lib/image.ts`.

All are used under the [Pexels licence](https://www.pexels.com/license/): free for commercial use, no credit required. They are stock photographs, not pictures of this restaurant's own dishes. Some are close matches rather than exact ones: the halloumi is on a plate instead of skewers, the Burnt Onion flatbread shows mushrooms and cheese without visible onion rings, the Blue Flame Burger has a pale melted cheese with no blue veins, and the lemonade is not made with burnt lemon.

The dial on the home page plays `public/fire/coals`, an eight-second loop of real burning charcoal ([Pexels video 3769207](https://www.pexels.com/video/3769207/)), cropped square and with its pink cast corrected. It plays only while the section shows the starter embers photograph. Choose another picture in the editor and that picture is shown instead.

| Used for | Source |
| --- | --- |
| theory-burger | [Pexels 2702674](https://www.pexels.com/photo/2702674/) |
| theory-burger-b | [Pexels 30500760](https://www.pexels.com/photo/30500760/) |
| double-burn, double-burn-b | [Pexels 10922931](https://www.pexels.com/photo/10922931/) |
| blue-flame-burger, blue-flame-burger-b | [Pexels 1556698](https://www.pexels.com/photo/1556698/) |
| ember-mushroom, ember-mushroom-b | [Pexels 10560076](https://www.pexels.com/photo/10560076/) |
| beef-kofta | [Pexels 36890236](https://www.pexels.com/photo/36890236/) |
| beef-kofta-b | [Pexels 37080236](https://www.pexels.com/photo/37080236/) |
| fire-chicken | [Pexels 40262792](https://www.pexels.com/photo/40262792/) |
| fire-chicken-b | [Pexels 31587881](https://www.pexels.com/photo/31587881/) |
| halloumi-tomato | [Pexels 8751405](https://www.pexels.com/photo/8751405/) |
| halloumi-tomato-b | [Pexels 40607633](https://www.pexels.com/photo/40607633/) |
| blistered-tomato-flatbread | [Pexels 30478775](https://www.pexels.com/photo/30478775/) |
| blistered-tomato-flatbread-b | [Pexels 35017347](https://www.pexels.com/photo/35017347/) |
| burnt-onion-flatbread | [Pexels 17800212](https://www.pexels.com/photo/17800212/) |
| burnt-onion-flatbread-b | [Pexels 11432059](https://www.pexels.com/photo/11432059/) |
| fire-corn | [Pexels 27551886](https://www.pexels.com/photo/27551886/) |
| fire-corn-b | [Pexels 2752650](https://www.pexels.com/photo/2752650/) |
| skin-on-fries | [Pexels 1586942](https://www.pexels.com/photo/1586942/) |
| skin-on-fries-b | [Pexels 39851023](https://www.pexels.com/photo/39851023/) |
| charred-tomatoes, scene-heat | [Pexels 33984947](https://www.pexels.com/photo/33984947/) |
| charred-tomatoes-b, scene-heat | [Pexels 36829357](https://www.pexels.com/photo/36829357/) |
| burnt-cheesecake | [Pexels 6607317](https://www.pexels.com/photo/6607317/) |
| burnt-cheesecake-b | [Pexels 38648017](https://www.pexels.com/photo/38648017/) |
| torched-meringue | [Pexels 34712609](https://www.pexels.com/photo/34712609/) |
| torched-meringue-b | [Pexels 33997743](https://www.pexels.com/photo/33997743/) |
| smoked-lemonade | [Pexels 15153394](https://www.pexels.com/photo/15153394/) |
| smoked-lemonade-b | [Pexels 8679352](https://www.pexels.com/photo/8679352/) |
| blue-flame-soda, blue-flame-soda-b | [Pexels 17043046](https://www.pexels.com/photo/17043046/) |
| burnt-berry-shrub | [Pexels 5947012](https://www.pexels.com/photo/5947012/) |
| burnt-berry-shrub-b | [Pexels 5947009](https://www.pexels.com/photo/5947009/) |
| scene-embers | [Pexels 41553329](https://www.pexels.com/photo/41553329/) |
| scene-table | [Pexels 29253308](https://www.pexels.com/photo/29253308/) |
| scene-tomatoes | [Pexels 33984950](https://www.pexels.com/photo/33984950/) |
| scene-grill | [Pexels 9646843](https://www.pexels.com/photo/9646843/) |
| scene-layers | [Pexels 28902881](https://www.pexels.com/photo/28902881/) |
| scene-heat | [Pexels 17176613](https://www.pexels.com/photo/17176613/) |
| scene-heat | [Pexels 41448220](https://www.pexels.com/photo/41448220/) |
| blog-charcoal-chimney | [Pexels 8477224](https://www.pexels.com/photo/8477224/) |
| blog-grill-alight | [Pexels 5636929](https://www.pexels.com/photo/5636929/) |
| blog-ashed-coals | [Pexels 31348752](https://www.pexels.com/photo/31348752/) |
| blog-oven-fire | [Pexels 18126715](https://www.pexels.com/photo/18126715/) |
| blog-split-logs | [Pexels 10201577](https://www.pexels.com/photo/10201577/) |
| blog-gas-flame | [Pexels 266896](https://www.pexels.com/photo/266896/) |
| blog-searing-pan | [Pexels 4253299](https://www.pexels.com/photo/4253299/) |
| blog-brown-crust | [Pexels 12335533](https://www.pexels.com/photo/12335533/) |
| blog-kitchen-line | [Pexels 17086289](https://www.pexels.com/photo/17086289/) |
| blog-kofta-coals | [Pexels 41010337](https://www.pexels.com/photo/41010337/) |
| blog-coriander-seed | [Pexels 10487771](https://www.pexels.com/photo/10487771/) |
| blog-cheesecake-cutting | [Pexels 38648016](https://www.pexels.com/photo/38648016/) |
| blog-cheesecake-crumb | [Pexels 6205868](https://www.pexels.com/photo/6205868/) |
| blog-cream-cheese | [Pexels 7525004](https://www.pexels.com/photo/7525004/) |
| blog-corn-cut | [Pexels 41419047](https://www.pexels.com/photo/41419047/) |
| blog-corn-grill | [Pexels 11572455](https://www.pexels.com/photo/11572455/) |
| blog-corn-dressed | [Pexels 12242700](https://www.pexels.com/photo/12242700/) |
