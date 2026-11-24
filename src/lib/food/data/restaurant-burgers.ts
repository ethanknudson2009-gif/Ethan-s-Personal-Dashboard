// Burger, chicken and fast-food chains (the chains' published numbers, rounded).
// "# Brand | other names" starts a chain; its items can be said with or without the name.
// Name | aliases | serving | grams | cal protein carbs fat | units
export const RESTAURANT_BURGERS = `
# McDonald's | mcdonalds, mcdonald's, mcdonald, mcd, mickey ds, maccas
Big Mac | bigmac | 1 burger | 219 | 590 25 46 34
Quarter Pounder with Cheese | quarter pounder, qpc, quarter pounder cheese | 1 burger | 202 | 520 30 42 26
Double Quarter Pounder | double quarter pounder with cheese, dqpc | 1 burger | 283 | 740 48 43 42
McDouble | mcdouble burger | 1 burger | 151 | 400 22 33 20
Double Cheeseburger | mcd double cheeseburger | 1 burger | 165 | 450 25 34 24
Cheeseburger | mcdonalds cheeseburger | 1 burger | 114 | 300 15 32 13
Hamburger | mcdonalds hamburger | 1 burger | 100 | 250 12 31 9
McChicken | mc chicken | 1 sandwich | 143 | 400 14 39 21
Spicy McChicken | spicy mc chicken | 1 sandwich | 143 | 400 14 39 21
McCrispy | crispy chicken sandwich, mccrispy sandwich | 1 sandwich | 200 | 470 26 46 20
Filet-O-Fish | filet o fish, fish filet, fish sandwich | 1 sandwich | 136 | 390 16 39 19
Chicken McNuggets 4 piece | 4 piece nuggets, 4 nuggets, 4 piece mcnuggets | 4 pieces | 65 | 170 9 10 10
Chicken McNuggets 6 piece | 6 piece nuggets, mcnuggets, chicken mcnuggets, nuggets, 6 nuggets, 6 piece mcnuggets | 6 pieces | 97 | 250 14 15 15 | piece=16.2
Chicken McNuggets 10 piece | 10 piece nuggets, 10 nuggets, 10 piece mcnuggets | 10 pieces | 162 | 410 23 25 24
Chicken McNuggets 20 piece | 20 piece nuggets, 20 nuggets, 20 piece mcnuggets | 20 pieces | 323 | 830 46 50 49
French fries small | small fries, small fry | 1 small | 71 | 230 3 31 11
French fries medium | fries, medium fries, french fries, mcdonalds fries, fry | 1 medium | 111 | 320 5 43 15 | small=71 large=150
French fries large | large fries, large fry | 1 large | 150 | 480 7 65 23
Hash Brown | mcdonalds hash brown | 1 hash brown | 53 | 140 2 18 8
Egg McMuffin | egg mcmuffin | 1 sandwich | 138 | 310 17 30 13
Sausage McMuffin with Egg | sausage egg mcmuffin, sausage mcmuffin with egg | 1 sandwich | 165 | 480 21 30 31
Sausage McMuffin | | 1 sandwich | 112 | 400 14 29 26
Sausage Biscuit | sausage biscuit | 1 sandwich | 117 | 460 11 37 30
Bacon Egg and Cheese Biscuit | bacon egg cheese biscuit | 1 sandwich | 141 | 460 17 39 26
McGriddles | mcgriddle, sausage mcgriddle, bacon egg cheese mcgriddle | 1 sandwich | 168 | 520 16 48 29
Hotcakes | mcdonalds pancakes | 3 hotcakes with syrup and butter | 228 | 580 9 101 15
Big Breakfast with Hotcakes | | 1 meal | 437 | 1340 36 158 63
Sausage Burrito | breakfast burrito | 1 burrito | 109 | 310 13 25 17
Apple Pie | baked apple pie | 1 pie | 77 | 230 2 33 11
McFlurry with Oreo | oreo mcflurry, mcflurry | 1 regular | 285 | 510 12 80 16 | snack=190
McFlurry with M&Ms | m&m mcflurry | 1 regular | 300 | 640 14 96 21
Vanilla Cone | ice cream cone | 1 cone | 90 | 200 5 33 5
Hot Fudge Sundae | hot fudge sundae, sundae | 1 sundae | 179 | 330 8 53 10
Chocolate Chip Cookie | mcdonalds cookie | 1 cookie | 33 | 170 2 22 8
Shake medium | mcdonalds shake, milkshake, chocolate shake | 1 medium | 450 | 630 14 106 17 | small=330 large=620
Coke medium | medium coke, medium soda | 1 medium | 630 | 200 0 55 0 | small=470 large=890
Sweet Tea medium | mcdonalds sweet tea | 1 medium | 630 | 160 0 40 0
Iced Coffee medium | mcd iced coffee | 1 medium | 450 | 190 2 30 7
Caramel Frappe medium | frappe | 1 medium | 400 | 510 9 71 22
Happy Meal nuggets | happy meal | 4 nuggets, kids fries, apple slices, milk | 352 | 475 17 54 20

# Burger King | bk, burger king
Whopper | whopper burger | 1 burger | 290 | 670 31 51 40
Whopper with Cheese | whopper cheese | 1 burger | 315 | 760 35 52 47
Double Whopper | | 1 burger | 373 | 920 49 51 58
Whopper Jr | whopper junior | 1 burger | 150 | 330 15 28 18
Bacon King | | 1 burger | 338 | 1200 74 49 79
Original Chicken Sandwich | long chicken sandwich, bk chicken sandwich | 1 sandwich | 219 | 670 24 59 39
Royal Crispy Chicken | | 1 sandwich | 220 | 600 32 50 32
Chicken Fries | | 9 pieces | 128 | 280 13 21 16
Chicken Nuggets | bk nuggets | 8 pieces | 128 | 380 18 23 24
Onion Rings | onion rings medium | 1 medium | 91 | 410 5 50 21 | small=74 large=147
Fries medium | bk fries | 1 medium | 128 | 380 5 53 17 | small=89 large=163
Croissan'wich | croissanwich | 1 sandwich | 155 | 500 19 28 35
Hershey's Sundae Pie | | 1 pie | 79 | 310 3 32 19

# Wendy's | wendys, wendy's
Dave's Single | daves single | 1 burger | 258 | 590 30 39 34
Dave's Double | daves double | 1 burger | 344 | 860 50 40 54
Dave's Triple | daves triple | 1 burger | 429 | 1100 70 41 74
Baconator | | 1 burger | 302 | 950 57 37 63
Son of Baconator | | 1 burger | 210 | 650 34 35 40
Jr Bacon Cheeseburger | jbc | 1 burger | 167 | 380 20 25 23
Junior Cheeseburger | | 1 burger | 120 | 290 15 26 14
Spicy Chicken Sandwich | spicy chicken | 1 sandwich | 245 | 490 28 50 20
Classic Chicken Sandwich | | 1 sandwich | 245 | 490 28 49 21
Nuggets 10 piece | wendys nuggets | 10 pieces | 155 | 450 23 27 29 | piece=15.5
Spicy Nuggets 10 piece | spicy nuggets | 10 pieces | 155 | 470 23 25 31 | piece=15.5
Frosty small | frosty, chocolate frosty, vanilla frosty | 1 small | 227 | 350 9 56 9 | medium=340 large=454
Fries medium | wendys fries | 1 medium | 142 | 350 5 47 16 | small=88 large=170
Baked Potato with Sour Cream and Chives | wendys baked potato | 1 potato | 300 | 310 7 63 4
Chili small | wendys chili | 1 small | 227 | 250 17 23 9 | large=340
Apple Pecan Salad | | 1 salad | 350 | 560 36 34 30

# Chick-fil-A | chick fil a, chickfila, chick-fil-a, cfa, chicken fil a
Chicken Sandwich | original chicken sandwich, chick fil a sandwich, cfa sandwich | 1 sandwich | 183 | 420 29 41 18
Spicy Chicken Sandwich | spicy sandwich, spicy chicken sandwich | 1 sandwich | 183 | 450 28 42 19
Deluxe Chicken Sandwich | deluxe sandwich | 1 sandwich | 222 | 500 31 44 22
Spicy Deluxe Sandwich | spicy deluxe | 1 sandwich | 222 | 550 33 45 25
Grilled Chicken Sandwich | grilled sandwich | 1 sandwich | 207 | 390 28 44 12
Nuggets 8 count | nuggets, chick fil a nuggets, 8 count nuggets, 8 piece nuggets, 8 nuggets | 8 pieces | 113 | 250 27 11 11 | piece=14
Nuggets 12 count | 12 count nuggets, 12 piece nuggets, 12 nuggets | 12 pieces | 170 | 380 40 16 17
Grilled Nuggets 8 count | grilled nuggets, 8 count grilled nuggets | 8 pieces | 113 | 130 25 1 3 | piece=14
Grilled Nuggets 12 count | 12 count grilled nuggets | 12 pieces | 170 | 200 38 2 4.5
Chick-n-Strips 3 count | strips, chicken strips, chick n strips, 3 strips | 3 strips | 143 | 310 29 16 14 | strip=48
Chick-n-Strips 4 count | 4 strips | 4 strips | 190 | 410 39 22 19
Waffle Fries medium | waffle fries, chick fil a fries, fries, medium waffle fries | 1 medium | 125 | 420 5 45 24 | small=85 large=160
Mac and Cheese medium | chick fil a mac and cheese, mac and cheese | 1 medium | 227 | 450 20 29 29
Chicken Biscuit | chick fil a biscuit | 1 biscuit | 145 | 460 19 45 23
Chick-n-Minis 4 count | chick n minis, minis | 4 minis | 147 | 360 20 41 13
Hash Brown Scramble Burrito | hash brown scramble | 1 burrito | 250 | 700 34 50 40
Egg White Grill | | 1 sandwich | 172 | 300 27 31 8
Cobb Salad | chick fil a cobb salad | 1 salad with nuggets | 400 | 830 40 28 63
Market Salad | | 1 salad | 360 | 550 28 33 33
Cool Wrap | grilled cool wrap | 1 wrap | 225 | 660 42 32 43
Chick-fil-A Sauce | chick fil a sauce, cfa sauce | 1 packet | 28 | 140 0 6 13
Polynesian Sauce | polynesian | 1 packet | 28 | 110 0 13 6
Zesty Buffalo Sauce | | 1 packet | 28 | 25 0 1 2.5
Garden Herb Ranch | chick fil a ranch | 1 packet | 28 | 140 0 1 15
Frosted Lemonade | frosted lemonade | 1 small | 400 | 330 8 64 6
Lemonade medium | chick fil a lemonade | 1 medium | 590 | 300 0 79 0
Milkshake small | chick fil a milkshake, cookies and cream shake | 1 small | 400 | 590 13 89 21
Chocolate Chunk Cookie | chick fil a cookie | 1 cookie | 60 | 370 4 49 17
Icedream Cone | icedream | 1 cone | 140 | 180 5 31 4

# Raising Cane's | raising canes, canes, cane's
Chicken Finger | chicken fingers, canes chicken fingers, finger | 1 finger | 45 | 130 13 3 7 | finger=45
Box Combo | box combo, the box combo | 4 fingers, fries, toast, slaw, sauce | 640 | 1500 52 112 82
3 Finger Combo | 3 finger combo | 3 fingers, fries, toast, sauce | 520 | 1200 43 102 63
Caniac Combo | caniac | 6 fingers, fries, toast, slaw, 2 sauces | 900 | 2200 80 150 120
Cane's Sauce | canes sauce | 1 cup | 43 | 190 0 4 19
Crinkle Fries | canes fries | 1 serving | 130 | 390 5 50 19
Texas Toast | canes toast | 1 slice | 46 | 150 3 18 7
Coleslaw | canes coleslaw | 1 side | 100 | 150 1 11 10

# Popeyes | popeyes, popeye's
Chicken Sandwich | popeyes chicken sandwich | 1 sandwich | 200 | 700 28 50 42
Spicy Chicken Sandwich | | 1 sandwich | 200 | 700 28 50 42
Tenders 3 piece | popeyes tenders, chicken tenders | 3 pieces | 155 | 445 34 25 24
Chicken Breast | popeyes breast | 1 breast | 170 | 380 35 16 20
Chicken Thigh | | 1 thigh | 100 | 280 14 9 21
Chicken Leg | | 1 leg | 60 | 160 14 5 9
Cajun Fries regular | popeyes fries, cajun fries | 1 regular | 110 | 260 3 34 13
Red Beans and Rice regular | red beans and rice | 1 regular | 150 | 250 8 30 12
Biscuit | popeyes biscuit | 1 biscuit | 62 | 210 3 23 11
Mashed Potatoes with Gravy | | 1 regular | 140 | 110 2 18 4

# KFC | kentucky fried chicken
Original Recipe Breast | kfc breast | 1 breast | 160 | 390 39 11 21
Original Recipe Thigh | | 1 thigh | 126 | 280 19 8 19
Original Recipe Drumstick | kfc drumstick | 1 drumstick | 55 | 130 12 4 8
Extra Crispy Breast | | 1 breast | 165 | 530 35 18 35
Famous Bowl | kfc bowl, mashed potato bowl | 1 bowl | 400 | 720 26 79 34
Chicken Sandwich | kfc chicken sandwich | 1 sandwich | 230 | 650 34 49 35
Pot Pie | kfc pot pie | 1 pie | 400 | 720 22 60 41
Mashed Potatoes and Gravy | | 1 individual | 150 | 130 3 19 4.5
Mac and Cheese | | 1 individual | 135 | 170 6 18 8
Biscuit | kfc biscuit | 1 biscuit | 56 | 180 4 22 8

# Wingstop | wing stop
Classic Wings | wingstop wings, bone in wings | 1 wing | 36 | 90 7 0 6.5 | wing=36
Boneless Wings | wingstop boneless | 1 piece | 35 | 90 5 6 5 | piece=35
Cajun Fried Corn | | 1 side | 140 | 190 5 25 9
Seasoned Fries regular | wingstop fries | 1 regular | 170 | 520 7 65 26
Ranch | wingstop ranch | 1 dip | 92 | 320 1 3 34

# Sonic | sonic drive in
Sonic Cheeseburger | sonic burger | 1 burger | 220 | 640 29 46 37
Corn Dog | sonic corn dog | 1 corn dog | 85 | 200 6 22 10
Tots medium | sonic tots | 1 medium | 140 | 360 4 44 20
Popcorn Chicken | | 1 small | 120 | 380 16 26 24
Cherry Limeade medium | cherry limeade, limeade | 1 medium | 590 | 250 0 68 0 | small=414 large=900
Ocean Water medium | ocean water | 1 medium | 590 | 240 0 64 0
Oreo Blast medium | sonic blast | 1 medium | 450 | 980 14 125 46

# In-N-Out | in n out, in and out, innout
Double-Double | double double | 1 burger | 330 | 610 37 41 34
Double-Double Animal Style | double double animal style, animal style burger | 1 burger | 350 | 720 37 43 44
Cheeseburger | in n out cheeseburger | 1 burger | 268 | 430 20 41 21
Hamburger | | 1 burger | 243 | 360 16 40 15
Protein Style Double-Double | protein style, protein style burger | 1 burger | 300 | 520 33 11 39
3x3 | triple triple | 1 burger | 400 | 870 55 41 55
Fries | in n out fries | 1 order | 125 | 370 6 52 15
Animal Style Fries | animal fries | 1 order | 300 | 750 19 54 42
Shake | in n out shake | 1 shake | 425 | 590 9 76 29

# Five Guys | five guys, 5 guys
Cheeseburger | five guys cheeseburger | 1 burger | 303 | 980 47 40 55
Little Cheeseburger | | 1 burger | 210 | 610 27 39 32
Bacon Cheeseburger | | 1 burger | 320 | 1060 51 40 62
Fries regular | five guys fries | 1 regular | 411 | 953 15 131 41 | little=227 large=567
Cajun Fries regular | | 1 regular | 411 | 953 15 131 41
Milkshake | five guys shake | 1 shake | 450 | 670 14 80 32

# Jack in the Box | jack in the box, jack
Jumbo Jack | | 1 burger | 260 | 570 23 44 33
Sourdough Jack | | 1 burger | 240 | 710 32 36 49
Tacos | jack in the box tacos | 2 tacos | 180 | 340 12 30 20
Curly Fries medium | curly fries | 1 medium | 125 | 430 5 47 25
Egg Rolls | | 3 egg rolls | 180 | 430 13 46 22

# Arby's | arbys, arby's
Classic Roast Beef | arbys roast beef | 1 sandwich | 154 | 360 23 37 14
Beef 'n Cheddar | beef and cheddar, beef n cheddar | 1 sandwich | 195 | 450 23 45 20
Curly Fries medium | arbys curly fries | 1 medium | 128 | 550 7 65 29
Mozzarella Sticks | mozz sticks | 4 sticks | 137 | 440 18 40 23

# Whataburger | whataburger
Whataburger | whataburger burger | 1 burger | 316 | 590 29 62 25
Double Meat Whataburger | | 1 burger | 400 | 870 48 62 47
Honey Butter Chicken Biscuit | | 1 biscuit | 180 | 580 20 52 33

# Culver's | culvers, culver's
ButterBurger | butterburger, butter burger | 1 burger | 210 | 560 32 38 31
Cheese Curds regular | cheese curds | 1 regular | 165 | 600 25 35 40
Concrete Mixer | concrete mixer, frozen custard | 1 short | 400 | 700 14 80 36

# Shake Shack | shake shack
ShackBurger | shack burger | 1 burger | 220 | 500 29 26 30
Crinkle Cut Fries | shake shack fries | 1 order | 130 | 470 6 63 22

# Dairy Queen | dq, dairy queen
Blizzard medium | blizzard, oreo blizzard | 1 medium | 450 | 760 15 108 28 | small=340 large=600
Dipped Cone | | 1 medium | 220 | 490 8 60 24
Chicken Strip Basket | | 4 strips with fries, toast, gravy | 500 | 1200 50 100 60
`;
