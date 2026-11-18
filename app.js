/* ============================================================
   Nourish — workday diet, recipe & weight planner
   Thyroid + pre-diabetes + vitamin deficiency aware.
   No libraries. Data stays in this browser (localStorage).
   ============================================================ */

"use strict";

/* ---------------- Safe storage (works on file:// too) ---------------- */
const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }
};

const KEYS = {
  settings: "nourish_settings_v2",
  weights: "nourish_weights_v2",
  checked: "nourish_checked_v2"
};

/* ---------------- Helpers ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const fmt = (n) => Number(n).toLocaleString("en-IN");
const dateKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const niceDate = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

let toastTimer = null;
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
}

/* ============================================================
   CONTENT DATA
   ============================================================ */

const ROUTINE = [
  {
    period: "Morning (before work)", icon: "🌅", items: [
      {
        id: "warm-water", time: "6:15 AM", type: "habit", tag: "Hydration",
        title: "Warm water with lemon",
        desc: "1–2 cups of warm (not boiling) water with a squeeze of lemon. Sip slowly, before anything else.",
        benefits: ["Rehydrates after sleep", "Gentle digestion", "Steady start"],
        thyroid: "Hydration supports thyroid hormone conversion. Start the day without sugar or caffeine."
      },
      {
        id: "medication", time: "6:30 AM", type: "med", tag: "If prescribed",
        title: "Thyroid medicine on an empty stomach",
        desc: "Plain water only. Wait 30–60 minutes before breakfast. Keep dairy, calcium, iron and coffee at least 4 hours away.",
        benefits: ["Better absorption", "Steady hormone levels"],
        thyroid: "Follow your doctor's exact instructions — this habit matters more than any food."
      },
      {
        id: "breakfast", time: "7:15 AM", type: "food", tag: "Low-GI",
        title: "Protein breakfast: seeds + egg/curd",
        desc: "Selenium oats with ground flax and sunflower seeds, plus a boiled egg or thick curd and berries. See Recipes tab.",
        benefits: ["Stable blood sugar", "Selenium", "Iodine", "Full till 11"],
        thyroid: "Seeds give selenium; egg and dairy give iodine, B12 and vitamin D — all three matter here."
      },
      {
        id: "morning-walk", time: "7:50 AM", type: "move", tag: "10–15 min",
        title: "Brisk walk before you leave",
        desc: "A quick walk around the block, or 8 rounds of surya namaskar before getting ready.",
        benefits: ["Blood sugar control", "Mood", "Gentle calorie burn"],
        thyroid: "Short, regular movement is safer than intense exercise when your thyroid is underactive."
      }
    ]
  },
  {
    period: "Work hours (9 AM – 7 PM)", icon: "💼", items: [
      {
        id: "desk-water", time: "9:30 AM", type: "habit", tag: "Hydration",
        title: "Keep a water bottle at your desk",
        desc: "Aim for 2–2.5 L by evening. Sip through the day instead of drinking large amounts at once.",
        benefits: ["Hydration", "Craving control", "Focus"],
        thyroid: "Dehydration can worsen the fatigue and constipation that often come with hypothyroidism."
      },
      {
        id: "mid-snack", time: "10:45 AM", type: "food", tag: "Desk snack",
        title: "1–2 Brazil nuts + an apple",
        desc: "Brazil nuts with an apple, pear or berries, plus green tea. No biscuits, sweets or sweetened coffee.",
        benefits: ["Selenium", "Fiber", "Prevents 11 AM crash"],
        thyroid: "1–2 Brazil nuts cover your selenium need for the day — a whole handful is not better."
      },
      {
        id: "lunch", time: "12:30 PM", type: "food", tag: "Packed lunch",
        title: "Low-GI packed lunch bowl",
        desc: "Quinoa/brown rice + dal + cooked vegetables + salad + curd. Eat vegetables first, protein second, grains last.",
        benefits: ["Steady glucose", "Complete protein", "Iron"],
        thyroid: "Cook cabbage, broccoli and cauliflower, and use a little iodised salt."
      },
      {
        id: "post-lunch-walk", time: "1:15 PM", type: "move", tag: "10 min",
        title: "10-minute walk after lunch",
        desc: "Walk the office floor, take the stairs, or do a short outdoor loop after eating.",
        benefits: ["Flattens glucose spike", "Digestion", "Energy"],
        thyroid: "This one habit is one of the most effective things you can do for pre-diabetes."
      },
      {
        id: "afternoon-snack", time: "3:30 PM", type: "food", tag: "Desk snack",
        title: "Protein snack before the 4 PM crash",
        desc: "Thick curd + roasted chickpeas, or a berry protein smoothie with no added sugar.",
        benefits: ["Protein", "Satiety", "No sugar spike"],
        thyroid: "Regular fueling prevents the slump and stops you from overeating at dinner."
      },
      {
        id: "desk-move", time: "5:30 PM", type: "move", tag: "5 min",
        title: "Stand, stretch, walk",
        desc: "Roll your shoulders, stretch your neck and hips, and take a short walk to the pantry or washroom.",
        benefits: ["Less stiffness", "Better glucose", "Energy"],
        thyroid: "Breaking up long sitting improves insulin sensitivity."
      }
    ]
  },
  {
    period: "Evening & night", icon: "🌙", items: [
      {
        id: "workout", time: "7:20 PM", type: "move", tag: "45–60 min",
        title: "Strength + cardio after work",
        desc: "Warm-up → strength training → 20–25 min cardio → cool down. Weekly split is in the Workouts tab.",
        benefits: ["Preserves muscle", "Raises metabolism", "Better insulin response"],
        thyroid: "Too tired? Swap to a 30-minute walk. Consistency beats intensity."
      },
      {
        id: "dinner", time: "8:15 PM", type: "food", tag: "Light meal",
        title: "Light, low-GI dinner",
        desc: "1 whole-wheat roti or ½ cup quinoa + steamed fish/chicken/paneer/tofu + 2 cups cooked vegetables + salad.",
        benefits: ["Protein", "Satiety", "Sleep-friendly"],
        thyroid: "Keep it lighter than lunch; include cooked vegetables and a protein source."
      },
      {
        id: "post-dinner-walk", time: "8:45 PM", type: "move", tag: "10 min",
        title: "10-minute walk after dinner",
        desc: "A slow walk around the block or your living room — no need to change clothes or break a sweat.",
        benefits: ["Blood sugar", "Digestion", "Relaxation"],
        thyroid: "Especially important for pre-diabetes — it uses up the glucose from dinner."
      },
      {
        id: "bedtime-drink", time: "9:45 PM", type: "habit", tag: "Wind down",
        title: "Warm turmeric milk or herbal tea",
        desc: "Warm milk with a pinch of turmeric and black pepper, or chamomile/ginger tea. Skip the milk if lactose intolerant.",
        benefits: ["Relaxation", "Sleep support"],
        thyroid: "Aim for 7–8 uninterrupted hours; sleep helps regulate TSH."
      },
      {
        id: "sleep", time: "10:30 PM", type: "habit", tag: "7–8 hours",
        title: "Lights out by 10:30 PM",
        desc: "Keep screens away 30 minutes before bed and hold the same sleep and wake times even on weekends.",
        benefits: ["Hormone balance", "Recovery", "Appetite control"],
        thyroid: "Poor sleep raises cortisol and cravings, making thyroid symptoms and weight loss harder."
      }
    ]
  }
];

