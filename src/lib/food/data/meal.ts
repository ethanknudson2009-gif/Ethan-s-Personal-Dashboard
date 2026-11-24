// Whole meals and dishes: home cooking, school lunch, and food from around the world.
// Typical homemade or restaurant-style portions.
// Name | aliases | serving | grams | cal protein carbs fat | units
export const MEAL = `
Cheese pizza | pizza, slice of pizza, pizza slice, cheese pizza slice | 1 slice (14 inch) | 107 | 285 12 36 10 | slice=107 piece=107 whole=850 small_pie=600
Pepperoni pizza | pepperoni pizza slice, pepperoni slice | 1 slice (14 inch) | 111 | 313 13 35 13 | slice=111 piece=111 whole=890
Supreme pizza | combo pizza, meat lovers pizza, sausage pizza | 1 slice | 125 | 340 14 34 16 | slice=125 whole=1000
Frozen pizza | digiorno, totinos, red baron | 1/4 pizza | 145 | 380 15 42 17 | whole=580
Pizza rolls | totinos pizza rolls | 6 rolls | 85 | 220 6 25 10 | roll=14
Personal pizza | personal pan pizza, flatbread pizza | 1 pizza | 280 | 700 28 80 30
Hamburger | burger, cheeseburger, homemade burger, plain burger | 1 burger | 220 | 540 30 40 29
Double cheeseburger | double burger | 1 burger | 300 | 750 45 42 44
Bacon cheeseburger | | 1 burger | 250 | 680 36 41 41
Chicken sandwich | grilled chicken sandwich | 1 sandwich | 230 | 420 35 42 12
Fried chicken sandwich | crispy chicken sandwich, spicy chicken sandwich | 1 sandwich | 220 | 520 28 48 23
Turkey sandwich | turkey and cheese sandwich, deli sandwich | 1 sandwich | 200 | 360 24 36 13
Ham sandwich | ham and cheese sandwich | 1 sandwich | 200 | 380 22 38 15
Peanut butter and jelly | pbj, pb&j, pb and j, peanut butter and jelly sandwich, peanut butter sandwich | 1 sandwich | 110 | 380 13 46 17
Grilled cheese | grilled cheese sandwich | 1 sandwich | 120 | 400 15 32 24
Blt | blt sandwich, bacon lettuce tomato | 1 sandwich | 170 | 450 15 30 30
Club sandwich | | 1 sandwich | 250 | 550 32 40 28
Tuna sandwich | tuna melt | 1 sandwich | 180 | 430 22 35 22
Philly cheesesteak | cheesesteak, philly | 1 sandwich | 300 | 720 40 55 38
Sloppy joe | sloppy joes | 1 sandwich | 200 | 400 20 38 18
Breakfast sandwich | egg sandwich, bacon egg and cheese, sausage egg and cheese, egg mcmuffin style | 1 sandwich | 160 | 420 20 30 24
Breakfast burrito | | 1 burrito | 250 | 550 24 45 30
Burrito | bean burrito, beef burrito, chicken burrito | 1 burrito | 350 | 700 32 85 25
Burrito bowl | chicken bowl, rice bowl | 1 bowl | 450 | 650 40 70 22
Quesadilla | cheese quesadilla, chicken quesadilla | 1 quesadilla | 200 | 520 25 40 28 | wedge=50
Tacos | taco, beef taco, chicken taco, hard shell taco, soft taco | 1 taco | 100 | 210 10 17 11 | taco=100
Street tacos | street taco, carne asada tacos, al pastor tacos | 1 taco | 80 | 160 10 13 7 | taco=80
Fish tacos | fish taco | 1 taco | 120 | 230 12 22 10
Nachos | nachos with cheese, loaded nachos | 1 plate | 300 | 850 25 75 50 | small=150
Enchiladas | enchilada, chicken enchiladas, cheese enchiladas | 1 enchilada | 150 | 300 15 25 15
Tamale | tamales | 1 tamale | 140 | 280 9 28 15
Taco salad | | 1 salad | 400 | 750 30 55 45
Chimichanga | | 1 chimichanga | 250 | 620 25 55 33
Fajitas | chicken fajitas, steak fajitas | 2 fajitas | 300 | 550 35 50 22
Spaghetti and meatballs | spaghetti with meat sauce, spaghetti bolognese, spaghetti dinner | 1 plate | 400 | 650 30 80 22 | cup=250 bowl=400
Mac and cheese | macaroni and cheese, mac n cheese, kraft mac and cheese, kraft dinner, homemade mac and cheese | 1 cup | 200 | 380 14 46 16 | bowl=300 box=410 side=150
Lasagna | | 1 piece | 250 | 400 25 32 20 | piece=250 slice=250
Fettuccine alfredo | chicken alfredo, alfredo pasta | 1 plate | 400 | 900 35 80 48 | cup=250
Baked ziti | ziti | 1 cup | 250 | 380 18 40 16
Chicken parmesan | chicken parm | 1 serving | 350 | 650 45 40 32
Ravioli | cheese ravioli | 1 cup | 250 | 350 15 45 12
Pasta salad | | 1 cup | 200 | 340 7 40 17
Chicken noodle soup | chicken soup, soup | 1 cup | 250 | 120 8 12 4 | bowl=350 can=500
Tomato soup | | 1 cup | 250 | 160 4 25 5 | bowl=350
Clam chowder | | 1 cup | 250 | 230 9 20 13 | bowl=350 bread_bowl=600
Chili | beef chili, chili con carne | 1 cup | 250 | 300 20 25 13 | bowl=350
Beef stew | stew | 1 cup | 250 | 280 18 22 13
Broccoli cheddar soup | | 1 cup | 250 | 300 10 18 21 | bowl=350
Ramen bowl | ramen, tonkotsu ramen, restaurant ramen | 1 bowl | 650 | 700 30 80 28
Pho | pho bowl | 1 bowl | 700 | 450 30 60 10
Chicken and rice | chicken rice | 1 plate | 350 | 500 40 55 12
Meal prep chicken rice broccoli | meal prep, chicken rice and broccoli | 1 container | 400 | 450 45 50 7
Steak and potatoes | | 1 plate | 450 | 800 50 50 42
Pot pie | chicken pot pie | 1 pie | 280 | 650 20 55 38
Meatloaf | | 1 slice | 150 | 350 22 12 23 | slice=150
Shepherds pie | cottage pie | 1 cup | 250 | 380 20 30 20
Casserole | tater tot casserole, green bean casserole, tuna casserole | 1 cup | 250 | 380 15 30 22
Chicken caesar wrap | wrap sandwich, chicken wrap | 1 wrap | 250 | 550 32 40 28
Chicken salad sandwich | | 1 sandwich | 200 | 470 20 33 28
Cobb salad | | 1 salad | 400 | 560 35 15 40
Chicken salad bowl | grilled chicken salad | 1 salad | 350 | 400 35 15 22
Egg salad | | 1/2 cup | 110 | 280 12 2 25
Hot pocket | hot pockets | 1 sandwich | 127 | 310 10 39 13
Frozen burrito | el monterey burrito | 1 burrito | 142 | 360 10 48 14
Frozen meal | lean cuisine, healthy choice, frozen dinner, tv dinner | 1 meal | 280 | 300 16 40 8
Ramen with egg | instant ramen with egg | 1 bowl | 400 | 450 14 53 19
School lunch pizza | rectangle pizza, cafeteria pizza | 1 slice | 140 | 320 16 38 11
School lunch | cafeteria lunch, hot lunch | 1 tray | 400 | 650 25 85 22
Chicken nuggets and fries | nuggets and fries | 1 meal | 250 | 700 25 65 37
Fish and chips | | 1 plate | 400 | 900 35 85 45
Fried chicken dinner | | 1 plate | 450 | 950 50 60 55
Mashed potatoes and gravy | | 1 cup | 250 | 270 5 38 10
Thanksgiving plate | thanksgiving dinner | 1 plate | 600 | 1100 55 110 45
Sushi roll | sushi, california roll, spicy tuna roll, maki | 1 roll (8 pieces) | 220 | 300 10 50 7 | piece=28
Fancy sushi roll | dragon roll, rainbow roll, tempura roll, crunch roll, philadelphia roll | 1 roll | 250 | 500 18 60 20 | piece=31
Nigiri | sushi nigiri, salmon nigiri | 2 pieces | 70 | 120 7 18 2 | piece=35
Sashimi | | 4 pieces | 85 | 120 20 0 4 | piece=21
Poke bowl | poke | 1 bowl | 400 | 600 35 70 18
Teriyaki chicken | chicken teriyaki, teriyaki bowl | 1 plate | 400 | 650 40 80 15
Orange chicken plate | | 1 plate | 450 | 850 30 110 32
General tso chicken | general tsos | 1 cup | 150 | 430 18 42 21
Sweet and sour chicken | | 1 cup | 150 | 380 15 45 15
Kung pao chicken | | 1 cup | 160 | 320 25 15 18
Broccoli beef | beef and broccoli | 1 cup | 200 | 280 22 14 15
Lo mein | chow mein, chicken lo mein | 1 cup | 200 | 310 13 40 11 | plate=400
Egg roll | egg rolls | 1 roll | 85 | 200 6 20 10
Spring roll | fresh spring roll | 1 roll | 60 | 100 3 15 3
Crab rangoon | crab rangoons, cream cheese wonton | 4 pieces | 80 | 240 6 22 14 | piece=20
Potstickers | dumplings, gyoza, dumpling, potsticker | 5 pieces | 125 | 290 12 30 13 | piece=25
Pad thai | | 1 plate | 400 | 700 25 85 26
Fried rice bowl | | 1 bowl | 350 | 590 20 75 21
Curry | chicken curry, tikka masala, chicken tikka masala, butter chicken | 1 cup | 250 | 400 28 15 25 | bowl=350
Curry with rice | butter chicken with rice, tikka masala with rice | 1 plate | 450 | 700 32 75 28
Bibimbap | | 1 bowl | 500 | 600 25 85 18
Korean bbq | bulgogi | 1 cup | 150 | 350 25 12 22
Gyro | gyro sandwich, gyros | 1 gyro | 300 | 650 28 50 37
Falafel | | 4 pieces | 68 | 225 9 21 12 | piece=17
Shawarma | chicken shawarma | 1 wrap | 300 | 600 35 50 28
Kebab | kebabs, shish kebab | 2 skewers | 200 | 350 35 8 20 | skewer=100
Paella | | 1 cup | 250 | 380 20 45 12
Empanada | empanadas | 1 empanada | 110 | 300 9 26 18
Pupusa | pupusas | 1 pupusa | 140 | 300 11 35 13
Arepa | arepas | 1 arepa | 150 | 330 12 40 13
Jambalaya | | 1 cup | 250 | 400 20 40 17
Gumbo | | 1 cup | 250 | 250 15 18 13
Biscuits and gravy | | 2 biscuits with gravy | 300 | 650 14 55 41
Chicken and waffles | | 1 plate | 350 | 900 40 75 48
Eggs and toast | eggs toast, 2 eggs and toast | 2 eggs and 1 toast | 128 | 220 15 15 11
Bacon and eggs | eggs and bacon | 2 eggs 3 bacon | 125 | 280 19 1 22
Big breakfast | full breakfast, breakfast platter, american breakfast | 1 plate | 450 | 900 35 70 50
Avocado toast | | 1 slice | 130 | 260 6 25 15
Acai bowl | acai | 1 bowl | 400 | 500 7 90 14
`;
