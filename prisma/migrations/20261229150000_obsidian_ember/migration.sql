-- "Obsidian & Ember": moves content that still wears the first release's starter colours to the new palette.
-- Only those exact starter values are replaced. A colour the owner chose stays as it is, and no other data is touched.
ALTER TABLE "Category" ALTER COLUMN "color" SET DEFAULT '#29231f';
UPDATE "Category" SET "color" = '#29231f' WHERE lower("color") IN ('#cd2b18', '#f0b9b8', '#1f3fd0', '#9fb08c');

CREATE FUNCTION pg_temp.ember_set(s jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN jsonb_typeof(s) <> 'object' THEN s ELSE s || jsonb_strip_nulls(jsonb_build_object(
    'bg', CASE lower(s->>'bg') WHEN '#4a0a1f' THEN '#171715' WHEN '#cd2b18' THEN '#29231f' WHEN '#1f3fd0' THEN '#29231f' WHEN '#f0b9b8' THEN '#29231f' WHEN '#9fb08c' THEN '#f1e8d8' WHEN '#fbf3ef' THEN '#f1e8d8' END,
    'bg2', CASE lower(s->>'bg2') WHEN '#4a0a1f' THEN '#171715' WHEN '#cd2b18' THEN '#29231f' WHEN '#1f3fd0' THEN '#29231f' WHEN '#f0b9b8' THEN '#29231f' WHEN '#9fb08c' THEN '#f1e8d8' WHEN '#fbf3ef' THEN '#f1e8d8' END,
    -- Dark lettering on the old pink becomes ivory, because that ground is now charcoal. With no ground of its own the page is dark too.
    'text', CASE WHEN lower(s->>'text') = '#4a0a1f' THEN CASE WHEN lower(coalesce(s->>'bg', '')) IN ('#9fb08c', '#fbf3ef') THEN '#171715' ELSE '#f1e8d8' END
                 WHEN lower(s->>'text') = '#fbf3ef' THEN '#f1e8d8' WHEN lower(s->>'text') = '#f0b9b8' THEN '#e8a06a' WHEN lower(s->>'text') IN ('#cd2b18', '#1f3fd0') THEN '#c65b32' WHEN lower(s->>'text') = '#9fb08c' THEN '#e8a06a' END,
    'borderColor', CASE WHEN lower(s->>'borderColor') IN ('#4a0a1f', '#cd2b18', '#1f3fd0') THEN '#c65b32' WHEN lower(s->>'borderColor') IN ('#f0b9b8', '#9fb08c') THEN '#e8a06a' WHEN lower(s->>'borderColor') = '#fbf3ef' THEN '#f1e8d8' END
  )) END
$$;
CREATE FUNCTION pg_temp.ember_styles(st jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN jsonb_typeof(st) <> 'object' THEN st ELSE coalesce((SELECT jsonb_object_agg(key, pg_temp.ember_set(value)) FROM jsonb_each(st)), '{}'::jsonb) END
$$;

UPDATE "PageSection" SET "styles" = pg_temp.ember_styles("styles") WHERE "styles"::text ~* '#(4a0a1f|cd2b18|1f3fd0|f0b9b8|9fb08c|fbf3ef)';
UPDATE "PageRevision" r SET "sections" = (SELECT coalesce(jsonb_agg(CASE WHEN e ? 'styles' THEN jsonb_set(e, '{styles}', pg_temp.ember_styles(e->'styles')) ELSE e END ORDER BY i), '[]'::jsonb) FROM jsonb_array_elements(r."sections") WITH ORDINALITY AS t(e, i))
  WHERE jsonb_typeof(r."sections") = 'array' AND r."sections"::text ~* '#(4a0a1f|cd2b18|1f3fd0|f0b9b8|9fb08c|fbf3ef)';
-- The brand record's colour names changed with the palette. The site fills in the new ones.
UPDATE "Setting" SET "value" = "value" - 'theme' WHERE "key" = 'brand' AND "value"->'theme' ? 'burgundy';

-- The starter food pictures were made again on dark stone, so their descriptions change too. Only unedited descriptions are replaced.
CREATE TEMP TABLE "ember_alt" AS SELECT * FROM (VALUES
  ('A cheeseburger with a dark seared patty on a pink background', 'A cheeseburger with a dark seared patty on dark stone'),
  ('A double cheeseburger on a red background', 'A double cheeseburger on dark stone'),
  ('A burger with torched blue cheese on a cobalt blue background', 'A burger with torched blue cheese on dark stone'),
  ('A mushroom burger with white cheese on a sage green background', 'A mushroom burger with white cheese on dark stone'),
  ('Three beef kofta skewers on a blue plate with pickled onion and lemon', 'Three beef kofta skewers on a dark plate with pickled onion and lemon'),
  ('Three red chicken skewers with peppers on a white plate against blue', 'Three red chicken skewers with peppers on a pale stoneware plate'),
  ('Halloumi and tomato skewers on a dark plate against red', 'Halloumi and tomato skewers on a dark plate'),
  ('A round flatbread with tomatoes, mozzarella and basil on blue', 'A round flatbread with tomatoes, mozzarella and basil on dark stone'),
  ('A flatbread with rings of burnt onion and white cheese on burgundy', 'A flatbread with rings of burnt onion and white cheese on dark stone'),
  ('A blue cup of thick-cut fries on red', 'A dark cup of thick-cut fries, with a few beside it'),
  ('A tall glass of bright blue soda with ice', 'A tall glass of deep blue soda with ice')) AS t(a, b);
UPDATE "ProductImage" i SET "alt" = t.b FROM "ember_alt" t WHERE i."alt" = t.a;
UPDATE "Media" m SET "alt" = t.b FROM "ember_alt" t WHERE m."alt" = t.a;
DROP TABLE "ember_alt";