const RECIPES = [
  {
    id: "selenium-oats", icon: "🥣", name: "Selenium Super Oats", meal: "Breakfast", filter: "Breakfast", prep: "10 min", serves: "Serves 1",
    ingredients: ["½ cup rolled oats", "1 cup milk (or fortified plant milk)", "1 tsp ground flaxseed", "1 tsp sunflower seeds", "1 boiled egg OR ½ cup thick curd", "½ banana or ½ cup berries", "Pinch cinnamon + cardamom"],
    steps: ["Boil the milk and add the oats. Cook 5 minutes, stirring.", "Stir in flaxseed, cinnamon and cardamom.", "Top with sunflower seeds, fruit and the egg or curd.", "Skip added honey — berries give sweetness without a glucose spike."],
    thyroid: "Flax and sunflower seeds supply selenium; milk, egg and curd supply iodine, B12 and vitamin D.",
    sugar: "Oats are low-GI and the protein/fat slows digestion — pair with berries, not banana alone if glucose is high.",
    vitamin: "Good source of B12, selenium and (if milk is fortified) vitamin D."
  },
  {
    id: "moong-chilla", icon: "🥞", name: "Moong Dal & Spinach Chilla", meal: "Breakfast", filter: "Breakfast", prep: "15 min + soaking", serves: "Makes 2",
    ingredients: ["1 cup moong dal, soaked 2 hours", "1 cup finely chopped spinach", "2 tbsp onion, ginger-green chilli", "½ tsp cumin, pinch turmeric, salt", "2 tbsp thick curd to serve", "1 tsp oil for the tawa"],
    steps: ["Grind the soaked dal with spinach, onion, ginger, chilli, cumin and turmeric to a thick batter.", "Rest the batter for 10 minutes.", "Heat a tawa, pour small chillas and brush with a little oil.", "Cook both sides until golden; serve with 2 tbsp curd."],
    thyroid: "Dal and spinach provide iron and folate without goitrogen concerns — iron deficiency can worsen hypothyroidism.",
    sugar: "High protein and fiber, low GI — keeps you full through the first meeting.",
    vitamin: "Rich in folate and plant iron; lemon or a vitamin-C fruit with it improves iron absorption."
  },
  {
    id: "egg-bhurji", icon: "🍳", name: "Egg & Spinach Bhurji + 1 Roti", meal: "Breakfast", filter: "Breakfast", prep: "12 min", serves: "Serves 1",
    ingredients: ["2 eggs", "1 cup spinach", "½ onion, ½ tomato, chopped", "Pinch turmeric, black pepper, salt", "1 whole-wheat phulka", "1 tsp oil"],
    steps: ["Heat oil, sauté onion, then add tomato, spinach and turmeric.", "Beat the eggs and pour into the pan.", "Scramble gently until just set; finish with black pepper.", "Eat with 1 whole-wheat phulka — vegetables and egg first, roti last."],
    thyroid: "Eggs give iodine, selenium and B12 — three nutrients your thyroid and energy levels need.",
    sugar: "The protein and vegetables blunt the glucose rise from the roti.",
    vitamin: "Egg yolk provides B12 and some vitamin D; spinach provides iron and folate."
  },
  {
    id: "brazil-curd-bowl", icon: "🫐", name: "Brazil Nut & Berry Curd Bowl", meal: "Mid-morning snack", filter: "Snacks", prep: "5 min", serves: "Serves 1",
    ingredients: ["½ cup thick curd or Greek yogurt", "1–2 Brazil nuts, chopped", "½ cup berries or an apple, diced", "1 tsp chia seeds", "Pinch cinnamon"],
    steps: ["Stir the cinnamon into the curd.", "Top with fruit, chopped Brazil nuts and chia seeds.", "Pack in a small container for your 10:45 AM desk break."],
    thyroid: "1–2 Brazil nuts meet the day's selenium requirement — do not increase the quantity.",
    sugar: "No added sugar; berries keep the glycaemic load low. Pair fruit with curd, never alone.",
    vitamin: "Curd supplies B12 and calcium; keep this snack 4 hours away from thyroid medicine."
  },
  {
    id: "lunch-bowl", icon: "🥗", name: "Low-GI Packed Lunch Bowl", meal: "Lunch", filter: "Lunch", prep: "20 min", serves: "Serves 1",
    ingredients: ["½ cup cooked quinoa or brown rice", "½ cup moong or chana dal", "1 cup cooked broccoli, cabbage and carrot", "1 cup cucumber-tomato salad + lemon", "½ cup curd", "1 tsp olive oil, roasted cumin, iodised salt"],
    steps: ["Cook the grains and dal; steam the vegetables until just tender.", "Layer grains, dal and vegetables in a lunch box.", "Dress the salad with lemon, olive oil, cumin and a little iodised salt.", "Keep curd in a separate small container."],
    thyroid: "Cooking cruciferous vegetables reduces their goitrogen effect; iodised salt covers iodine.",
    sugar: "Eat in this order — salad, then dal/protein, then grains. Walk 10 minutes after lunch.",
    vitamin: "Dal and greens give iron; lemon's vitamin C boosts iron absorption; curd gives B12."
  },
  {
    id: "chickpea-crunch", icon: "🧆", name: "Roasted Chickpea Crunch", meal: "Afternoon snack", filter: "Snacks", prep: "15 min", serves: "Makes 2 jars",
    ingredients: ["1 cup boiled chickpeas", "1 tsp olive oil", "½ tsp chaat masala, ¼ tsp cumin", "Pinch salt", "1 tsp sesame seeds (optional)"],
    steps: ["Pat the boiled chickpeas completely dry with a towel.", "Toss with oil, spices and sesame seeds.", "Roast at 200°C for 12–15 minutes, or air-fry until crisp.", "Cool and store in an airtight jar at your desk."],
    thyroid: "Chickpeas and sesame provide zinc and iron, both important when thyroid function is low.",
    sugar: "Low-GI protein + fiber — this is your insurance against the 4 PM vending machine.",
    vitamin: "A useful plant source of iron and folate."
  },
  {
    id: "protein-smoothie", icon: "🥤", name: "Berry Protein Smoothie", meal: "Afternoon snack", filter: "Snacks", prep: "5 min", serves: "Serves 1",
    ingredients: ["1 cup milk or thick curd", "½ cup berries or ½ banana", "2 tbsp paneer or 1 scoop protein powder (no added sugar)", "1 tsp flaxseed", "4–5 ice cubes"],
    steps: ["Add everything to a blender.", "Blend until smooth and drink immediately.", "Use berries rather than banana on days your glucose is running high."],
    thyroid: "Use dairy/whey protein rather than large amounts of soy unless your doctor approves soy.",
    sugar: "No sugar, no syrups — protein and fiber keep the drink low-GI.",
    vitamin: "Milk or fortified plant milk adds B12 and vitamin D; flax adds omega-3."
  },
  {
    id: "steamed-fish-dinner", icon: "🐟", name: "Steamed Fish/Chicken with Vegetables", meal: "Dinner", filter: "Dinner", prep: "20 min", serves: "Serves 1",
    ingredients: ["100–120 g fish or chicken breast (or paneer/tofu)", "2 cups broccoli, carrot and beans", "1 whole-wheat roti", "1 tsp oil, ginger-garlic, turmeric, pepper", "Lemon and coriander"],
    steps: ["Steam or bake the protein with turmeric, ginger-garlic and pepper.", "Steam the vegetables until tender; do not serve them raw.", "Make 1 phulka.", "Squeeze lemon on top; eat vegetables and protein first, roti last."],
    thyroid: "Fish gives iodine and omega-3; cooked cruciferous vegetables are thyroid-safer.",
    sugar: "A low-GI, high-protein dinner prevents a night-time glucose rise.",
    vitamin: "Fatty fish is one of the best food sources of vitamin D and B12."
  },
  {
    id: "paneer-spinach", icon: "🍛", name: "Paneer & Spinach Curry (Vegetarian Dinner)", meal: "Dinner", filter: "Dinner", prep: "20 min", serves: "Serves 1",
    ingredients: ["100 g paneer", "1 cup spinach", "½ cup mushrooms", "½ onion, ½ tomato", "Turmeric, cumin, pepper, iodised salt", "1 tsp oil", "1 roti or ½ cup quinoa"],
    steps: ["Sauté onion with cumin and turmeric until soft.", "Add tomato, spinach and mushrooms; cook 5 minutes.", "Add paneer cubes and cook another 5–8 minutes.", "Serve with 1 roti or ½ cup cooked quinoa."],
    thyroid: "No goitrogen issue; iodised salt and dairy support iodine and selenium intake.",
    sugar: "High protein and low carbohydrate — pair with a single roti, not two.",
    vitamin: "Paneer gives B12 and calcium; spinach gives iron and folate."
  },
  {
    id: "golden-milk", icon: "🥛", name: "Golden Turmeric Milk", meal: "Bedtime", filter: "Bedtime", prep: "5 min", serves: "Serves 1",
    ingredients: ["1 cup warm milk (or fortified plant milk)", "¼ tsp turmeric", "Pinch black pepper", "Small slice of ginger", "Cardamom; optional ½ tsp honey"],
    steps: ["Warm the milk without boiling it.", "Stir in turmeric, black pepper, ginger and cardamom.", "Drink about 30 minutes before bed. Skip honey if your glucose is high."],
    thyroid: "Better sleep supports TSH rhythm — but keep dairy 4 hours away from thyroid medicine, so this bedtime dose is fine.",
    sugar: "Skip the honey; the drink is naturally low in sugar as it is.",
    vitamin: "Fortified milk adds vitamin D and B12; black pepper improves turmeric absorption."
  }
];

