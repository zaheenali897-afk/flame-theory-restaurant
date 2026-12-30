-- The starter pictures are now real photographs. The files keep their addresses, so only the words that describe them change.
-- A description, heading or picture that the owner has edited no longer matches and stays as it is.
CREATE TEMP TABLE "photo" AS SELECT * FROM (VALUES
  ('/media/theory-burger-{w}.webp', 'A cheeseburger with a dark seared patty on dark stone', 'A cheeseburger in a sesame bun with lettuce, tomato and melted cheese on a dark wooden board', 1600, 2000, 323732),
  ('/media/theory-burger-b-{w}.webp', 'Close view of melted cheddar over a seared beef patty', 'Close view of a sesame bun, crisp lettuce, tomato and cheese over a beef patty', 1600, 2000, 563902),
  ('/media/double-burn-{w}.webp', 'A double cheeseburger on dark stone', 'A double cheeseburger with melted cheddar, tomato, onion and lettuce on a wooden board', 1600, 2000, 349020),
  ('/media/double-burn-b-{w}.webp', 'Close view of two seared patties with cheddar between them', 'Close view of two seared patties with cheddar, tomato and onion', 1600, 2000, 433224),
  ('/media/blue-flame-burger-{w}.webp', 'A burger with torched blue cheese on dark stone', 'A burger with melted cheese over a seared patty, red onion and lettuce', 1600, 2000, 233044),
  ('/media/blue-flame-burger-b-{w}.webp', 'Close view of toasted blue cheese melting over a patty', 'Close view of toasted cheese melting over a patty', 1592, 1990, 497676),
  ('/media/ember-mushroom-{w}.webp', 'A mushroom burger with white cheese on dark stone', 'A toasted bun filled with cooked mushrooms on a plate', 1600, 2000, 316092),
  ('/media/ember-mushroom-b-{w}.webp', 'Close view of grilled mushrooms layered with melted white cheddar', 'Close view of cooked mushrooms piled in a toasted bun', 1600, 2000, 460734),
  ('/media/beef-kofta-{w}.webp', 'Three beef kofta skewers on a dark plate with pickled onion and lemon', 'Three minced beef kofta skewers cooking over glowing charcoal', 1600, 2000, 926300),
  ('/media/beef-kofta-b-{w}.webp', 'Close view of charred beef kofta with pink pickled onion', 'Close view of charred, glazed beef kofta', 1593, 1991, 922996),
  ('/media/fire-chicken-{w}.webp', 'Three red chicken skewers with peppers on a pale stoneware plate', 'A red chicken skewer with charred peppers and onion between the pieces', 1600, 2000, 217244),
  ('/media/fire-chicken-b-{w}.webp', 'Close view of charred red chicken pieces with green pepper', 'Close view of a charred chicken skewer over the coals', 1600, 2000, 471442),
  ('/media/halloumi-tomato-{w}.webp', 'Halloumi and tomato skewers on a dark plate', 'Grilled halloumi with tomatoes and herbs on a pale green plate', 1600, 2000, 693050),
  ('/media/halloumi-tomato-b-{w}.webp', 'Close view of grill-marked halloumi beside a blistered tomato', 'Close view of grill-marked halloumi with a tomato salad', 1600, 2000, 278098),
  ('/media/blistered-tomato-flatbread-{w}.webp', 'A round flatbread with tomatoes, mozzarella and basil on dark stone', 'A round flatbread with cherry tomatoes, melted mozzarella and basil', 1600, 2000, 333696),
  ('/media/blistered-tomato-flatbread-b-{w}.webp', 'Close view of split cherry tomatoes and melted mozzarella', 'Close view of cherry tomatoes and basil on a baked flatbread', 1600, 2000, 486516),
  ('/media/burnt-onion-flatbread-{w}.webp', 'A flatbread with rings of burnt onion and white cheese on dark stone', 'A flatbread with melted white cheese and browned mushrooms, one slice lifted', 1600, 2000, 653926),
  ('/media/burnt-onion-flatbread-b-{w}.webp', 'Close view of caramelised onion rings and melted cheese', 'Close view of mushrooms and melted white cheese on a flatbread', 1600, 2000, 482636),
  ('/media/fire-corn-{w}.webp', 'Three cobs of charred corn with the husks pulled back', 'Four pieces of charred corn on the cob in a bowl', 1600, 2000, 656118),
  ('/media/fire-corn-b-{w}.webp', 'Close view of charred and golden corn kernels', 'Close view of charred and golden corn kernels', 1600, 2000, 645330),
  ('/media/skin-on-fries-{w}.webp', 'A dark cup of thick-cut fries, with a few beside it', 'A basket of thick-cut, seasoned fries', 1600, 2000, 368868),
  ('/media/skin-on-fries-b-{w}.webp', 'Close view of crisp skin-on fries', 'Close view of thick-cut golden fries', 1600, 2000, 194792),
  ('/media/charred-tomatoes-{w}.webp', 'A plate of whole charred tomatoes', 'Roasted tomatoes with wrinkled, blistered skins and slices of garlic', 1600, 2000, 1150314),
  ('/media/charred-tomatoes-b-{w}.webp', 'Close view of a blistered tomato skin', 'Close view of whole tomatoes with charred, blistered skins', 845, 1056, 126512),
  ('/media/burnt-cheesecake-{w}.webp', 'A slice of burnt cheesecake with a dark top and pale centre', 'A slice of burnt cheesecake with a black top and pale centre, with the whole cake behind it', 1600, 2000, 725814),
  ('/media/burnt-cheesecake-b-{w}.webp', 'Close view of the dark baked top of a cheesecake', 'A whole burnt cheesecake with a dark baked top, still in its paper', 1248, 1560, 467006),
  ('/media/torched-meringue-{w}.webp', 'A lemon tart topped with toasted meringue peaks', 'A small tart topped with toasted meringue peaks on black stone', 1600, 2000, 216256),
  ('/media/torched-meringue-b-{w}.webp', 'Close view of browned meringue tips', 'Close view of browned meringue ridges on a tart', 1600, 2000, 154204),
  ('/media/smoked-lemonade-{w}.webp', 'A tall glass of yellow lemonade with ice', 'A tall glass of lemonade with ice, mint and a slice of lemon', 1600, 2000, 139076),
  ('/media/smoked-lemonade-b-{w}.webp', 'Close view of ice and lemon in a glass', 'Lemonade being topped up in a round glass with a slice of lemon', 1600, 2000, 195784),
  ('/media/blue-flame-soda-{w}.webp', 'A tall glass of deep blue soda with ice', 'A tall glass of deep blue soda with ice', 1600, 2000, 252486),
  ('/media/blue-flame-soda-b-{w}.webp', 'Close view of bubbles in blue soda', 'Close view of ice in blue soda', 1023, 1279, 242282),
  ('/media/burnt-berry-shrub-{w}.webp', 'A tall glass of deep red berry drink with ice', 'A glass of deep pink berry drink with rosemary being topped with soda', 1600, 2000, 213546),
  ('/media/burnt-berry-shrub-b-{w}.webp', 'Close view of berries and ice in a glass', 'Close view of berries and bubbles in a glass', 1600, 2000, 268224),
  ('/media/scene-heat-{w}.webp', 'Four tomatoes in a row, from raw to charred', 'Four photographs of tomatoes: raw, roasted, blistered and charred on the grill', 1600, 1920, 631170),
  ('/media/scene-embers-{w}.webp', 'Glowing embers', 'Glowing charcoal embers', 1600, 1000, 322398),
  ('/media/scene-table-{w}.webp', 'A table covered with burgers, skewers, flatbread and drinks', 'A tray of grilled skewers being shared, with a bowl of salad beside it', 1600, 960, 219618),
  ('/media/scene-layers-{w}.webp', 'The layers of a burger, separated in the air', 'Melted cheese being poured over a burger on the grill plate', 1600, 2000, 245310)) AS t(url, was, now, width, height, bytes);
