# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.ts >> Cupboard & Crumb end-to-end flows >> recipe ratings and reviews support create, keyboard rating, edit, reload persistence, and delete
- Location: e2e/app.spec.ts:150:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('#recipe-shelf article').first()

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - link "Skip to main content" [ref=e4] [cursor=pointer]:
    - /url: "#main-content"
  - banner [ref=e5]:
    - generic [ref=e6]:
      - button "Cupboard & Crumb" [ref=e7] [cursor=pointer]
      - navigation "Primary navigation" [ref=e8]:
        - button "Recipes" [ref=e9] [cursor=pointer]
        - button "Favourites3" [ref=e12] [cursor=pointer]
        - button "Shelves" [ref=e14] [cursor=pointer]
        - button "Meal Plan" [ref=e16] [cursor=pointer]
        - button "Market List12" [ref=e18] [cursor=pointer]
      - button "Add Recipe" [ref=e20] [cursor=pointer]
  - main [ref=e23]:
    - generic [ref=e24]:
      - generic [ref=e26]:
        - generic [ref=e27]: Good afternoon.
        - text: All changes stay saved in this browser—sign in to sync everywhere.
      - button "Sign in to sync" [ref=e29] [cursor=pointer]
    - generic [ref=e33]:
      - generic [ref=e34]:
        - generic [ref=e35]: From your pantry to the table
        - heading "Turn Your Kitchen Ingredients Into Delicious Meals." [level=1] [ref=e36]
        - paragraph [ref=e37]: Discover cozy, homemade recipes using the ingredients you already have—then save favourites, adjust servings, plan your week, and keep your market list organized.
        - search "Search recipes by ingredients" [ref=e38]:
          - generic [ref=e39]:
            - searchbox "What ingredients do you have?" [ref=e41]
            - button "Find Recipes" [ref=e42] [cursor=pointer]
        - generic [ref=e43]:
          - generic [ref=e44]: "Try:"
          - button "potatoes, tomatoes" [ref=e45] [cursor=pointer]
          - button "chicken, garlic" [ref=e46] [cursor=pointer]
          - button "rice, carrots" [ref=e47] [cursor=pointer]
          - button "pasta" [ref=e48] [cursor=pointer]
        - generic [ref=e49]:
          - button "Write a recipe" [ref=e50] [cursor=pointer]
          - generic [aria-hidden] [ref=e52]: "|"
          - generic [ref=e53]: In the mood for
          - button "Something quick" [ref=e54] [cursor=pointer]
          - button "Warm breakfast" [ref=e55] [cursor=pointer]
          - button "Sweet dessert" [ref=e56] [cursor=pointer]
      - img "Warm sunlit wooden cafe table with sourdough toast, oat latte, figs, and a handwritten recipe card" [ref=e59]
    - region "Kitchen overview" [ref=e60]:
      - generic [ref=e61]:
        - button "Total recipes 18 Saved in your box" [ref=e62] [cursor=pointer]:
          - generic [ref=e63]: Total recipes
          - generic [ref=e64]: "18"
          - generic [ref=e65]: Saved in your box
        - button "Favourites 3 Go-to home favourites" [ref=e66] [cursor=pointer]:
          - generic [ref=e67]: Favourites
          - generic [ref=e68]: "3"
          - generic [ref=e69]: Go-to home favourites
        - button "Meal plan 0 Plan your week ahead" [ref=e70] [cursor=pointer]:
          - generic [ref=e71]: Meal plan
          - generic [ref=e72]: "0"
          - generic [ref=e73]: Plan your week ahead
        - button "Market list 12 Items left to pick up" [ref=e74] [cursor=pointer]:
          - generic [ref=e75]: Market list
          - generic [ref=e76]: "12"
          - generic [ref=e77]: Items left to pick up
      - generic [ref=e78]:
        - generic [ref=e79]: Recently added
        - generic [ref=e80]:
          - button "Aloo Sabzi Aloo Sabzi" [ref=e81] [cursor=pointer]:
            - img "Aloo Sabzi" [ref=e84]
            - generic [ref=e85]: Aloo Sabzi
          - button "Chicken Karahi Chicken Karahi" [ref=e86] [cursor=pointer]:
            - img "Chicken Karahi" [ref=e89]
            - generic [ref=e90]: Chicken Karahi
          - button "Chicken Chowmein Chicken Chowmein" [ref=e91] [cursor=pointer]:
            - img "Chicken Chowmein" [ref=e94]
            - generic [ref=e95]: Chicken Chowmein
    - region "Everyday dishes to start with" [ref=e96]:
      - generic [ref=e97]:
        - generic [ref=e98]:
          - heading "Everyday dishes to start with" [level=2] [ref=e99]
          - paragraph [ref=e100]: Practical homemade recipes made from familiar pantry staples—save favourites or open any dish to start cooking.
        - button "More recipes below (10)" [ref=e101] [cursor=pointer]
      - generic [ref=e102]:
        - article [ref=e103]:
          - generic [ref=e104]:
            - 'button "View recipe: Aloo Sabzi" [ref=e105] [cursor=pointer]':
              - img "Aloo Sabzi" [ref=e107]
            - button "Remove Aloo Sabzi from favourites" [pressed] [ref=e108] [cursor=pointer]
          - generic [ref=e111]:
            - generic [ref=e112]: Aloo ki Sabzi · Breakfast
            - button [ref=e113] [cursor=pointer]:
              - heading "Aloo Sabzi" [level=3] [ref=e114]
            - generic [ref=e115]:
              - generic [ref=e116]:
                - term [ref=e117]: Cooking time
                - definition [ref=e118]: 35 min
              - generic [aria-hidden] [ref=e119]: ·
              - generic [ref=e120]:
                - term [ref=e121]: Difficulty
                - definition [ref=e122]: Easy
              - generic [aria-hidden] [ref=e123]: ·
              - generic [ref=e124]:
                - term [ref=e125]: Ingredients
                - definition [ref=e126]: 12 ingredients
            - button "View Recipe" [ref=e127] [cursor=pointer]
        - article [ref=e128]:
          - generic [ref=e129]:
            - 'button "View recipe: Aloo Curry" [ref=e130] [cursor=pointer]':
              - img "Aloo Curry" [ref=e132]
            - button "Save Aloo Curry to favourites" [ref=e133] [cursor=pointer]
          - generic [ref=e136]:
            - generic [ref=e137]: Dinner
            - button [ref=e138] [cursor=pointer]:
              - heading "Aloo Curry" [level=3] [ref=e139]
            - generic [ref=e140]:
              - generic [ref=e141]:
                - term [ref=e142]: Cooking time
                - definition [ref=e143]: 40 min
              - generic [aria-hidden] [ref=e144]: ·
              - generic [ref=e145]:
                - term [ref=e146]: Difficulty
                - definition [ref=e147]: Easy
              - generic [aria-hidden] [ref=e148]: ·
              - generic [ref=e149]:
                - term [ref=e150]: Ingredients
                - definition [ref=e151]: 13 ingredients
            - button "View Recipe" [ref=e152] [cursor=pointer]
        - article [ref=e153]:
          - generic [ref=e154]:
            - 'button "View recipe: Vegetable Fried Rice" [ref=e155] [cursor=pointer]':
              - img "Vegetable Fried Rice" [ref=e157]
            - button "Save Vegetable Fried Rice to favourites" [ref=e158] [cursor=pointer]
          - generic [ref=e161]:
            - generic [ref=e162]: Lunch
            - button [ref=e163] [cursor=pointer]:
              - heading "Vegetable Fried Rice" [level=3] [ref=e164]
            - generic [ref=e165]:
              - generic [ref=e166]:
                - term [ref=e167]: Cooking time
                - definition [ref=e168]: 22 min
              - generic [aria-hidden] [ref=e169]: ·
              - generic [ref=e170]:
                - term [ref=e171]: Difficulty
                - definition [ref=e172]: Easy
              - generic [aria-hidden] [ref=e173]: ·
              - generic [ref=e174]:
                - term [ref=e175]: Ingredients
                - definition [ref=e176]: 11 ingredients
            - button "View Recipe" [ref=e177] [cursor=pointer]
        - article [ref=e178]:
          - generic [ref=e179]:
            - 'button "View recipe: Chicken Chowmein" [ref=e180] [cursor=pointer]':
              - img "Chicken Chowmein" [ref=e182]
            - button "Save Chicken Chowmein to favourites" [ref=e183] [cursor=pointer]
          - generic [ref=e186]:
            - generic [ref=e187]: Dinner
            - button [ref=e188] [cursor=pointer]:
              - heading "Chicken Chowmein" [level=3] [ref=e189]
            - generic [ref=e190]:
              - generic [ref=e191]:
                - term [ref=e192]: Cooking time
                - definition [ref=e193]: 35 min
              - generic [aria-hidden] [ref=e194]: ·
              - generic [ref=e195]:
                - term [ref=e196]: Difficulty
                - definition [ref=e197]: Easy
              - generic [aria-hidden] [ref=e198]: ·
              - generic [ref=e199]:
                - term [ref=e200]: Ingredients
                - definition [ref=e201]: 12 ingredients
            - button "View Recipe" [ref=e202] [cursor=pointer]
        - article [ref=e203]:
          - generic [ref=e204]:
            - 'button "View recipe: Vegetable Pasta" [ref=e205] [cursor=pointer]':
              - img "Vegetable Pasta" [ref=e207]
            - button "Save Vegetable Pasta to favourites" [ref=e208] [cursor=pointer]
          - generic [ref=e211]:
            - generic [ref=e212]: Lunch
            - button [ref=e213] [cursor=pointer]:
              - heading "Vegetable Pasta" [level=3] [ref=e214]
            - generic [ref=e215]:
              - generic [ref=e216]:
                - term [ref=e217]: Cooking time
                - definition [ref=e218]: 35 min
              - generic [aria-hidden] [ref=e219]: ·
              - generic [ref=e220]:
                - term [ref=e221]: Difficulty
                - definition [ref=e222]: Easy
              - generic [aria-hidden] [ref=e223]: ·
              - generic [ref=e224]:
                - term [ref=e225]: Ingredients
                - definition [ref=e226]: 11 ingredients
            - button "View Recipe" [ref=e227] [cursor=pointer]
        - article [ref=e228]:
          - generic [ref=e229]:
            - 'button "View recipe: Daal Chawal" [ref=e230] [cursor=pointer]':
              - img "Daal Chawal" [ref=e232]
            - button "Save Daal Chawal to favourites" [ref=e233] [cursor=pointer]
          - generic [ref=e236]:
            - generic [ref=e237]: Dinner
            - button [ref=e238] [cursor=pointer]:
              - heading "Daal Chawal" [level=3] [ref=e239]
            - generic [ref=e240]:
              - generic [ref=e241]:
                - term [ref=e242]: Cooking time
                - definition [ref=e243]: 40 min
              - generic [aria-hidden] [ref=e244]: ·
              - generic [ref=e245]:
                - term [ref=e246]: Difficulty
                - definition [ref=e247]: Easy
              - generic [aria-hidden] [ref=e248]: ·
              - generic [ref=e249]:
                - term [ref=e250]: Ingredients
                - definition [ref=e251]: 11 ingredients
            - button "View Recipe" [ref=e252] [cursor=pointer]
        - article [ref=e253]:
          - generic [ref=e254]:
            - 'button "View recipe: Chicken Karahi" [ref=e255] [cursor=pointer]':
              - img "Chicken Karahi" [ref=e257]
            - button "Remove Chicken Karahi from favourites" [pressed] [ref=e258] [cursor=pointer]
          - generic [ref=e261]:
            - generic [ref=e262]: Dinner
            - button [ref=e263] [cursor=pointer]:
              - heading "Chicken Karahi" [level=3] [ref=e264]
            - generic [ref=e265]:
              - generic [ref=e266]:
                - term [ref=e267]: Cooking time
                - definition [ref=e268]: 45 min
              - generic [aria-hidden] [ref=e269]: ·
              - generic [ref=e270]:
                - term [ref=e271]: Difficulty
                - definition [ref=e272]: Medium
              - generic [aria-hidden] [ref=e273]: ·
              - generic [ref=e274]:
                - term [ref=e275]: Ingredients
                - definition [ref=e276]: 12 ingredients
            - button "View Recipe" [ref=e277] [cursor=pointer]
        - article [ref=e278]:
          - generic [ref=e279]:
            - 'button "View recipe: Vegetable Sandwiches" [ref=e280] [cursor=pointer]':
              - img "Vegetable Sandwiches" [ref=e282]
            - button "Save Vegetable Sandwiches to favourites" [ref=e283] [cursor=pointer]
          - generic [ref=e286]:
            - generic [ref=e287]: Snacks
            - button [ref=e288] [cursor=pointer]:
              - heading "Vegetable Sandwiches" [level=3] [ref=e289]
            - generic [ref=e290]:
              - generic [ref=e291]:
                - term [ref=e292]: Cooking time
                - definition [ref=e293]: 20 min
              - generic [aria-hidden] [ref=e294]: ·
              - generic [ref=e295]:
                - term [ref=e296]: Difficulty
                - definition [ref=e297]: Easy
              - generic [aria-hidden] [ref=e298]: ·
              - generic [ref=e299]:
                - term [ref=e300]: Ingredients
                - definition [ref=e301]: 10 ingredients
            - button "View Recipe" [ref=e302] [cursor=pointer]
    - generic [ref=e303]:
      - generic [ref=e304]:
        - searchbox "Search by recipe name or ingredients" [ref=e306]
        - generic [ref=e307]:
          - generic [ref=e308]: 18 recipes · 3 saved
          - generic [ref=e309]:
            - generic [ref=e310]: Show
            - combobox "Show" [ref=e311] [cursor=pointer]:
              - option "Newest first" [selected]
              - option "Oldest first"
              - option "Cooking time (quickest)"
              - option "Highest rated"
              - option "Most cooked"
              - option "Recipe name (A–Z)"
      - tablist "Filter by category" [ref=e312]:
        - tab "All" [selected] [ref=e313] [cursor=pointer]
        - tab "Breakfast" [ref=e314] [cursor=pointer]
        - tab "Lunch" [ref=e315] [cursor=pointer]
        - tab "Dinner" [ref=e316] [cursor=pointer]
        - tab "Snacks" [ref=e317] [cursor=pointer]
        - tab "Desserts" [ref=e318] [cursor=pointer]
      - group "Filter by dietary preference" [ref=e319]:
        - generic [ref=e320]: "Dietary:"
        - button "Vegetarian" [ref=e321] [cursor=pointer]
        - button "Dairy-Free" [ref=e322] [cursor=pointer]
        - button "Quick Meals" [ref=e323] [cursor=pointer]
    - generic [ref=e324]:
      - generic [ref=e325]:
        - heading "More from your recipe box" [level=2] [ref=e326]
        - generic [ref=e327]: 10 more dishes
      - generic [ref=e328]:
        - article [ref=e329]:
          - generic [ref=e330]:
            - 'button "Open recipe: Homemade Biryani" [ref=e331] [cursor=pointer]':
              - img "Homemade Biryani" [ref=e333]
            - button "Remove from favourites" [pressed] [ref=e334] [cursor=pointer]
          - button "Dinner About 1 hr 15 min Homemade Biryani Layered saffron basmati rice steamed with spiced chicken masala, crispy fried onions, and fresh mint." [ref=e337] [cursor=pointer]:
            - generic [ref=e338]:
              - generic [ref=e339]: Dinner
              - generic [aria-hidden] [ref=e340]: ·
              - generic [ref=e341]: About 1 hr 15 min
            - heading "Homemade Biryani" [level=3] [ref=e342]
            - paragraph [ref=e343]: Layered saffron basmati rice steamed with spiced chicken masala, crispy fried onions, and fresh mint.
          - generic [ref=e344]:
            - button "Serves 6 · Hard· Made 4×" [ref=e345] [cursor=pointer]:
              - text: Serves 6 · Hard
              - generic [ref=e346]: · Made 4×
            - button "Edit Homemade Biryani" [ref=e347] [cursor=pointer]:
              - generic [ref=e351]: Edit
        - article [ref=e352]:
          - generic [ref=e353]:
            - 'button "Open recipe: Shahi Tukray" [ref=e354] [cursor=pointer]':
              - img "Shahi Tukray" [ref=e356]
            - button "Save to favourites" [ref=e357] [cursor=pointer]
          - button "Desserts About 45 min Shahi Tukray Crisp ghee-toasted bread triangles steeped in cardamom-saffron rabri and showered with pistachios." [ref=e360] [cursor=pointer]:
            - generic [ref=e361]:
              - generic [ref=e362]: Desserts
              - generic [aria-hidden] [ref=e363]: ·
              - generic [ref=e364]: About 45 min
            - heading "Shahi Tukray" [level=3] [ref=e365]
            - paragraph [ref=e366]: Crisp ghee-toasted bread triangles steeped in cardamom-saffron rabri and showered with pistachios.
          - generic [ref=e367]:
            - button "Serves 6 · Medium" [ref=e368] [cursor=pointer]
            - button "Edit Shahi Tukray" [ref=e369] [cursor=pointer]:
              - generic [ref=e373]: Edit
        - article [ref=e374]:
          - generic [ref=e375]:
            - 'button "Open recipe: Chocolate Cake" [ref=e376] [cursor=pointer]':
              - img "Chocolate Cake" [ref=e378]
            - button "Save to favourites" [ref=e379] [cursor=pointer]
          - button "Desserts About 55 min Chocolate Cake Rich, tender cocoa sponge layered with silky dark chocolate ganache for celebrations or coffee time." [ref=e382] [cursor=pointer]:
            - generic [ref=e383]:
              - generic [ref=e384]: Desserts
              - generic [aria-hidden] [ref=e385]: ·
              - generic [ref=e386]: About 55 min
            - heading "Chocolate Cake" [level=3] [ref=e387]
            - paragraph [ref=e388]: Rich, tender cocoa sponge layered with silky dark chocolate ganache for celebrations or coffee time.
          - generic [ref=e389]:
            - button "Serves 8 · Easy" [ref=e390] [cursor=pointer]
            - button "Edit Chocolate Cake" [ref=e391] [cursor=pointer]:
              - generic [ref=e395]: Edit
        - article [ref=e396]:
          - generic [ref=e397]:
            - 'button "Open recipe: Mix Vegetable Curry" [ref=e398] [cursor=pointer]':
              - img "Mix Vegetable Curry" [ref=e400]
            - button "Save to favourites" [ref=e401] [cursor=pointer]
          - button "Lunch About 40 min Mix Vegetable Curry Seasonal carrots, peas, cauliflower, and potatoes folded into a warmly spiced onion-tomato masala." [ref=e404] [cursor=pointer]:
            - generic [ref=e405]:
              - generic [ref=e406]: Lunch
              - generic [aria-hidden] [ref=e407]: ·
              - generic [ref=e408]: About 40 min
            - heading "Mix Vegetable Curry" [level=3] [ref=e409]
            - paragraph [ref=e410]: Seasonal carrots, peas, cauliflower, and potatoes folded into a warmly spiced onion-tomato masala.
          - generic [ref=e411]:
            - button "Serves 4 · Easy" [ref=e412] [cursor=pointer]
            - button "Edit Mix Vegetable Curry" [ref=e413] [cursor=pointer]:
              - generic [ref=e417]: Edit
        - article [ref=e418]:
          - generic [ref=e419]:
            - 'button "Open recipe: Aloo Keema" [ref=e420] [cursor=pointer]':
              - img "Aloo Keema" [ref=e422]
            - button "Save to favourites" [ref=e423] [cursor=pointer]
          - button "Dinner About 50 min Aloo Keema Hearty spiced minced meat simmered with tender potato cubes, caramelized onions, and warm garam masala." [ref=e426] [cursor=pointer]:
            - generic [ref=e427]:
              - generic [ref=e428]: Dinner
              - generic [aria-hidden] [ref=e429]: ·
              - generic [ref=e430]: About 50 min
            - heading "Aloo Keema" [level=3] [ref=e431]
            - paragraph [ref=e432]: Hearty spiced minced meat simmered with tender potato cubes, caramelized onions, and warm garam masala.
          - generic [ref=e433]:
            - button "Serves 4 · Medium" [ref=e434] [cursor=pointer]
            - button "Edit Aloo Keema" [ref=e435] [cursor=pointer]:
              - generic [ref=e439]: Edit
        - article [ref=e440]:
          - generic [ref=e441]:
            - 'button "Open recipe: Chicken Sandwich" [ref=e442] [cursor=pointer]':
              - img "Chicken Sandwich" [ref=e444]
            - button "Save to favourites" [ref=e445] [cursor=pointer]
          - button "Snacks About 25 min Chicken Sandwich Creamy shredded chicken tossed with crisp celery, black pepper, and fresh herbs on toasted bread." [ref=e448] [cursor=pointer]:
            - generic [ref=e449]:
              - generic [ref=e450]: Snacks
              - generic [aria-hidden] [ref=e451]: ·
              - generic [ref=e452]: About 25 min
            - heading "Chicken Sandwich" [level=3] [ref=e453]
            - paragraph [ref=e454]: Creamy shredded chicken tossed with crisp celery, black pepper, and fresh herbs on toasted bread.
          - generic [ref=e455]:
            - button "Serves 2 · Easy" [ref=e456] [cursor=pointer]
            - button "Edit Chicken Sandwich" [ref=e457] [cursor=pointer]:
              - generic [ref=e461]: Edit
        - article [ref=e462]:
          - generic [ref=e463]:
            - 'button "Open recipe: Vegetable Chowmein" [ref=e464] [cursor=pointer]':
              - img "Vegetable Chowmein" [ref=e466]
            - button "Save to favourites" [ref=e467] [cursor=pointer]
          - button "Dinner About 30 min Vegetable Chowmein Wok-tossed egg noodles with crisp carrots, bell peppers, shredded cabbage, spring onions, and savory soy-garlic glaze." [ref=e470] [cursor=pointer]:
            - generic [ref=e471]:
              - generic [ref=e472]: Dinner
              - generic [aria-hidden] [ref=e473]: ·
              - generic [ref=e474]: About 30 min
            - heading "Vegetable Chowmein" [level=3] [ref=e475]
            - paragraph [ref=e476]: Wok-tossed egg noodles with crisp carrots, bell peppers, shredded cabbage, spring onions, and savory soy-garlic glaze.
          - generic [ref=e477]:
            - button "Serves 4 · Easy" [ref=e478] [cursor=pointer]
            - button "Edit Vegetable Chowmein" [ref=e479] [cursor=pointer]:
              - generic [ref=e483]: Edit
        - article [ref=e484]:
          - generic [ref=e485]:
            - 'button "Open recipe: Palak Paneer" [ref=e486] [cursor=pointer]':
              - img "Palak Paneer" [ref=e488]
            - button "Save to favourites" [ref=e489] [cursor=pointer]
          - button "Dinner About 40 min Palak Paneer Velvety emerald spinach gravy simmered with warm spices, garlic, ginger, and golden pan-seared paneer cubes." [ref=e492] [cursor=pointer]:
            - generic [ref=e493]:
              - generic [ref=e494]: Dinner
              - generic [aria-hidden] [ref=e495]: ·
              - generic [ref=e496]: About 40 min
            - heading "Palak Paneer" [level=3] [ref=e497]
            - paragraph [ref=e498]: Velvety emerald spinach gravy simmered with warm spices, garlic, ginger, and golden pan-seared paneer cubes.
          - generic [ref=e499]:
            - button "Serves 4 · Medium" [ref=e500] [cursor=pointer]
            - button "Edit Palak Paneer" [ref=e501] [cursor=pointer]:
              - generic [ref=e505]: Edit
        - article [ref=e506]:
          - generic [ref=e507]:
            - 'button "Open recipe: Masala Khichdi" [ref=e508] [cursor=pointer]':
              - img "Masala Khichdi" [ref=e510]
            - button "Save to favourites" [ref=e511] [cursor=pointer]
          - button "Lunch About 45 min Masala Khichdi One-pot spiced yellow moong dal and basmati rice with potatoes, peas, carrots, and a warm ghee-cumin tadka." [ref=e514] [cursor=pointer]:
            - generic [ref=e515]:
              - generic [ref=e516]: Lunch
              - generic [aria-hidden] [ref=e517]: ·
              - generic [ref=e518]: About 45 min
            - heading "Masala Khichdi" [level=3] [ref=e519]
            - paragraph [ref=e520]: One-pot spiced yellow moong dal and basmati rice with potatoes, peas, carrots, and a warm ghee-cumin tadka.
          - generic [ref=e521]:
            - button "Serves 4 · Easy" [ref=e522] [cursor=pointer]
            - button "Edit Masala Khichdi" [ref=e523] [cursor=pointer]:
              - generic [ref=e527]: Edit
        - article [ref=e528]:
          - generic [ref=e529]:
            - 'button "Open recipe: Vegetable Pulao" [ref=e530] [cursor=pointer]':
              - img "Vegetable Pulao" [ref=e532]
            - button "Save to favourites" [ref=e533] [cursor=pointer]
          - button "Lunch About 40 min Vegetable Pulao Fragrant basmati rice steamed gently with sweet peas, carrots, potatoes, whole spices, and crispy golden onions." [ref=e536] [cursor=pointer]:
            - generic [ref=e537]:
              - generic [ref=e538]: Lunch
              - generic [aria-hidden] [ref=e539]: ·
              - generic [ref=e540]: About 40 min
            - heading "Vegetable Pulao" [level=3] [ref=e541]
            - paragraph [ref=e542]: Fragrant basmati rice steamed gently with sweet peas, carrots, potatoes, whole spices, and crispy golden onions.
          - generic [ref=e543]:
            - button "Serves 4 · Easy" [ref=e544] [cursor=pointer]
            - button "Edit Vegetable Pulao" [ref=e545] [cursor=pointer]:
              - generic [ref=e549]: Edit
  - contentinfo [ref=e550]:
    - generic [ref=e551]:
      - generic [ref=e552]: Cupboard & Crumb
      - generic [ref=e553]: Made for slow mornings, warm kitchens, and well-worn recipes.