const FOODS = [
  { icon: "🥤", name: "Warm water with lemon", cat: "Drinks", meta: "First thing in the morning", benefits: ["Hydration", "Digestion", "Metabolism"], why: "Replaces fluids lost overnight and gently wakes up digestion before food.", thyroid: "Hydration supports thyroid hormone conversion — start with 1–2 cups." },
  { icon: "🍵", name: "Green tea", cat: "Drinks", meta: "10:45 AM / 3:30 PM", benefits: ["Antioxidants", "Mild metabolism lift"], why: "A low-calorie desk drink that supports fat loss without a sugar hit.", thyroid: "Have it after your medication window — tea with meals can reduce iron absorption." },
  { icon: "🌰", name: "Brazil nuts", cat: "Thyroid Boosters", meta: "1–2 nuts, mid-morning", benefits: ["Selenium", "Antioxidants"], why: "One or two nuts can meet your daily selenium need, which helps thyroid hormone processing.", thyroid: "Stick to 1–2 per day — excess selenium can be harmful." },
  { icon: "🌻", name: "Sunflower & flax seeds", cat: "Thyroid Boosters", meta: "1 tsp each at breakfast", benefits: ["Selenium", "Omega-3", "Fiber"], why: "Add selenium, healthy fats and fiber to breakfast without spiking blood sugar.", thyroid: "A dependable selenium source for days you skip Brazil nuts." },
  { icon: "🧂", name: "Iodised salt & seafood", cat: "Thyroid Boosters", meta: "In cooking, in moderation", benefits: ["Iodine", "Hormone making"], why: "Iodine is the raw material your thyroid uses to make its hormones.", thyroid: "Don't overdo iodine or take kelp supplements unless your doctor asks." },
  { icon: "🥚", name: "Eggs", cat: "Proteins", meta: "Breakfast / lunch", benefits: ["Protein", "Selenium", "Vitamin D"], why: "Compact high-quality protein and selenium that keeps you satisfied for hours.", thyroid: "Also provides iodine and B vitamins, often low when thyroid is underactive." },
  { icon: "🥛", name: "Milk, curd & paneer", cat: "Proteins", meta: "Breakfast / snack / dinner", benefits: ["Protein", "Iodine", "B12", "Calcium"], why: "Dairy gives protein plus iodine, B12 and calcium for bones and metabolism.", thyroid: "Keep calcium-rich foods 4 hours away from thyroid medicine — bedtime milk is fine." },
  { icon: "🫘", name: "Lentils & pulses (dal)", cat: "Proteins", meta: "1 cup at lunch", benefits: ["Protein", "Iron", "Fiber"], why: "Filling, budget-friendly and rich in iron and fiber — ideal for steady weight loss.", thyroid: "Pair dal with lemon (vitamin C) to absorb more iron; avoid tea with the meal." },
  { icon: "🐟", name: "Fish, chicken or tofu", cat: "Proteins", meta: "Lunch & dinner", benefits: ["Lean protein", "Iodine", "Satiety"], why: "Preserves muscle while you lose fat and controls hunger between meals.", thyroid: "Fish brings iodine, vitamin D and omega-3; keep soy portions moderate." },
  { icon: "🧆", name: "Chickpeas", cat: "Proteins", meta: "Roasted, as a snack", benefits: ["Protein", "Fiber", "Iron"], why: "Low-GI, high-fiber snack that replaces biscuits at your desk.", thyroid: "A good source of zinc and iron, both needed for thyroid function." },
  { icon: "🌾", name: "Oats & quinoa", cat: "Grains & Carbs", meta: "Breakfast / dinner", benefits: ["Complex carbs", "Fiber", "Steady energy"], why: "Slow-digesting carbs keep blood sugar stable and prevent mid-morning cravings.", thyroid: "Whole grains also provide zinc and B vitamins that support thyroid health." },
  { icon: "🍚", name: "Brown rice & whole-wheat roti", cat: "Grains & Carbs", meta: "1 cup / 1–2 rotis", benefits: ["Fiber", "Sustained energy"], why: "Measured portions give energy without the crash of refined grains.", thyroid: "Don't cut all carbs — very low-carb diets can worsen thyroid symptoms." },
  { icon: "🌾", name: "Ragi & millets", cat: "Grains & Carbs", meta: "Breakfast / dinner", benefits: ["Calcium", "Iron", "Low GI"], why: "Traditional millets are rich in calcium and iron and keep glucose steady.", thyroid: "Useful for the calcium and iron gaps that often accompany thyroid issues." },
  { icon: "🥦", name: "Cooked cruciferous vegetables", cat: "Vegetables", meta: "2 cups, cooked", benefits: ["Fiber", "Vitamins", "Volume"], why: "Broccoli, cauliflower and cabbage add bulk and nutrients for very few calories.", thyroid: "Cooking greatly reduces their goitrogen effect — avoid large raw portions." },
  { icon: "🥬", name: "Leafy greens", cat: "Vegetables", meta: "Daily", benefits: ["Iron", "Folate", "Magnesium"], why: "Nutrient-dense and low in calories — the base of a weight-loss plate.", thyroid: "Rich in iron and magnesium, important when thyroid function is low." },
  { icon: "🫐", name: "Berries, apple & pear", cat: "Fruits", meta: "With curd or nuts, not alone", benefits: ["Antioxidants", "Fiber", "Low GI"], why: "Sweet enough to satisfy cravings but slow to release sugar — best paired with protein.", thyroid: "No thyroid downside; vitamin C in berries also helps iron absorption." },
  { icon: "🥜", name: "Almonds, walnuts & chia", cat: "Healthy Fats", meta: "A small handful", benefits: ["Healthy fats", "Zinc", "Satiety"], why: "A few nuts keep hunger away and provide zinc and omega-3 fats.", thyroid: "Zinc supports thyroid function — keep portions small as nuts are calorie-dense." },
  { icon: "🍬", name: "Sugar, juice & sweet drinks", cat: "Limit / Avoid", meta: "Avoid daily", avoid: true, benefits: [], why: "Liquid calories and added sugar don't fill you up and drive glucose swings.", thyroid: "Insulin resistance is common with thyroid issues and pre-diabetes — cut these first." },
  { icon: "🍔", name: "Processed & junk food", cat: "Limit / Avoid", meta: "Keep occasional", avoid: true, benefits: [], why: "High in calories, salt and additives but low in nutrients — they stall weight loss.", thyroid: "Can increase inflammation and energy crashes, making symptoms harder to manage." },
  { icon: "☕", name: "Excess caffeine & sweet coffee", cat: "Limit / Avoid", meta: "Limit to 1–2 cups", avoid: true, benefits: [], why: "Too much caffeine raises stress hormones and disturbs sleep; syrups add pure sugar.", thyroid: "Coffee within 4 hours of thyroid medicine reduces how well it works." },
  { icon: "🌱", name: "Raw soy & raw cruciferous piles", cat: "Limit / Avoid", meta: "Keep moderate", avoid: true, benefits: [], why: "Very large raw servings can interfere with thyroid hormone production in some people.", thyroid: "Moderate, cooked portions are usually fine — ask your doctor before restricting." }
];

