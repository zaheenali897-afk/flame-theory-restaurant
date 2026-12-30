import { DEFAULT_MOTION, sectionDef, type Content, type Motion, type Section, type SectionType, type Styles } from "../../src/lib/cms/schema";

type Extra = { styles?: Styles; motion?: Partial<Motion>; visible?: boolean; name?: string };
const s = (type: SectionType, content: Content = {}, { styles, motion, visible = true, name = "" }: Extra = {}) => ({ type, content, styles: { ...sectionDef(type).styles, ...styles, base: { ...sectionDef(type).styles?.base, ...styles?.base } }, motion: { ...DEFAULT_MOTION, ...sectionDef(type).motion, ...motion }, visible, name });
type Draft = Omit<Section, "id">;
export type SeedPage = { slug: string; title: string; description: string; sections: Draft[] };

const img = (name: string) => `/media/${name}-{w}.webp`;
const link = (label: string, href: string) => ({ label, href });

export const PAGES: SeedPage[] = [
  { slug: "home", title: "Home", description: "A live-fire kitchen that treats temperature as an ingredient. Burgers, skewers, flatbreads and burnt desserts.", sections: [
    s("hero", {
      wordmark: "Flame Theory", heading: "Fire is an ingredient. We measure it.", body: "We print the cooking temperature beside the dish.", primary: link("See the menu", "/menu"), secondary: link("Book a table", "/reservations"),
      layers: [
        { name: "Bun", reading: "190°C", note: "Toasted cut side down, so sauce stays out of it." }, { name: "Red onion", reading: "Raw", note: "Sliced thin. Sharp enough to cut the fat." }, { name: "Tomato", reading: "4°C", note: "Kept cold on purpose. It is the contrast." },
        { name: "Cheddar", reading: "66°C", note: "Melts here. Any hotter and it splits." }, { name: "Beef", reading: "260°C", note: "The plate, not the meat. This makes the crust." },
      ], closing: "Now put it back together.",
    }),
    s("statement", { text: "At 140 degrees, meat turns brown and starts to taste like dinner. At 200, it starts to burn. We cook in the space between.", button: link("Read the theory", "/story") }),
    s("featured", { heading: "On the fire today", button: link("Full menu", "/menu") }),
    s("process", { heading: "The life of a fire", image: img("scene-embers"), alt: "Glowing embers", steps: [
      { title: "Lit", reading: "0 min", text: "Yellow flame, plenty of smoke. Pretty to look at, no use for cooking." }, { title: "Flame", reading: "15 min", text: "The wood catches properly. Flatbreads go in while the oven floor is at its hottest." },
      { title: "Coal", reading: "40 min", text: "Flames drop and the heat evens out. This is when the skewers go on." }, { title: "Ember", reading: "90 min", text: "Low, red and steady. Onions and mushrooms get buried and left alone." },
    ] }),
    s("heat", { heading: "Read the menu by heat", body: "The wider the name, the hotter the fire. Start at the top or work your way down.", limit: 7 }),
    s("imageBand", { image: img("scene-table"), alt: "A tray of grilled skewers being shared, with a bowl of salad beside it", heading: "Order more than one thing. Share all of it.", button: link("Start an order", "/menu") }),
    s("split", { heading: "One tomato, four temperatures", body: "Raw, it is sharp and wet. Warm, it turns sweet. Blistered, it goes smoky. Burnt, it tastes of the fire more than the fruit.\n\nWe use all four, in different places, on purpose.", image: img("scene-heat"), alt: "Four photographs of tomatoes: raw, roasted, blistered and charred on the grill", button: link("How we cook", "/story"), side: "left" }),
    s("offer", { heading: "Your offer goes here", body: "Create a coupon first, then add its code to this section and show it.", button: link("Order now", "/menu"), image: img("fire-corn"), alt: "Charred corn" }, { visible: false }),
    s("reviews", { heading: "What guests say", limit: 3 }),
    s("reserve", { heading: "Sit near the fire", body: "Pick a day and we will show you which times are free.", image: img("burnt-cheesecake"), alt: "A slice of burnt cheesecake" }),
    s("visit", { heading: "Find the fire" }),
    s("newsletter", { heading: "Hear when the menu changes", body: "One email when something new goes on the grill. Nothing else." }),
  ] },
  { slug: "menu", title: "Menu", description: "Burgers, skewers, flatbreads, sides, desserts and drinks, each with the temperature it is cooked at.", sections: [
    s("pageHeader", { heading: "The menu", body: "Search it, filter it, or sort by heat. Prices are what you pay for the dish as shown, before any extras." }, { styles: { base: { headingSize: 11, padBottom: 32 } } }), s("menu"),
  ] },
  { slug: "about", title: "About", description: "What Flame Theory cooks, how the kitchen works and what to expect when you visit.", sections: [
    s("pageHeader", { heading: "A kitchen built around a fire", body: "Flame Theory is a restaurant for people who like the crispy bits. We cook over charcoal, wood and open flame, and we write the temperature next to the dish." }),
    s("imageBand", { image: img("scene-table"), alt: "A full table of dishes" }),
    s("split", { heading: "Why we print the temperature", body: "Heat decides flavour more than any spice does. The same onion is sweet at one temperature and bitter at another.\n\nSo we put the number on the menu. It tells you what kind of dish is coming better than an adjective would.", image: img("blue-flame-burger"), alt: "The Blue Flame Burger", side: "right" }),
    s("split", { heading: "What to expect", body: "The kitchen is open, so it is warm and it smells of smoke. Dishes arrive when they are ready, in the order the fire finishes them.\n\nTell us about allergies when you order. Everything is cooked in one kitchen and shares the same heat.", image: img("fire-chicken"), alt: "Fire Chicken skewers", side: "left" }, { styles: { base: { bg: "#29231f", text: "#f1e8d8" } } }),
    s("faq", { heading: "Good to know", items: [
      { q: "Is there anything for vegetarians and vegans?", a: "Yes. Use the filters on the menu page to see only vegetarian, vegan or gluten free dishes." }, { q: "Can I change what is in a dish?", a: "Open the dish and choose from its options, or write a note in special instructions. We will do what we can." },
      { q: "Can I order online?", a: "Yes, for delivery or pickup when the kitchen is open. You pay in cash on delivery or at the counter." }, { q: "Do I need to book?", a: "Booking online holds a table for you. Walk-ins are seated when there is space." },
    ] }),
    s("reserve", { heading: "Come and see it lit", image: img("smoked-lemonade"), alt: "Smoked Lemonade" }),
  ] },
  { slug: "story", title: "Our story", description: "The idea behind the name: what happens to food at each temperature, and why we cook with fire.", sections: [
    s("pageHeader", { heading: "It starts with a theory", body: "Cooking is mostly a question of how hot, and for how long. Fire is the oldest way to ask it.", image: img("scene-embers"), alt: "Embers glowing" }, { styles: { base: { bg: "#171715", text: "#f1e8d8", headingSize: 9 } } }),
    s("statement", { text: "The colour of a flame tells you how hot it is. Red is the coolest. Then orange, then yellow. Blue is the hottest, and it is the one people trust the least.", button: link("", "") }),
    s("process", { heading: "What heat does to food", image: img("scene-grill"), alt: "Spiced chicken cooking over glowing coals", steps: [
      { title: "Fat melts", reading: "60°C", text: "Cheese slumps, butter runs, meat starts to loosen." }, { title: "Water leaves", reading: "100°C", text: "Until the surface is dry, nothing can brown. This is the patient part." },
      { title: "Things turn brown", reading: "140°C", text: "Proteins and sugars react and make hundreds of new flavours. Toast, crust and roast all begin here." }, { title: "Sugar darkens", reading: "170°C", text: "Sweet becomes nutty, then bitter. Onions live on this line." }, { title: "Char", reading: "200°C", text: "A little is smoke and bite. A lot is a mistake. Knowing the difference is the job." },
    ] }),
    s("split", { heading: "Why not just use an oven?", body: "We do, for bread and cheesecake. But an oven heats the air and waits. Fire heats the surface now, and fat falling on coals sends flavour straight back up.\n\nIt is harder to control. That is why we measure it.", image: img("beef-kofta"), alt: "Beef kofta", button: link("See the skewers", "/menu/skewers"), side: "right" }),
    s("imageBand", { image: img("scene-tomatoes"), alt: "A tray of roasted tomatoes", heading: "The theory, in a tray of tomatoes.", button: link("Taste it", "/menu") }),
  ] },
  { slug: "contact", title: "Contact", description: "Write to us, find our address and check our opening hours.", sections: [
    s("pageHeader", { heading: "Talk to us", body: "Questions, large groups, allergies or something that went wrong. All of it reaches the same people." }), s("contact", { heading: "Send a message", body: "Include your order number if this is about an order." }, { styles: { base: { padTop: 24 } } }), s("visit", { heading: "Where and when" }, { styles: { base: { bg: "#f1e8d8", text: "#171715" } } }),
  ] },
  { slug: "reservations", title: "Reservations", description: "Pick a date, a time and a party size. We will confirm your table.", sections: [
    s("pageHeader", { heading: "Book a table", body: "Choose a time that suits you. We will confirm it by email or phone." }, { styles: { base: { headingSize: 9 } } }), s("booking", {}, { styles: { base: { padTop: 0 } } }), s("visit", { heading: "Opening hours" }, { styles: { base: { bg: "#29231f", text: "#f1e8d8" } } }),
  ] },
  { slug: "reviews", title: "Reviews", description: "What guests think of Flame Theory, in their own words.", sections: [
    s("pageHeader", { heading: "From the tables", body: "Written by people with an account here. Reviews marked as a verified purchase come from someone whose order we completed." }), s("reviews", { heading: "Guest reviews", limit: 60 }, { styles: { base: { padTop: 24 } } }),
  ] },
  { slug: "privacy", title: "Privacy policy", description: "What we collect, why, and what you can ask us to do with it.", sections: [s("text", { heading: "Privacy policy", body: `This is a starting policy. The restaurant should check it against local law before opening.

## What we collect
- Account details: your name, email and, if you add them, phone and address.
- Orders: what you ordered, where it goes and how you paid. We do not collect card numbers.
- Bookings, messages and reviews that you send us.
- Your email, if you sign up to hear about the menu.

## Why
We use this to cook and deliver your order, hold your table, answer you and keep records of sales. We do not sell it.

## Cookies
We use two cookies. One keeps you logged in and one remembers your order. Neither follows you to other websites.

## Who can see it
Restaurant staff who need it to do their job, and the companies that host this website and its database.

## Your choices
You can change your details from your account at any time. To get a copy of your data or have it deleted, write to us from the contact page.` }, { styles: { base: { padTop: 160 } } })] },
  { slug: "terms", title: "Terms of service", description: "The rules for ordering, booking and reviewing on this website.", sections: [s("text", { heading: "Terms of service", body: `These are starting terms. The restaurant should check them against local law before opening.

## Orders
An order is accepted when its status changes to Confirmed. If we cannot make something, we will contact you.

## Prices
The price at checkout is the price you pay. If a price changes before you place the order, we will show you the new total first.

## Payment
You pay in cash on delivery or at the counter when you collect.

## Bookings
A booking is held once we confirm it. If you cannot come, cancel it from your account or tell us.

## Allergies
Allergen notes describe the ingredients in each dish. All food is prepared in one kitchen, so we cannot promise that any dish is free from traces.

## Reviews
Write about your own visit. We check reviews before publishing, and we remove ones that are abusive, private or not about the restaurant. We do not remove a review for being critical.

## Accounts
Keep your password private. We may restrict an account that is used to abuse staff or place false orders.` }, { styles: { base: { padTop: 160 } } })] },
  { slug: "refunds", title: "Refunds and cancellations", description: "How to cancel an order or booking, and what happens if something is wrong.", sections: [s("text", { heading: "Refunds and cancellations", body: `This is a starting policy. The restaurant should check it against local law before opening.

## Cancelling an order
You can cancel from your account while the order is still Pending. Once the kitchen confirms it, contact us straight away and we will tell you if it can still be stopped.

## If something is wrong
Tell us the same day, with your order number and a photo if you can. We will replace the dish or refund it.

## How refunds are paid
Orders are paid in cash or at the counter, so refunds are given the same way, or by another method we agree with you.

## Cancelling a booking
Cancel from your account, or contact us. There is no charge.` }, { styles: { base: { padTop: 160 } } })] },
];