```

# Test source

```ts
  56  |     await page.keyboard.press('Escape');
  57  |     await expect(dialog).toBeHidden();
  58  |   });
  59  | 
  60  |   test('live Firebase email/password login works when credentials are supplied', async ({ page }) => {
  61  |     const email = process.env.E2E_TEST_EMAIL;
  62  |     const password = process.env.E2E_TEST_PASSWORD;
  63  |     test.skip(
  64  |       !email || !password,
  65  |       'Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run live Firebase Auth roundtrip.'
  66  |     );
  67  | 
  68  |     await page.goto('/');
  69  |     await page.getByRole('button', { name: 'Sign in to sync' }).click();
  70  |     const dialog = page.getByRole('dialog');
  71  |     await dialog.locator('#auth-email').fill(email!);
  72  |     await dialog.locator('#auth-password').fill(password!);
  73  |     await dialog.locator('form button[type="submit"]').click();
  74  |     await expect(dialog).toBeHidden({ timeout: 15_000 });
  75  |     await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  76  |   });
  77  | 
  78  |   test('recipe CRUD, deep-link reload, nutrition estimate, cooking mode, and delete', async ({
  79  |     page,
  80  |   }) => {
  81  |     await page.goto('/');
  82  | 
  83  |     // Create a new recipe
  84  |     await page.getByRole('button', { name: 'Add Recipe' }).click();
  85  |     const editor = page.getByRole('dialog');
  86  |     await expect(editor).toBeVisible();
  87  | 
  88  |     // Validation error when title is empty
  89  |     await editor.getByRole('button', { name: 'Save recipe' }).click();
  90  |     await expect(editor.getByRole('alert')).toBeVisible();
  91  | 
  92  |     await editor.locator('#rc-title').fill('Cardamom Oat Pancakes');
  93  |     await editor.locator('#rc-subtitle').fill('Warm spiced griddle cakes for Sunday mornings.');
  94  |     await editor.locator('#rc-category').selectOption('Breakfast');
  95  |     await editor.locator('#rc-prep').fill('10');
  96  |     await editor.locator('#rc-cook').fill('15');
  97  |     await editor.locator('#rc-servings').fill('2');
  98  |     await editor.getByLabel('Ingredient 1 amount').fill('1');
  99  |     await editor.getByLabel('Ingredient 1 unit').fill('cup');
  100 |     await editor.getByLabel('Ingredient 1 name').fill('rolled oats');
  101 |     await editor.getByRole('button', { name: 'Add ingredient' }).click();
  102 |     await editor.getByLabel('Ingredient 2 amount').fill('1');
  103 |     await editor.getByLabel('Ingredient 2 unit').fill('cup');
  104 |     await editor.getByLabel('Ingredient 2 name').fill('milk');
  105 |     await editor.getByPlaceholder('Describe step 1...').fill('Whisk batter until smooth.');
  106 |     await editor.getByRole('button', { name: 'Add step' }).click();
  107 |     await editor.getByPlaceholder('Describe step 2...').fill('Cook on a lightly oiled skillet.');
  108 | 
  109 |     await editor.getByRole('button', { name: 'Save recipe' }).click();
  110 |     await expect(editor).toBeHidden();
  111 | 
  112 |     // Open the created recipe and verify reload persistence
  113 |     await page.getByRole('heading', { name: 'Cardamom Oat Pancakes' }).first().click();
  114 |     await expect(page.getByRole('heading', { level: 1, name: 'Cardamom Oat Pancakes' })).toBeVisible();
  115 |     await expect(page.getByText(/Estimated nutrition/i)).toBeVisible();
  116 | 
  117 |     // Reload deep-link
  118 |     await page.reload();
  119 |     await expect(page.getByRole('heading', { level: 1, name: 'Cardamom Oat Pancakes' })).toBeVisible();
  120 | 
  121 |     // Update kitchen notes inline
  122 |     await page.getByRole('button', { name: 'Add a note' }).click();
  123 |     await page.getByLabel('Kitchen notes').fill('Top with toasted walnuts and honey.');
  124 |     await page.getByRole('button', { name: 'Save note' }).click();
  125 |     await expect(page.getByText('Top with toasted walnuts and honey.')).toBeVisible();
  126 | 
  127 |     // Open Cooking Mode and exit with Escape
  128 |     await page.getByRole('button', { name: 'Start Cooking Mode' }).click();
  129 |     await expect(page.getByRole('dialog')).toBeVisible();
  130 |     await expect(page.getByText('Whisk batter until smooth.')).toBeVisible();
  131 |     await page.keyboard.press('Escape');
  132 |     await expect(page.getByRole('dialog')).toBeHidden();
  133 | 
  134 |     // Edit recipe title
  135 |     await page.getByRole('button', { name: 'Edit this recipe' }).click();
  136 |     const editDialog = page.getByRole('dialog');
  137 |     await editDialog.locator('#rc-title').fill('Toasted Cardamom Oat Pancakes');
  138 |     await editDialog.getByRole('button', { name: 'Save changes' }).click();
  139 |     await expect(editDialog).toBeHidden();
  140 |     await expect(
  141 |       page.getByRole('heading', { level: 1, name: 'Toasted Cardamom Oat Pancakes' })
  142 |     ).toBeVisible();
  143 | 
  144 |     // Delete recipe with inline confirmation
  145 |     await page.getByRole('button', { name: 'Delete recipe' }).click();
  146 |     await page.getByRole('button', { name: 'Yes, delete' }).click();
  147 |     await expect(page.getByText('Toasted Cardamom Oat Pancakes')).toHaveCount(0);
  148 |   });
  149 | 
  150 |   test('recipe ratings and reviews support create, keyboard rating, edit, reload persistence, and delete', async ({
  151 |     page,
  152 |   }) => {
  153 |     await page.goto('/');
  154 | 
  155 |     // Open first starter recipe card
> 156 |     await page.locator('#recipe-shelf article').first().click();
      |                                                         ^ Error: locator.click: Test timeout of 30000ms exceeded.
  157 |     const reviewsSection = page.getByRole('region', { name: 'Ratings & tasting notes' });
  158 |     await expect(reviewsSection).toBeVisible();
  159 | 
  160 |     // Submit without selecting a star shows validation alert
  161 |     await reviewsSection.getByRole('button', { name: 'Post review' }).click();
  162 |     await expect(reviewsSection.getByRole('alert')).toHaveText(
  163 |       'Choose a star rating before posting your review.'
  164 |     );
  165 | 
  166 |     // Rate using star radio button + keyboard arrow adjustment (4 -> 5 stars)
  167 |     const starGroup = reviewsSection.getByRole('radiogroup', { name: 'Rate this recipe' });
  168 |     const fourStars = starGroup.getByRole('radio', { name: '4 stars' });
  169 |     await fourStars.click();
  170 |     await fourStars.press('ArrowRight');
  171 |     await expect(starGroup.getByRole('radio', { name: '5 stars' })).toHaveAttribute(
  172 |       'aria-checked',
  173 |       'true'
  174 |     );
  175 | 
  176 |     await reviewsSection.locator('#review-comment').fill('Rich, aromatic, and spot on for dinner.');
  177 |     await reviewsSection.getByRole('button', { name: 'Post review' }).click();
  178 |     await expect(reviewsSection.getByText('Rich, aromatic, and spot on for dinner.')).toBeVisible();
  179 | 
  180 |     // Reload and confirm persistence
  181 |     await page.reload();
  182 |     await expect(page.getByText('Rich, aromatic, and spot on for dinner.')).toBeVisible();
  183 | 
  184 |     // Edit review
  185 |     await page.getByRole('button', { name: 'Edit review' }).click();
  186 |     await page.getByLabel('Edit review comment').fill('Even better with extra fresh cilantro.');
  187 |     await page.getByRole('button', { name: 'Save changes' }).click();
  188 |     await expect(page.getByText('Even better with extra fresh cilantro.')).toBeVisible();
  189 | 
  190 |     // Delete review with inline confirmation
  191 |     await page.getByRole('button', { name: 'Delete review' }).click();
  192 |     await page.getByRole('button', { name: 'Delete', exact: true }).click();
  193 |     await expect(page.getByText('Even better with extra fresh cilantro.')).toHaveCount(0);
  194 |   });
  195 | 
  196 |   test('weekly meal planner assigns, swaps, sends ingredients to Market List, persists, and removes', async ({
  197 |     page,
  198 |   }) => {
  199 |     await page.goto('/');
  200 |     await openNavTab(page, 'Meal Plan');
  201 |     await expect(page.getByRole('heading', { level: 1, name: 'Weekly Meal Plan' })).toBeVisible();
  202 | 
  203 |     // Assign Monday Breakfast (first open Choose recipe button)
  204 |     await page.getByRole('button', { name: 'Choose recipe' }).first().click();
  205 |     const picker = page.getByRole('dialog', { name: 'Pick a dish' });
  206 |     await expect(picker).toBeVisible();
  207 |     await picker.getByLabel('Search recipes for meal plan').fill('Chicken Biryani');
  208 |     await picker.getByRole('button', { name: /Chicken Biryani/i }).click();
  209 |     await expect(picker).toBeHidden();
  210 |     await expect(page.getByText('1 meal planned across the week')).toBeVisible();
  211 | 
  212 |     // Swap recipe
  213 |     await page.getByRole('button', { name: 'Change Monday Breakfast recipe' }).click();
  214 |     await picker.getByLabel('Search recipes for meal plan').fill('Aloo Sabzi');
  215 |     await picker.getByRole('button', { name: /Aloo Sabzi/i }).click();
  216 |     await expect(page.getByText('Aloo Sabzi').first()).toBeVisible();
  217 | 
  218 |     // Send week to Market List
  219 |     await page.getByRole('button', { name: 'Send week to Market List' }).click();
  220 |     await expect(page.getByRole('status')).toContainText(/market list/i);
  221 | 
  222 |     // Reload and confirm meal plan persisted
  223 |     await page.reload();
  224 |     await expect(page.getByText('1 meal planned across the week')).toBeVisible();
  225 | 
  226 |     // Remove slot
  227 |     await page.getByRole('button', { name: /Remove Aloo Sabzi from Monday Breakfast/i }).click();
  228 |     await expect(
  229 |       page.getByText('Sketch out your breakfasts, lunches, and dinners for the week.')
  230 |     ).toBeVisible();
  231 |   });
  232 | 
  233 |   test('smart market list combines compatible units, toggles, edits, clears purchased, and persists', async ({
  234 |     page,
  235 |   }) => {
  236 |     await page.goto('/');
  237 |     await openNavTab(page, 'Market List');
  238 |     await expect(page.getByRole('heading', { level: 1, name: 'Market List' })).toBeVisible();
  239 | 
  240 |     // Add 500 g tomatoes
  241 |     await page.getByLabel('Quantity').fill('500');
  242 |     await page.getByLabel('Measurement unit').selectOption('g');
  243 |     await page.getByLabel('Add a market list item').fill('tomatoes');
  244 |     await page.getByRole('button', { name: 'Add', exact: true }).click();
  245 |     await expect(page.getByText('500 g tomatoes')).toBeVisible();
  246 | 
  247 |     // Add compatible duplicate: 1 kg tomatoes -> merges into 1 1/2 kg tomatoes / 1.5 kg
  248 |     await page.getByLabel('Quantity').fill('1');
  249 |     await page.getByLabel('Measurement unit').selectOption('kg');
  250 |     await page.getByLabel('Add a market list item').fill('tomatoes');
  251 |     await page.getByRole('button', { name: 'Add', exact: true }).click();
  252 |     await expect(page.getByRole('status')).toContainText('Combined with a matching item');
  253 | 
  254 |     const mergedItem = page.getByRole('button', { name: /kg tomato/i }).first();
  255 |     await expect(mergedItem).toBeVisible();
  256 | 
```