const WORKOUTS = [
  { day: "Mon", type: "Strength", css: "strength", title: "Upper body + core", items: ["Wall or floor push-ups — 3×10", "Dumbbell/water-bottle rows — 3×12", "Shoulder presses — 3×10", "Plank — 3×30 sec"] },
  { day: "Tue", type: "Cardio", css: "cardio", title: "Brisk walk / jog", items: ["30 min brisk walk or light jog", "5 min easy skipping", "Cool-down stretch"] },
  { day: "Wed", type: "Strength", css: "strength", title: "Lower body", items: ["Squats — 3×12", "Reverse lunges — 3×10 each", "Glute bridges — 3×15", "Calf raises — 3×15"] },
  { day: "Thu", type: "Cardio", css: "cardio", title: "Cycle / dance + mobility", items: ["30 min cycling or dancing", "10 min gentle mobility flow", "Deep breathing"] },
  { day: "Fri", type: "Strength", css: "strength", title: "Full-body circuit", items: ["3 rounds: 12 squats", "10 push-ups", "12 rows", "30 sec plank", "Rest 90 sec between rounds"] },
  { day: "Sat", type: "Light", css: "rest", title: "Active recovery", items: ["45 min easy walk, yoga or swim", "Foam roll / stretching", "Hydrate well"] },
  { day: "Sun", type: "Rest", css: "rest", title: "Rest & recover", items: ["Full rest day", "10 min gentle stretch", "Aim for 8 hours sleep"] }
];

const MED_STEPS = [
  { title: "6:30 AM — on waking", text: "Take it with plain water only, before breakfast, coffee or milk." },
  { title: "Wait 30–60 min", text: "Let it absorb. No tea, coffee or food during this window." },
  { title: "7:15 AM — breakfast", text: "Eat your protein-rich breakfast after the wait is over." },
  { title: "4-hour spacing", text: "Keep calcium, iron, multivitamins and dairy-heavy meals away from the dose." }
];