UPDATE "ProductImage" i SET "alt" = p.now FROM "photo" p WHERE i."url" = p.url AND i."alt" = p.was;
UPDATE "Media" m SET "alt" = CASE WHEN m."alt" = p.was THEN p.now ELSE m."alt" END, "name" = CASE WHEN m."name" = p.was THEN p.now ELSE m."name" END, "width" = p.width, "height" = p.height, "bytes" = p.bytes FROM "photo" p WHERE m."url" = p.url AND m."storage" = 'static';
DROP TABLE "photo";

-- Two new photographs for the story page. An empty database gets them from the seed instead.
INSERT INTO "Media" ("id", "url", "storage", "name", "alt", "folder", "width", "height", "bytes")
  SELECT gen_random_uuid()::text, v.url, 'static', v.alt, v.alt, 'Scenes', v.width, v.height, v.bytes FROM (VALUES
    ('/media/scene-grill-{w}.webp', 'Spiced chicken cooking over glowing coals', 1600, 1600, 364780),
    ('/media/scene-tomatoes-{w}.webp', 'A tray of roasted tomatoes', 1600, 960, 520434)) AS v(url, alt, width, height, bytes)
  WHERE EXISTS (SELECT 1 FROM "Media") AND NOT EXISTS (SELECT 1 FROM "Media" m WHERE m."url" = v.url);

CREATE FUNCTION pg_temp.photo_words(c jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN c @> '{"image": "/media/scene-table-{w}.webp", "alt": "A table covered with burgers, skewers, flatbread and drinks"}'::jsonb THEN c || '{"alt": "A tray of grilled skewers being shared, with a bowl of salad beside it"}'::jsonb
    WHEN c @> '{"image": "/media/scene-heat-{w}.webp", "alt": "Four tomatoes in a row, from raw to charred"}'::jsonb THEN c || '{"alt": "Four photographs of tomatoes: raw, roasted, blistered and charred on the grill"}'::jsonb
    WHEN c @> '{"image": "/media/scene-heat-{w}.webp", "alt": "Tomatoes from raw to charred"}'::jsonb THEN c || '{"image": "/media/scene-grill-{w}.webp", "alt": "Spiced chicken cooking over glowing coals"}'::jsonb
    WHEN c @> '{"image": "/media/scene-heat-{w}.webp", "alt": "Four tomatoes from raw to charred", "heading": "The theory, in four tomatoes."}'::jsonb THEN c || '{"image": "/media/scene-tomatoes-{w}.webp", "alt": "A tray of roasted tomatoes", "heading": "The theory, in a tray of tomatoes."}'::jsonb
    ELSE c END
$$;
UPDATE "PageSection" SET "content" = pg_temp.photo_words("content") WHERE "content" <> pg_temp.photo_words("content");
UPDATE "PageRevision" r SET "sections" = (SELECT coalesce(jsonb_agg(CASE WHEN e ? 'content' THEN jsonb_set(e, '{content}', pg_temp.photo_words(e->'content')) ELSE e END ORDER BY i), '[]'::jsonb) FROM jsonb_array_elements(r."sections") WITH ORDINALITY AS t(e, i))
  WHERE jsonb_typeof(r."sections") = 'array' AND r."sections"::text LIKE '%scene-%';
