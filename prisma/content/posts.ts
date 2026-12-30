/** Starter articles. General cooking knowledge only: nothing here describes this restaurant's staff, guests or history. */
type Picture = [name: string, alt: string, caption?: string, tall?: boolean];
export type StarterPost = { slug: string; title: string; topic: string; excerpt: string; cover: Picture; body: (string | Picture)[]; dish: string; at: string };

export const POSTS: StarterPost[] = [
  {
    slug: "how-to-read-a-charcoal-fire", title: "How to read a charcoal fire", topic: "Fire", dish: "beef-kofta", at: "2026-12-30T09:05:00Z",
    excerpt: "Most barbecues go wrong in the first half hour, before any food is involved. The coals tell you when they are ready.",
    cover: ["blog-charcoal-chimney", "Sparks and flames rising from a metal chimney starter full of charcoal"],
    body: [
      `Charcoal gives you no dial. What it gives you is colour, and once you can read that you can cook almost anything over it.

## Light it from below

A chimney starter is a metal tube with a grate near the bottom. Fill it with charcoal, put a natural firelighter underneath and leave it alone. Heat rises through the stack and lights each layer in turn.

Skip the lighter fluid. If it has not burned off completely, you can taste it.`,
      ["blog-grill-alight", "Flames rising from charcoal in a round grill with the grate lifted off", "Tall yellow flames look like cooking heat. They are not, yet."],
      `## Wait for the flames to drop

New charcoal burns with tall yellow flames and leaves soot on food. Give it 20 to 30 minutes. The flames shrink, the black turns grey, and the coals glow orange underneath. That is the moment to spread them out.

## Know the four stages

- Black with yellow flames: too early. Put nothing on it.
- Grey edges, orange middle: fierce heat, good for thin meat and quick browning.
- Grey all over with a steady glow: the long, useful middle. Most cooking happens here.
- Thick white ash, dull red: gentle heat. Bury an onion in it and walk away.`,
      ["blog-ashed-coals", "Charcoal covered in pale grey ash with orange heat glowing between the pieces", "Grey outside, orange inside. Now you can cook."],
      `## Use your hand

Hold your palm about 12 cm above the grate and count. If you have to pull away after two seconds, it is hot enough to sear. Four or five seconds is medium. Eight or more is low.

## Leave yourself an exit

Pile the coals on one side only. If fat drips and the fire flares, you can move the food to the empty side and close the lid instead of fighting it. That one habit saves more dinners than any thermometer.

One warning: burning charcoal gives off carbon monoxide, which you cannot see or smell. Never use it indoors, in a tent or in a garage, even with the door open.`,
    ],
  },
  {
    slug: "wood-charcoal-or-gas", title: "Wood, charcoal or gas?", topic: "Fire", dish: "blistered-tomato-flatbread", at: "2026-12-30T09:04:00Z",
    excerpt: "Three fuels, three kinds of heat. None of them is best, but each is much better at some things than others.",
    cover: ["blog-oven-fire", "Logs burning at the back of a brick oven with flatbreads baking in front of them"],
    body: [
      `People argue about this as if it were a question of taste. Mostly it is a question of what you are cooking and how much time you have.

## Wood: the most flavour, the least control

Wood burns in stages. First the water leaves, then the gases catch light and make flames, and at the end you are left with charcoal. The smoke carries small, fragrant compounds from the wood itself, and those are what people mean by a smoky taste.

Use hard, dry wood such as oak, beech or a fruit tree. Softwoods like pine are full of resin and make food taste of it. Never burn wood that has been painted or treated.`,
      ["blog-split-logs", "Cut ends of stacked, cracked, dry logs", "Cracks across the end grain are a good sign that the wood is dry."],
      `In a brick oven, the walls and floor soak up the heat for hours and give it back all at once. That is why a flatbread can be blistered on top and crisp underneath in about 90 seconds.

## Charcoal: steady and very hot

Charcoal is wood with the water and most of the smoke already driven off. It burns hotter and more evenly, and most of its heat reaches the food as radiation, in straight lines, the way sunlight does. That is what browns the surface of a skewer quickly.

Charcoal on its own does not taste of much. The flavour comes from fat and juices that fall on the coals, turn to smoke and rise again.`,
      ["blog-gas-flame", "A ring of blue flame on a gas burner in the dark", "Blue means the gas is burning completely. Yellow tips mean it needs more air."],
      `## Gas: instant and exact

Gas adds no flavour, and that is its strength. It is hot the second you light it and gone the second you turn it off, which is what you want when toasting cheese with a torch or finishing a sauce.

## So which one?

- Bread, pizza and whole vegetables: wood.
- Skewers, burgers and anything with fat to drip: charcoal.
- Sauces, sugar work and Tuesday night: gas.`,
    ],
  },
  {
    slug: "why-brown-food-tastes-better", title: "Why brown food tastes better", topic: "Technique", dish: "theory-burger", at: "2026-12-30T09:03:00Z",
    excerpt: "Bread crust, seared beef and roast coffee share one piece of chemistry. It starts at about 140 degrees, and water is what stops it.",
    cover: ["blog-searing-pan", "A cook turning a piece of meat in a hot black frying pan, seen from above"],
    body: [
      `Boil a piece of beef and it goes grey. Put the same piece in a hot pan and it goes brown, smells wonderful and tastes of far more than beef. Nothing was added. Something was made.

## The reaction

When proteins and certain sugars get hot together, they react and form hundreds of new flavours along with the brown colour. It is called the Maillard reaction, after Louis-Camille Maillard, the French chemist who described it in 1912.

It happens slowly at low temperatures and picks up speed at around 140°C. Push far past 180°C and bitter, burnt flavours start to take over.`,
      ["blog-brown-crust", "The corner of a golden flatbread, dark brown where the crust has bubbled up", "The darkest bubbles are where the dough was thinnest and dried first."],
      `## Water is the enemy

Water boils at 100°C. While a surface is wet it cannot get much hotter than that, so it steams instead of browning. Nearly every tip about searing is really a tip about drying:

- Pat meat dry with paper just before it goes in.
- Salt it either right before cooking or at least 40 minutes ahead. In between, the salt has pulled water out and it has not gone back in.
- Leave space. A crowded pan traps steam.
- Let it sit. Food that sticks is often not brown yet. When it is, it lets go.`,
      ["blog-kitchen-line", "A cook in white at a restaurant stove with flames leaping from the pan", "Restaurant burners are far stronger than home ones, so a pan recovers its heat faster when cold food lands in it."],
      `## Browning is not caramelising

Caramelising is what sugar does on its own, without protein, and most sugars need 160°C or more. Onions do both at once, which is part of why they are so good.

## At home

Heat the pan for longer than feels polite. Cook in two batches instead of one. And stop at brown: a little char at the edges tastes of fire, but a black crust only tastes black.`,
    ],
  },
  {
    slug: "kofta-that-stays-on-the-skewer", title: "Kofta that stays on the skewer", topic: "Recipes", dish: "beef-kofta", at: "2026-12-30T09:02:00Z",
    excerpt: "If your kofta falls into the fire, the problem started in the bowl. Fat, salt and cold hands fix it.",
    cover: ["blog-kofta-coals", "Minced meat skewers on flat metal blades cooking over white-hot charcoal beside grilled tomatoes"],
    body: [
      `Kofta has no egg and no breadcrumbs to hold it together. It should not need them. What holds it is the meat itself, if you treat it properly.

## For 8 skewers

- 800 g minced beef or lamb, about 20 percent fat
- 1 onion, grated, with the juice squeezed out hard
- 2 cloves of garlic, crushed
- A large handful of parsley, finely chopped
- 2 teaspoons cumin seed and 2 teaspoons coriander seed, toasted and ground
- 1 teaspoon chilli flakes
- 2 teaspoons fine salt`,
      ["blog-coriander-seed", "A wooden spoon full of whole coriander seeds over a bowl of more", "Toast the seeds whole, then grind them. The smell will tell you why."],
      `## Method

Toast the cumin and coriander in a dry pan for a minute or two, until they smell strong, then grind them.

Put everything in a bowl and knead it with your hand for 4 to 5 minutes, as if it were dough. The salt draws out sticky proteins, and the mix goes from loose crumbs to something that clings to the bowl. This is the step people skip, and it is the one that matters.

Chill it for at least an hour. Cold fat holds its shape.

Wet your hands, take about 100 g and press it along a flat metal skewer, no thicker than 2 cm. Round skewers let the meat spin. Pinch both ends tight.

Cook over hot, grey coals for 7 to 8 minutes, turning often. If you can, rest the skewers across the sides of the grill so the meat never touches the bars and has nothing to stick to.

Minced meat needs to be cooked through: 71°C in the middle.

## What to serve with it

Flatbread to pull the meat off with, raw onion with lemon and parsley, and tomatoes blackened over the same fire.`,
    ],
  },
  {
    slug: "corn-three-ways-over-a-fire", title: "Corn, three ways over a fire", topic: "Recipes", dish: "fire-corn", at: "2026-12-30T09:01:00Z",
    excerpt: "In the husk, on the grate, or straight on the coals. The same cob comes out as three different dishes.",
    cover: ["blog-corn-cut", "Fresh corn on the cob on a dark wooden board, two pieces cut across"],
    body: [
      `Corn starts turning its sugar into starch once it is picked, so buy it fresh and cook it soon. The husk should be green and damp, and the silk pale and a little sticky, not brown and dry.

## In the husk: the sweet one

Leave the husk on and put the whole cob on a medium grill for 15 to 20 minutes, turning now and then. The leaves blacken and the corn steams inside. It comes out juicy and tastes mostly of itself, with a little smoke. The silk slides off with the husk.

## On the grate: the one everybody knows

Peel it and lay it over hot coals for 8 to 10 minutes, a quarter turn at a time. Some kernels go dark and nutty while the ones beside them stay sweet. Do not oil it first, because the oil drips and flares. Butter it afterwards.`,
      ["blog-corn-grill", "A hand turning charred corn on the cob on an outdoor grill", "Uneven is right. The dark kernels are there to make the yellow ones taste sweeter."],
      `## On the coals: the bold one

Wait until the coals are grey all over. Lay the peeled cob directly on them and turn it every 30 seconds or so for about 4 minutes. Brush off the ash. It is smoky, chewy and a little bitter, so it needs salt, fat and something sour.

## Then dress it`,
      ["blog-corn-dressed", "Four grilled cobs with the husks pulled back, covered in white cheese, chilli and herbs", "White cheese, chilli, lime and herbs, in the style of Mexican elote.", true],
      `- Butter, salt and black pepper. Hard to beat.
- Lime, chilli and crumbled salty white cheese over a thin layer of mayonnaise.
- Soft butter beaten with smoked paprika and garlic.

Dress it while it is hot, so everything melts into the gaps.`,
    ],
  },
  {
    slug: "burnt-cheesecake-is-supposed-to-look-like-that", title: "Burnt cheesecake is supposed to look like that", topic: "Recipes", dish: "burnt-cheesecake", at: "2026-12-30T09:00:00Z",
    excerpt: "No crust, no water bath and an oven most bakers would call a mistake. The black top is the point.",
    cover: ["blog-cheesecake-cutting", "Hands cutting into a small burnt cheesecake with a dark top, still in its baking paper"],
    body: [
      `Most cheesecake recipes are afraid of colour. This one, made famous by a bar called La Viña in San Sebastián in the north of Spain, goes the other way. It is baked hot until the top is nearly black and the middle still trembles.

The dark top is bitter, like the edge of a good caramel. Under it the cake is sweet and close to a custard. Each needs the other.`,
      ["blog-cheesecake-crumb", "A burnt cheesecake on baking paper with a slice taken out, showing its pale, creamy middle", "Dark outside, barely set inside.", true],
      `## You need

- 900 g full-fat cream cheese, at room temperature
- 300 g sugar
- 6 eggs
- 450 ml double cream
- 30 g plain flour
- Half a teaspoon of salt`,
      ["blog-cream-cheese", "A glass bowl of soft white cream cheese on a wooden table", "Take the cheese out two hours early. Cold cheese makes lumps that never leave."],
      `## Method

Heat the oven to 220°C, or 200°C with a fan. Line a deep 23 cm tin with two large sheets of baking paper, crumpled and pushed into the corners so they stand well above the rim. The cake will rise over the tin and then sink.

Beat the cheese and sugar until smooth. Add the eggs one at a time, then the cream and salt. Sift in the flour and stir until it disappears. Mix gently, since you want as little air as possible.

Pour it in and bake for 45 to 55 minutes. The top should be a very dark brown and the middle should wobble like jelly when you nudge the tin. If it looks set, it has gone too far.

## The hard part

Let it cool in the tin for at least three hours, or it will run when you cut it. Eat it at room temperature the same day. Keep what is left in the fridge and take it out an hour before you want it.`,
    ],
  },
];