const THYROID_DO = [
  "Take prescribed medicine exactly as directed, on an empty stomach.",
  "Include iodine sources: iodised salt in moderation, fish, dairy and eggs.",
  "Eat selenium-rich foods: 1–2 Brazil nuts, sunflower seeds and eggs.",
  "Get zinc and iron from pumpkin seeds, lentils, leafy greens and lean meat.",
  "Cook cruciferous vegetables instead of eating them raw in large amounts.",
  "Eat regular meals — don't skip breakfast or fast for long hours.",
  "Get 7–8 hours of sleep and keep stress in check.",
  "Move most days, including strength training 2–3 times a week.",
  "Get enough vitamin D through safe sunlight, food or supplements if advised.",
  "Weigh yourself once a week and look at the trend, not single days."
];

const THYROID_DONT = [
  "Don't crash diet — very low calories can slow your metabolism further.",
  "Avoid extra iodine or kelp supplements unless your doctor prescribes them.",
  "Limit large amounts of soy and big raw servings of cruciferous vegetables.",
  "Don't take calcium, iron or coffee within 4 hours of thyroid medicine.",
  "Avoid skipping meals or going through the day dehydrated.",
  "Avoid very intense sessions when you're fatigued or symptomatic.",
  "Don't stop medication because you 'feel fine' — talk to your doctor first.",
  "Avoid smoking and excessive alcohol."
];

const DIABETES_DO = [
  "On your plate: vegetables first, then protein, then carbohydrates.",
  "Walk 10 minutes after lunch and again after dinner.",
  "Choose low-GI grains: oats, quinoa, brown rice, ragi and whole wheat.",
  "Pair every carbohydrate with protein or a healthy fat.",
  "Keep meal times fixed, especially breakfast at 7:15 AM.",
  "Carry a desk snack so you never depend on the vending machine.",
  "Check HbA1c and fasting glucose as advised by your doctor.",
  "Sleep 7–8 hours — short sleep raises blood sugar and cravings."
];

const DIABETES_DONT = [
  "No sugary drinks, packaged fruit juice or sweetened tea/coffee.",
  "Don't skip meals — it leads to glucose spikes and bingeing later.",
  "Limit white bread, noodles, pastries and large portions of white rice.",
  "Don't eat fruit alone on an empty stomach; pair it with nuts or curd.",
  "Avoid late-night heavy meals.",
  "Don't trust 'sugar-free' labels — check the total carbohydrate count."
];

const VITAMINS = [
  { name: "Vitamin D", source: "15–20 min morning sunlight on arms and face, fortified milk, egg yolk, fatty fish.", alert: "Supplement only if your 25-OH vitamin D report is low — dose must be prescribed." },
  { name: "Vitamin B12", source: "Milk, curd, paneer, eggs, fish and chicken.", alert: "If you eat little or no animal food, ask for a B12 test and discuss fortified food or a supplement." },
  { name: "Iron", source: "Leafy greens, dal, chickpeas, pumpkin seeds and lean meat; add lemon for absorption.", alert: "Avoid tea and coffee with meals — they block iron absorption." },
  { name: "Selenium", source: "1–2 Brazil nuts, sunflower seeds, eggs and fish.", alert: "More is not better; excess selenium can be harmful." },
  { name: "Iodine", source: "Iodised salt in moderation, fish, dairy and eggs.", alert: "Avoid kelp or iodine supplements unless prescribed." },
  { name: "Calcium + Zinc", source: "Dairy, ragi, sesame, pumpkin seeds and nuts.", alert: "Keep calcium-rich food 4 hours away from thyroid medicine." }
];

const TESTS = [
  "TSH, Free T3 and Free T4 — confirm your thyroid level and medicine dose.",
  "TPO / Tg antibodies — check for autoimmune thyroid (Hashimoto's).",
  "HbA1c and fasting glucose — track pre-diabetes; fasting insulin if advised.",
  "25-OH Vitamin D — common deficiency; guides whether you need a supplement.",
  "Vitamin B12 — especially important if your diet is low in animal foods.",
  "Ferritin / serum iron — iron deficiency can worsen thyroid symptoms.",
  "Lipid profile — thyroid problems and insulin resistance can affect cholesterol.",
  "A dietitian referral — a plan matched to your reports and medicines."
];

const TIPS = [
  "A 10-minute walk after lunch and dinner is the simplest blood-sugar fix.",
  "Your desk snack is your secret weapon — Brazil nuts, chickpeas and an apple.",
  "Protein at breakfast keeps cravings away through a long meeting.",
  "After-work exercise doesn't have to be long — 30 consistent minutes beats one perfect hour.",
  "Your thyroid loves routine — keep meal times and sleep times steady.",
  "Eat vegetables first, protein second, carbs last. Small change, big difference.",
  "Sleep is part of the plan. Seven hours does as much as an extra workout.",
  "Progress isn't a straight line. Trust the weekly trend, not the daily number."
];

/* ============================================================
   STATE
   ============================================================ */
let settings = Object.assign(
  { start: 86, goal: 60, height: 165, age: 30, sex: "female", activity: 1.375 },
  store.get(KEYS.settings, {})
);
let weights = store.get(KEYS.weights, null);
if (!Array.isArray(weights) || weights.length === 0) {
  weights = [{ date: dateKey(), weight: settings.start }];
  store.set(KEYS.weights, weights);
}
let checkedMap = store.get(KEYS.checked, {});
const today = dateKey();
if (!Array.isArray(checkedMap[today])) checkedMap[today] = [];

const allRoutineItems = ROUTINE.flatMap(g => g.items);
const checkedToday = () => checkedMap[today] || [];
const currentWeight = () => {
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.length ? sorted[sorted.length - 1].weight : settings.start;
};

/* ============================================================
   RENDER: Dashboard
   ============================================================ */
function calcCalories() {
  const w = currentWeight(), h = Number(settings.height), a = Number(settings.age);
  const bmr = 10 * w + 6.25 * h - 5 * a + (settings.sex === "male" ? 5 : -161);
  const tdee = bmr * Number(settings.activity);
  const floor = settings.sex === "male" ? 1500 : 1200;
  const target = Math.max(Math.round((tdee - 500) / 10) * 10, floor);
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), target, deficit: Math.round(tdee - target) };
}

function renderDashboard() {
  const start = Number(settings.start), goal = Number(settings.goal), cur = currentWeight();
  $("#statStart").innerHTML = `${fmt(start)} <small>kg</small>`;
  $("#statCurrent").innerHTML = `${fmt(cur)} <small>kg</small>`;
  $("#statGoal").innerHTML = `${fmt(goal)} <small>kg</small>`;
  $("#statLeft").innerHTML = `${fmt(Math.max(0, Math.round((cur - goal) * 10) / 10))} <small>kg</small>`;

  const totalChange = start - goal;
  const done = totalChange > 0 ? start - cur : 0;
  let pct = totalChange > 0 ? (done / totalChange) * 100 : 0;
  pct = Math.max(0, Math.min(100, pct));
  $("#progressPercent").textContent = `${Math.round(pct)}%`;
  $("#bigProgressFill").style.width = `${pct}%`;
  $("#bigProgressWrap").setAttribute("aria-valuenow", Math.round(pct));
  $("#progressMessage").textContent = pct >= 100
    ? "Goal reached — incredible work! Maintain it with your doctor's guidance."
    : `You've moved ${fmt(Math.round(done * 10) / 10)} kg toward your goal. At 0.5–1 kg a week, 26 kg is roughly 6–12 months — be patient with yourself.`;

  const c = calcCalories();
  $("#calorieTarget").textContent = fmt(c.target);
  $("#bmrValue").textContent = `${fmt(c.bmr)} kcal`;
  $("#tdeeValue").textContent = `${fmt(c.tdee)} kcal`;
  $("#deficitValue").textContent = `−${fmt(c.deficit)} kcal`;
  $("#proteinG").textContent = Math.round(cur * 1.6);
  $("#carbG").textContent = Math.round(c.target * 0.45 / 4);
  $("#fatG").textContent = Math.round(c.target * 0.25 / 9);

  const doneCount = checkedToday().length;
  const total = allRoutineItems.length;
  $("#ringCount").textContent = `${doneCount}/${total}`;
  const circumference = 2 * Math.PI * 52;
  $("#ringFill").style.strokeDashoffset = String(circumference * (1 - doneCount / total));
  $("#todayList").innerHTML = allRoutineItems.slice(0, 5).map(item => {
    const ok = checkedToday().includes(item.id);
    return `<div class="today-item"><span class="tick ${ok ? "" : "pending"}">${ok ? "✓" : "○"}</span><span>${item.title}</span></div>`;
  }).join("") + (total > 5 ? `<div class="today-item muted small">+ ${total - 5} more in the routine...</div>` : "");

  const dayIndex = Math.floor(new Date().setHours(0, 0, 0, 0) / 86400000);
  $("#dailyTip").textContent = TIPS[dayIndex % TIPS.length];
}

/* ============================================================
   RENDER: Workday routine
   ============================================================ */
function renderRoutine() {
  $("#routineGroups").innerHTML = ROUTINE.map(group => {
    const groupDone = group.items.filter(i => checkedToday().includes(i.id)).length;
    return `
      <div class="period">
        <div class="period-head">
          <span class="period-icon">${group.icon}</span>
          <h3>${group.period}</h3>
          <span class="period-count">${groupDone}/${group.items.length} done</span>
        </div>
        <div class="timeline">
          ${group.items.map(item => {
            const tagClass = { food: "food", move: "move", habit: "habit", med: "med" }[item.type] || "habit";
            return `
            <article class="routine-item ${checkedToday().includes(item.id) ? "done" : ""}" data-id="${item.id}">
              <div class="routine-top">
                <button class="check-btn ${checkedToday().includes(item.id) ? "checked" : ""}" data-action="check" aria-label="Mark ${item.title} done">${checkedToday().includes(item.id) ? "✓" : ""}</button>
                <div class="routine-main">
                  <div class="routine-time">${item.time} <span class="tag ${tagClass}">${item.tag}</span></div>
                  <div class="routine-title">${item.title}</div>
                  <p class="routine-desc">${item.desc}</p>
                </div>
                <button class="toggle-detail" data-action="detail">Why? ▾</button>
              </div>
              <div class="routine-detail" hidden>
                <div class="benefits">${item.benefits.map(b => `<span class="benefit">✓ ${b}</span>`).join("")}</div>
                <div class="thyroid-note">🦋 <strong>Health note:</strong> ${item.thyroid}</div>
              </div>
            </article>`;
          }).join("")}
        </div>
      </div>`;
  }).join("");
  updateRoutineUI();
}

function updateRoutineUI() {
  const done = checkedToday().length, total = allRoutineItems.length;
  $("#dayBarFill").style.width = `${(done / total) * 100}%`;
  $("#daySummaryText").textContent = `${done} of ${total} activities completed`;
  $$(".routine-item").forEach(el => {
    const isDone = checkedToday().includes(el.dataset.id);
    el.classList.toggle("done", isDone);
    const btn = $(".check-btn", el);
    btn.classList.toggle("checked", isDone);
    btn.textContent = isDone ? "✓" : "";
  });
  $$(".period").forEach((p, idx) => {
    const groupDone = ROUTINE[idx].items.filter(i => checkedToday().includes(i.id)).length;
    $(".period-count", p).textContent = `${groupDone}/${ROUTINE[idx].items.length} done`;
  });
  renderDashboard();
}

/* ============================================================
   RENDER: Recipes
   ============================================================ */
let activeRecipeFilter = "All";
function renderRecipeFilters() {
  const cats = ["All", "Breakfast", "Snacks", "Lunch", "Dinner", "Bedtime"];
  $("#recipeFilters").innerHTML = cats.map(c =>
    `<button class="chip ${c === activeRecipeFilter ? "active" : ""}" data-cat="${c}">${c}</button>`
  ).join("");
}
function renderRecipes() {
  const list = activeRecipeFilter === "All" ? RECIPES : RECIPES.filter(r => r.filter === activeRecipeFilter);
  $("#recipeGrid").innerHTML = list.map(r => `
    <article class="recipe-card">
      <div class="recipe-head">
        <span class="recipe-icon">${r.icon}</span>
        <div>
          <h3>${r.name}</h3>
          <div class="recipe-tags">
            <span class="recipe-tag meal">${r.meal}</span>
            <span class="recipe-tag time">⏱ ${r.prep}</span>
            <span class="recipe-tag">${r.serves}</span>
          </div>
        </div>
      </div>
      <div class="recipe-section">
        <h4>Ingredients</h4>
        <ul class="ingredients">${r.ingredients.map(i => `<li>${i}</li>`).join("")}</ul>
      </div>
      <div class="recipe-section">
        <h4>Method</h4>
        <ol class="steps-list">${r.steps.map(s => `<li>${s}</li>`).join("")}</ol>
      </div>
      <div class="recipe-notes">
        <div class="recipe-note thyroid">🦋 <strong>Thyroid:</strong> ${r.thyroid}</div>
        <div class="recipe-note sugar">🩸 <strong>Blood sugar:</strong> ${r.sugar}</div>
        <div class="recipe-note vitamin">🧴 <strong>Vitamins:</strong> ${r.vitamin}</div>
      </div>
    </article>`).join("");
}

/* ============================================================
   RENDER: Food guide
   ============================================================ */
let activeFoodFilter = "All";
function renderFoodFilters() {
  const cats = ["All", ...new Set(FOODS.map(f => f.cat))];
  $("#foodFilters").innerHTML = cats.map(c =>
    `<button class="chip ${c === activeFoodFilter ? "active" : ""}" data-cat="${c}">${c}</button>`
  ).join("");
}
function renderFoods() {
  const list = activeFoodFilter === "All" ? FOODS : FOODS.filter(f => f.cat === activeFoodFilter);
  $("#foodGrid").innerHTML = list.map(f => `
    <article class="food-card ${f.avoid ? "avoid" : ""}">
      <span class="food-icon">${f.icon}</span>
      <h3>${f.name}</h3>
      <div class="food-meta">🕐 ${f.meta}</div>
      ${f.benefits.length ? `<div class="benefits">${f.benefits.map(b => `<span class="benefit">✓ ${b}</span>`).join("")}</div>` : ""}
      <p class="food-why">${f.why}</p>
      <div class="food-thyroid">🦋 ${f.thyroid}</div>
    </article>`).join("");
}

/* ============================================================
   RENDER: Workouts & health guide
   ============================================================ */
function renderWorkouts() {
  $("#weekGrid").innerHTML = WORKOUTS.map(d => `
    <div class="day-card ${d.css === "rest" ? "rest" : ""}">
      <span class="day-name">${d.day}</span>
      <span class="day-type ${d.css}">${d.type}</span>
      <strong style="font-size:0.8rem">${d.title}</strong>
      <ul>${d.items.map(i => `<li>${i}</li>`).join("")}</ul>
    </div>`).join("");
}
function renderHealth() {
  $("#medSteps").innerHTML = MED_STEPS.map((s, i) => `
    <div class="step"><div class="step-num">${i + 1}</div><strong>${s.title}</strong><span>${s.text}</span></div>`).join("");
  $("#thyroidDoList").innerHTML = THYROID_DO.map(t => `<li>${t}</li>`).join("");
  $("#thyroidDontList").innerHTML = THYROID_DONT.map(t => `<li>${t}</li>`).join("");
  $("#diabetesDoList").innerHTML = DIABETES_DO.map(t => `<li>${t}</li>`).join("");
  $("#diabetesDontList").innerHTML = DIABETES_DONT.map(t => `<li>${t}</li>`).join("");
  $("#vitaminGrid").innerHTML = VITAMINS.map(v => `
    <div class="vitamin-card"><strong>${v.name}</strong><span>${v.source}</span><span class="vitalert">⚠ ${v.alert}</span></div>`).join("");
  $("#testList").innerHTML = TESTS.map(t => `<li>${t}</li>`).join("");
}

/* ============================================================
   RENDER: Progress (chart + milestones + entries)
   ============================================================ */
function renderProgress() {
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  $("#chartEmpty").hidden = sorted.length === 0;

  const start = Number(settings.start), goal = Number(settings.goal), cur = currentWeight();
  const points = [
    { kg: start, label: "Starting point", note: "Where you began" },
    { kg: Math.round((start - 6) * 10) / 10, label: "First 6 kg down", note: "The first big step" },
    { kg: Math.round((start + goal) / 2 * 10) / 10, label: "Halfway to goal", note: "You're doing great" },
    { kg: Math.round((goal + 5) * 10) / 10, label: "Almost there", note: "Keep going strong" },
    { kg: goal, label: "Goal reached!", note: "Target weight" }
  ];
  $("#milestones").innerHTML = points.map(p => {
    const reached = cur <= p.kg;
    return `<div class="milestone ${reached ? "reached" : ""}">
      <span class="m-icon">${reached ? "🏆" : "🎯"}</span>
      <div class="m-body"><strong>${p.label} — ${fmt(p.kg)} kg</strong><span>${p.note}</span></div>
      <span class="m-badge">${reached ? "✓ Reached" : "Pending"}</span>
    </div>`;
  }).join("");

  const latestFirst = [...sorted].reverse();
  $("#entryList").innerHTML = latestFirst.map((e, i) => `
    <div class="entry" data-date="${e.date}">
      <span class="date">${niceDate(e.date)}${i === 0 ? " · latest" : ""}</span>
      <span><strong>${fmt(e.weight)} kg</strong> <button class="del" data-action="del" title="Delete entry">✕</button></span>
    </div>`).join("");

  drawChart(sorted);
}

function drawChart(data) {
  const canvas = $("#weightChart");
  const wrap = canvas.parentElement;
  const cssW = wrap.clientWidth || 600;
  const cssH = 320;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  canvas.style.height = `${cssH}px`;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  if (data.length === 0) return;

  const pad = { l: 48, r: 18, t: 20, b: 38 };
  const plotW = cssW - pad.l - pad.r;
  const plotH = cssH - pad.t - pad.b;
  const vals = data.map(d => d.weight).concat([Number(settings.goal)]);
  let min = Math.min(...vals), max = Math.max(...vals);
  const range = Math.max(2, max - min);
  min -= range * 0.12; max += range * 0.12;

  const x = (i) => pad.l + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const y = (v) => pad.t + (1 - (v - min) / (max - min)) * plotH;

  ctx.font = "11px Segoe UI, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= 4; i++) {
    const v = min + (i / 4) * (max - min);
    const yy = y(v);
    ctx.strokeStyle = "#e8eee8";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(cssW - pad.r, yy); ctx.stroke();
    ctx.fillStyle = "#8a9a90";
    ctx.fillText(`${Math.round(v)}`, pad.l - 8, yy);
  }

  const goalY = y(Number(settings.goal));
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = "#e0993b";
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(pad.l, goalY); ctx.lineTo(cssW - pad.r, goalY); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#c07c25";
  ctx.textAlign = "left";
  ctx.fillText(`Goal ${fmt(settings.goal)} kg`, pad.l + 6, goalY - 10);

  const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + plotH);
  grad.addColorStop(0, "rgba(47,125,91,0.22)");
  grad.addColorStop(1, "rgba(47,125,91,0.01)");
  ctx.beginPath();
  data.forEach((d, i) => i === 0 ? ctx.moveTo(x(i), y(d.weight)) : ctx.lineTo(x(i), y(d.weight)));
  if (data.length > 1) {
    ctx.lineTo(x(data.length - 1), pad.t + plotH);
    ctx.lineTo(x(0), pad.t + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }
  ctx.beginPath();
  data.forEach((d, i) => i === 0 ? ctx.moveTo(x(i), y(d.weight)) : ctx.lineTo(x(i), y(d.weight)));
  ctx.strokeStyle = "#2f7d5b";
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.stroke();

  data.forEach((d, i) => {
    ctx.beginPath();
    ctx.arc(x(i), y(d.weight), 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = "#2f7d5b"; ctx.stroke();
    ctx.fillStyle = "#1e5a41";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(`${d.weight}`, x(i), y(d.weight) - 10);
  });

  const labelIdx = [...new Set([0, Math.floor((data.length - 1) / 2), data.length - 1])];
  ctx.fillStyle = "#8a9a90";
  ctx.font = "11px Segoe UI, sans-serif";
  ctx.textBaseline = "top";
  labelIdx.forEach(i => {
    ctx.textAlign = i === 0 ? "left" : i === data.length - 1 ? "right" : "center";
    const [y0, m0, d0] = data[i].date.split("-");
    ctx.fillText(new Date(y0, m0 - 1, d0).toLocaleDateString("en-IN", { day: "numeric", month: "short" }), x(i), pad.t + plotH + 10);
  });
}

/* ============================================================
   EVENTS
   ============================================================ */
function switchTab(name) {
  $$(".tab").forEach(t => {
    const active = t.dataset.tab === name;
    t.classList.toggle("active", active);
    t.setAttribute("aria-selected", String(active));
  });
  $$(".tab-panel").forEach(p => p.classList.toggle("active", p.id === name));
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (name === "progress") requestAnimationFrame(() => drawChart([...weights].sort((a, b) => a.date.localeCompare(b.date))));
}

function bindEvents() {
  $$(".tab").forEach(t => t.addEventListener("click", () => switchTab(t.dataset.tab)));
  $("#goRoutineBtn").addEventListener("click", () => switchTab("routine"));

  $("#routineGroups").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const item = btn.closest(".routine-item");
    if (btn.dataset.action === "check") {
      const id = item.dataset.id;
      const arr = checkedToday();
      const idx = arr.indexOf(id);
      if (idx >= 0) arr.splice(idx, 1); else arr.push(id);
      checkedMap[today] = arr;
      store.set(KEYS.checked, checkedMap);
      updateRoutineUI();
    } else if (btn.dataset.action === "detail") {
      const detail = $(".routine-detail", item);
      detail.hidden = !detail.hidden;
      btn.textContent = detail.hidden ? "Why? ▾" : "Hide ▴";
    }
  });

  $("#resetDayBtn").addEventListener("click", () => {
    checkedMap[today] = [];
    store.set(KEYS.checked, checkedMap);
    updateRoutineUI();
    toast("Today's routine has been reset.");
  });

  $("#recipeFilters").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    activeRecipeFilter = chip.dataset.cat;
    renderRecipeFilters();
    renderRecipes();
  });

  $("#foodFilters").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    activeFoodFilter = chip.dataset.cat;
    renderFoodFilters();
    renderFoods();
  });

  $("#dateInput").value = today;
  $("#weightForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const w = parseFloat($("#weightInput").value);
    const d = $("#dateInput").value;
    if (!w || !d) return;
    const existing = weights.findIndex(x => x.date === d);
    if (existing >= 0) weights[existing].weight = w; else weights.push({ date: d, weight: w });
    weights.sort((a, b) => a.date.localeCompare(b.date));
    store.set(KEYS.weights, weights);
    $("#weightInput").value = "";
    renderDashboard();
    renderProgress();
    toast(`Saved ${fmt(w)} kg for ${niceDate(d)}.`);
  });

  $("#entryList").addEventListener("click", (e) => {
    if (e.target.dataset.action !== "del") return;
    const date = e.target.closest(".entry").dataset.date;
    weights = weights.filter(x => x.date !== date);
    store.set(KEYS.weights, weights);
    renderDashboard();
    renderProgress();
    toast("Entry removed.");
  });

  $("#clearWeightsBtn").addEventListener("click", () => {
    if (!confirm("Clear all saved weight entries?")) return;
    weights = [];
    store.set(KEYS.weights, weights);
    renderDashboard();
    renderProgress();
    toast("All weight entries cleared.");
  });

  const modal = $("#settingsModal");
  const openModal = () => {
    $("#setWeight").value = settings.start;
    $("#setGoal").value = settings.goal;
    $("#setHeight").value = settings.height;
    $("#setAge").value = settings.age;
    $("#setSex").value = settings.sex;
    $("#setActivity").value = String(settings.activity);
    modal.classList.remove("hidden");
  };
  const closeModal = () => modal.classList.add("hidden");
  $("#settingsBtn").addEventListener("click", openModal);
  $("#editCaloriesBtn").addEventListener("click", openModal);
  $("#closeSettingsBtn").addEventListener("click", closeModal);
  $("#cancelSettingsBtn").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  $("#settingsForm").addEventListener("submit", (e) => {
    e.preventDefault();
    settings = {
      start: parseFloat($("#setWeight").value),
      goal: parseFloat($("#setGoal").value),
      height: parseFloat($("#setHeight").value),
      age: parseFloat($("#setAge").value),
      sex: $("#setSex").value,
      activity: parseFloat($("#setActivity").value)
    };
    store.set(KEYS.settings, settings);
    renderDashboard();
    renderProgress();
    closeModal();
    toast("Your details have been saved.");
  });

  window.addEventListener("resize", () => {
    if ($("#progress").classList.contains("active")) drawChart([...weights].sort((a, b) => a.date.localeCompare(b.date)));
  });
}

/* ============================================================
   INIT
   ============================================================ */
function init() {
  $("#todayDate").textContent = new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  renderRecipeFilters();
  renderRecipes();
  renderFoodFilters();
  renderFoods();
  renderRoutine();
  renderWorkouts();
  renderHealth();
  renderDashboard();
  renderProgress();
  bindEvents();
}

init();
