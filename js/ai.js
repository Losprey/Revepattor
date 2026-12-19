// Mealnest — recipe photos and attribution

// Match both catalog ID and dish name so an edited or imported recipe cannot inherit an unrelated photo.
const DEFAULT_RECIPE_PHOTOS = {
  1: {"source": "https://commons.wikimedia.org/wiki/File:Spaghetti_aglio_e_olio_KB.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Bairuilong", "url": "images/recipes/1.webp", "name": "Špagety aglio e olio", "nameEn": "Spaghetti aglio e olio", "resized": true},
  2: {"source": "https://commons.wikimedia.org/wiki/File:Cream_of_Carrot_Soup_%284129540261%29_cropped.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Vegan Feast Catering", "url": "images/recipes/2.webp", "name": "Mrkvová polievka", "nameEn": "Creamy carrot soup", "resized": true},
  3: {"source": "https://commons.wikimedia.org/wiki/File:Chocolate_Fondant.jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "FotoosVanRobin from Netherlands", "url": "images/recipes/3.webp", "name": "Čokoládový fondant", "nameEn": "Chocolate fondant", "resized": true},
  4: {"source": "https://commons.wikimedia.org/wiki/File:Caesar_salad_(2).jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Geoff Peters from Vancouver, BC, Canada", "url": "images/recipes/4.webp", "name": "Cézar šalát", "nameEn": "Caesar salad", "resized": true},
  5: {"name": "Lievance s jahodami", "nameEn": "Pancakes with strawberries", "url": "images/recipes/5.jpg", "source": "https://www.pexels.com/photo/53483/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  6: {"source": "https://commons.wikimedia.org/wiki/File:Bryndzov%C3%A9_halu%C5%A1ky.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Matus Kacmar", "url": "images/recipes/6.webp", "name": "Bryndzové halušky", "nameEn": "Bryndza potato dumplings", "resized": true},
  7: {"source": "https://commons.wikimedia.org/wiki/File:Poulet_de_Bresse_%C3%A0_la_cr%C3%A8me_(Le_Caf%C3%A9_fran%C3%A7ais)_f%C3%A9vrier_2023.jpg", "author": "Benoît Prieur", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "name": "Kuracie prsia na smotane", "nameEn": "Chicken in cream sauce", "url": "images/recipes/7.webp", "resized": true},
  8: {"source": "https://commons.wikimedia.org/wiki/File:Vegetable_risotto.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Lara604", "url": "images/recipes/8.webp", "name": "Zeleninové rizoto", "nameEn": "Vegetable risotto", "resized": true},
  9: {"source": "https://commons.wikimedia.org/wiki/File:020260320_Sauerkraut_soup.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Auctor quaerendae", "url": "images/recipes/9.webp", "name": "Kapustnica", "nameEn": "Sauerkraut soup", "resized": true},
  10: {"source": "https://commons.wikimedia.org/wiki/File:Chicken_Soup_with_Carrot_and_Fresh_Coriander.jpg", "author": "Nayan j Nath", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Slepačí vývar", "nameEn": "Chicken broth", "url": "images/recipes/10.webp", "resized": true},
  11: {"source": "https://commons.wikimedia.org/wiki/File:02025_Salmon_in_butter_with_lemon.jpg", "author": "Marsilar", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Losos na bylinkovom masle", "nameEn": "Salmon with herb butter", "url": "images/recipes/11.webp", "resized": true},
  12: {"source": "https://commons.wikimedia.org/wiki/File:Goulash_hungarian.jpg", "author": "RitaE", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "name": "Hovädzí guláš", "nameEn": "Beef goulash", "url": "images/recipes/12.webp", "resized": true},
  13: {"name": "Vyprážaný syr", "nameEn": "Fried cheese", "url": "images/recipes/13.jpg", "source": "https://commons.wikimedia.org/wiki/File:SMAZENY_SYR_2020.jpg", "author": "GALAXY 2018 A7", "license": "CC0 1.0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/"},
  14: {"name": "Šalát Caprese", "nameEn": "Caprese salad", "url": "images/recipes/14.jpg", "source": "https://www.pexels.com/photo/34307857/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  15: {"source": "https://commons.wikimedia.org/wiki/File:Traditional_Czech_kol%C3%A1%C4%8De_in_Su%C5%A1ice.jpg", "author": "VictoriaRomarniuc", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Tvarohové koláče", "nameEn": "Cottage cheese pastries", "url": "images/recipes/15.webp", "resized": true},
  16: {"source": "https://commons.wikimedia.org/wiki/File:Hungarian_Honey_Cake_(M%C3%A9zes_kr%C3%A9mes).jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "octopusHat", "url": "images/recipes/16.webp", "name": "Medovník", "nameEn": "Honey cake", "resized": true},
  17: {"source": "https://commons.wikimedia.org/wiki/File:Brownies_with_chocolate_chunks.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0/", "author": "Rob Walker", "url": "images/recipes/17.webp", "name": "Brownies", "nameEn": "Brownies", "resized": true},
  18: {"name": "Domáci chlieb", "nameEn": "Homemade bread", "url": "images/recipes/18.jpg", "source": "https://www.pexels.com/photo/30895291/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  19: {"source": "https://commons.wikimedia.org/wiki/File:Pizza_Margherita_%E3%83%94%E3%82%B6%E3%83%BB%E3%83%9E%E3%83%AB%E3%82%B2%E3%83%AA%E3%83%BC%E3%82%BF.jpg", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0", "author": "ノボホショコロトソ", "url": "images/recipes/19.webp", "name": "Pizza Margherita", "nameEn": "Pizza Margherita", "resized": true},
  20: {"source": "https://commons.wikimedia.org/wiki/File:Senate_bean_soup,_United_States_Capitol_Visitor_Center,_April_2019.jpg", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "author": "Thomson200", "url": "images/recipes/20.webp", "name": "Fazuľová polievka", "nameEn": "Bean soup", "resized": true},
  21: {"source": "https://commons.wikimedia.org/wiki/File:Avocado_toast.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Pequeño mar", "url": "images/recipes/21.webp", "name": "Avokádový toast", "nameEn": "Avocado toast", "resized": true},
  22: {"source": "https://commons.wikimedia.org/wiki/File:Tropical_Fruit_%26_Nut_Smoothie_Bowl.jpg", "author": "Sannidhishetty", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Smoothie bowl", "nameEn": "Smoothie bowl", "url": "images/recipes/22.webp", "resized": true},
  23: {"source": "https://commons.wikimedia.org/wiki/File:Hot_chocolate_(3485595907).jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Dennis Wong from Hong Kong, Hong Kong", "url": "images/recipes/23.webp", "name": "Horúca čokoláda", "nameEn": "Hot chocolate", "resized": true},
  24: {"source": "https://commons.wikimedia.org/wiki/File:Holunderlimonade_und_espresso.jpg", "author": "Takeaway", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "name": "Bazová limonáda", "nameEn": "Elderflower lemonade", "url": "images/recipes/24.webp", "resized": true},
  25: {"name": "Pečené zemiaky s rozmarínom", "nameEn": "Roasted rosemary potatoes", "url": "images/recipes/25.jpg", "source": "https://www.pexels.com/photo/273825/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  26: {"source": "https://commons.wikimedia.org/wiki/File:Chickenbreast_and_Pea_Risotto_with_Lemon_and_Basil_(4356295826).jpg", "author": "Katrin Gilger", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "name": "Kuracie rizoto s hráškom", "nameEn": "Chicken risotto with peas", "url": "images/recipes/26.webp", "resized": true},
  27: {"name": "Špenátové rizoto s vajíčkom", "nameEn": "Spinach risotto with egg", "url": "images/recipes/27.webp", "generated": true},
  28: {"source": "https://commons.wikimedia.org/wiki/File:Liat_Portal_for_Foodie_Disorder_-_Homemade_chicken_lunch_with_roasted_vegetables_and_babaganoush.jpg", "author": "HaJunkiyada", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Pečené kuracie stehná so zeleninou", "nameEn": "Baked chicken thighs with vegetables", "url": "images/recipes/28.webp", "resized": true},
  29: {"source": "https://commons.wikimedia.org/wiki/File:Spaghetti_bolognese_(hozinja).jpg", "license": "CC BY 2.0", "licenseUrl": "", "author": "hozinja", "url": "images/recipes/29.webp", "name": "Špagety bolognese", "nameEn": "Spaghetti bolognese", "resized": true},
  30: {"source": "https://commons.wikimedia.org/wiki/File:Chicken_paprikash.jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "stu_spivack", "url": "images/recipes/30.webp", "name": "Kurací paprikáš", "nameEn": "Chicken paprikash", "resized": true},
  31: {"source": "https://www.flickr.com/photos/184594136@N08/52288070215", "author": "Alabama Extension", "license": "CC0 1.0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/", "url": "images/recipes/31.webp", "name": "Plnené papriky", "nameEn": "Stuffed bell peppers", "resized": true},
  32: {"name": "Lasagne", "nameEn": "Lasagna", "url": "images/recipes/32.jpg", "source": "https://www.pexels.com/photo/6046493/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  33: {"source": "https://commons.wikimedia.org/wiki/File:%D0%9C%D1%83%D1%81%D0%B0%D0%BA%D0%B0_%D1%81%D0%BE_%D0%BA%D0%BE%D0%BC%D0%BF%D0%B8%D1%80%D0%B8_%D0%B8_%D0%BC%D0%B5%D0%BB%D0%B5%D0%BD%D0%BE_%D0%BC%D0%B5%D1%81%D0%BE.jpg", "author": "Gordana Adzieva", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "name": "Zapekané zemiaky s mäsom", "nameEn": "Baked potatoes with meat", "url": "images/recipes/33.webp", "resized": true},
  34: {"source": "https://commons.wikimedia.org/wiki/File:Baked_Rice_Pudding.jpg", "author": "DuncanHarris", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "name": "Ryžový nákyp", "nameEn": "Rice pudding", "url": "images/recipes/34.webp", "resized": true},
  35: {"source": "https://commons.wikimedia.org/wiki/File:Butterfly_chicken_with_roasted_vegetables_-_Massachusetts.jpg", "author": "Daderot", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "name": "Pečené kura so zeleninou", "nameEn": "Roasted chicken with vegetables", "url": "images/recipes/35.webp", "resized": true},
  36: {"source": "https://commons.wikimedia.org/wiki/File:Homemade_Lentil_Soup_-_Lavash_2025-02-10.jpg", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "author": "Andy Li", "url": "images/recipes/36.webp", "name": "Šošovicová polievka", "nameEn": "Lentil soup", "resized": true},
  37: {"name": "Tekvicová polievka", "nameEn": "Pumpkin soup", "url": "images/recipes/37.jpg", "source": "https://www.pexels.com/photo/1277483/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  38: {"source": "https://commons.wikimedia.org/wiki/File:Broccoli_Soup.JPG", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "author": "ParentingPatch", "url": "images/recipes/38.webp", "name": "Brokolicová polievka", "nameEn": "Broccoli soup", "resized": true},
  39: {"source": "https://commons.wikimedia.org/wiki/File:Zucchini_soup.JPG", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Sb2s3", "url": "images/recipes/39.webp", "name": "Cuketová polievka", "nameEn": "Zucchini soup", "resized": true},
  40: {"name": "Gazpacho", "nameEn": "Gazpacho", "url": "images/recipes/40.jpg", "source": "https://www.pexels.com/photo/3832348/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  41: {"source": "https://commons.wikimedia.org/wiki/File:Greek_Salad_Choriatiki.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "https://www.flickr.com/photos/zone41/", "url": "images/recipes/41.webp", "name": "Grécky šalát", "nameEn": "Greek salad", "resized": true},
  42: {"source": "https://commons.wikimedia.org/wiki/File:IMG_of_salad.jpg", "author": "Avinash singh rawat", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Quinoa šalát s avokádom", "nameEn": "Quinoa salad with avocado", "url": "images/recipes/42.webp", "resized": true},
  43: {"source": "https://commons.wikimedia.org/wiki/File:Baked_Falafel_(37624379346).jpg", "author": "A Healthier Michigan from Detroit, United States", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "name": "Falafel pečený", "nameEn": "Baked falafel", "url": "images/recipes/43.webp", "resized": true},
  44: {"name": "Hummus", "nameEn": "Hummus", "url": "images/recipes/44.jpg", "source": "https://www.pexels.com/photo/17749740/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  45: {"source": "https://commons.wikimedia.org/wiki/File:Veggie%2BTuna_salad.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Ansh014", "url": "images/recipes/45.webp", "name": "Tuniakový šalát", "nameEn": "Tuna salad", "resized": true},
  46: {"source": "https://www.flickr.com/photos/95142644@N00/52048873599", "author": "Ruth and Dave", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0/", "name": "Pečená zelenina s fetou", "nameEn": "Roasted vegetables with feta", "url": "images/recipes/46.webp", "resized": true},
  47: {"source": "https://commons.wikimedia.org/wiki/File:Mediterranean_Chickpea_Soup_(34817152586).jpg", "author": "A Healthier Michigan from Detroit, United States", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "name": "Cícerová polievka", "nameEn": "Chickpea soup", "url": "images/recipes/47.webp", "resized": true},
  48: {"name": "Domáci burger", "nameEn": "Homemade burger", "url": "images/recipes/48.jpg", "source": "https://www.pexels.com/photo/7715715/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  49: {"source": "https://commons.wikimedia.org/wiki/File:Spinach_crepes_(3236762733).jpg", "author": "Karen and Brad Emerson", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "name": "Slané palacinky so špenátom", "nameEn": "Savory spinach pancakes", "url": "images/recipes/49.webp", "resized": true},
  50: {"source": "https://commons.wikimedia.org/wiki/File:Mushroom_Risotto_(4789415965).jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "Katrin Gilger", "url": "images/recipes/50.webp", "name": "Hubové rizoto", "nameEn": "Mushroom risotto", "resized": true},
  51: {"source": "https://commons.wikimedia.org/wiki/File:Corn_cream_soup.jpg", "author": "Fumikas Sagisavas", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "name": "Krémová kukuričná polievka", "nameEn": "Creamy corn soup", "url": "images/recipes/51.webp", "resized": true},
  52: {"source": "https://commons.wikimedia.org/wiki/File:Camembert_gratin%C3%A9.jpg", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "author": "Ludovic Péron", "url": "images/recipes/52.webp", "name": "Grilovaný hermelín", "nameEn": "Grilled hermelín cheese", "resized": true},
  53: {"source": "https://commons.wikimedia.org/wiki/File:Pork_steaks_(2751719889).jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "Dave Herholz from St. Louis, USA", "url": "images/recipes/53.webp", "name": "Bravčové steaky", "nameEn": "Pork steaks", "resized": true},
  54: {"source": "https://commons.wikimedia.org/wiki/File:Roasted_Sweet_Potato.jpg", "author": "Nizil Shah", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Pečené bataty", "nameEn": "Baked sweet potatoes", "url": "images/recipes/54.webp", "resized": true},
  55: {"name": "Jablkový závin", "nameEn": "Apple strudel", "url": "images/recipes/55.jpg", "source": "https://www.pexels.com/photo/8520760/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  56: {"source": "https://commons.wikimedia.org/wiki/File:Cinnamon_rolls_fully_baked.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "WhatamIdoing", "url": "images/recipes/56.webp", "name": "Škoricové rožteky", "nameEn": "Cinnamon rolls", "resized": true},
  57: {"source": "https://commons.wikimedia.org/wiki/File:Homemade_granola_(12272245254).jpg", "author": "Karen and Brad Emerson", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "name": "Domáca granola", "nameEn": "Homemade granola", "url": "images/recipes/57.webp", "resized": true},
  58: {"source": "https://commons.wikimedia.org/wiki/File:Tomates_farcies_v%C3%A9g%C3%A9tariennes.jpg", "author": "DocteurCosmos", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "name": "Plnené paradajky", "nameEn": "Stuffed tomatoes", "url": "images/recipes/58.webp", "resized": true},
  59: {"source": "https://commons.wikimedia.org/wiki/File:Grilled_Halloumi.jpg", "author": "Hmioannou", "license": "CC BY 3.0", "licenseUrl": "https://creativecommons.org/licenses/by/3.0", "name": "Syr na grile", "nameEn": "Grilled cheese", "url": "images/recipes/59.webp", "resized": true},
  60: {"source": "https://commons.wikimedia.org/wiki/File:Apfelkompott.jpg", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "author": "MarkusHagenlocher", "url": "images/recipes/60.webp", "name": "Jablkový kompót", "nameEn": "Apple compote", "resized": true},
  61: {"source": "https://commons.wikimedia.org/wiki/File:Kr%C3%A4uterbutter1.JPG", "author": "Kersti (talk) 15:31, 10 May 2014 (UTC)", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "name": "Bylinkové maslo", "nameEn": "Herb butter", "url": "images/recipes/61.webp", "resized": true},
  62: {"source": "https://commons.wikimedia.org/wiki/File:Beetroot,_spinach,_rocket,_goat_cheese_and_pumpkin_seeds_salad.jpg", "author": "Chris Olszewski", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Pečená cvikla s kozím syrom", "nameEn": "Roasted beetroot with goat cheese", "url": "images/recipes/62.webp", "resized": true},
  63: {"source": "https://www.flickr.com/photos/65695019@N07/53990882968", "author": "Bernard DUPONT", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0/", "name": "Šalát s grilovaným kuracím", "nameEn": "Grilled chicken salad", "url": "images/recipes/63.webp", "resized": true},
  64: {"name": "Domáce hranolky", "nameEn": "Homemade fries", "url": "images/recipes/64.jpg", "source": "https://www.pexels.com/photo/3926126/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  65: {"source": "https://commons.wikimedia.org/wiki/File:Mousse_au_Chocolat_in_Glas.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/", "author": "Burkhard Mücke", "url": "images/recipes/65.webp", "name": "Čokoládová pena", "nameEn": "Chocolate mousse", "resized": true},
  66: {"source": "https://commons.wikimedia.org/wiki/File:Homemade_apple_pur%C3%A9e.JPG", "author": "Lenka Zimkova", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Jablková presnidávka", "nameEn": "Apple puree", "url": "images/recipes/66.webp", "resized": true},
  67: {"name": "Mrkvové pyré", "nameEn": "Carrot puree", "url": "images/recipes/67.webp", "generated": true},
  68: {"source": "https://commons.wikimedia.org/wiki/File:Mashedpumpkin.jpg", "author": "Tim1965", "license": "Public domain", "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/", "name": "Tekvicové pyré", "nameEn": "Pumpkin puree", "url": "images/recipes/68.webp", "resized": true},
  69: {"source": "https://commons.wikimedia.org/wiki/File:Whole_Foods_mashed_sweet_potatoes_-_November_2023_-_Sarah_Stierch.jpg", "author": "Missvain", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0", "name": "Batatové pyré", "nameEn": "Sweet potato puree", "url": "images/recipes/69.webp", "resized": true},
  70: {"source": "https://commons.wikimedia.org/wiki/File:Mashed_banana_in_a_bowl_%2815279725312%29.jpg", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "author": "Personal Creations", "url": "images/recipes/70.webp", "name": "Banánové pyré", "nameEn": "Banana puree", "resized": true},
  71: {"name": "Zeleninová zmes (mrkva, zemiak, hrášok)", "nameEn": "Mixed vegetable puree", "url": "images/recipes/71.webp", "generated": true},
  72: {"name": "Kuracie pyré so zeleninou", "nameEn": "Chicken and vegetable puree", "url": "images/recipes/72.webp", "generated": true},
  73: {"source": "https://commons.wikimedia.org/wiki/File:Banana_Pancakes_Pk021.jpg", "author": "PallaviKhale", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Banánové lievance (deti 1r+)", "nameEn": "Banana pancakes (toddler)", "url": "images/recipes/73.webp", "resized": true},
  74: {"source": "https://commons.wikimedia.org/wiki/File:Hutspot_in_pan.JPG", "author": "Ellywa", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "name": "Zemiaková kaša s mrkvou", "nameEn": "Mashed potatoes with carrot", "url": "images/recipes/74.webp", "resized": true},
  75: {"source": "https://commons.wikimedia.org/wiki/File:Peas_and_carrots_(19675818713).jpg", "author": "terri_bateman", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "name": "Dusená mrkva s hráškom", "nameEn": "Steamed carrots with peas", "url": "images/recipes/75.webp", "resized": true},
  76: {"name": "Kuracie fašírky v pare", "nameEn": "Steamed chicken patties", "url": "images/recipes/76.webp", "generated": true},
  77: {"source": "https://commons.wikimedia.org/wiki/File:Ziebelesk%C3%A4s_Schederndorf.jpg", "author": "Benreis", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Tvarohová nátierka", "nameEn": "Cottage cheese spread", "url": "images/recipes/77.webp", "resized": true},
  78: {"source": "https://commons.wikimedia.org/wiki/File:Pasta_rigatoni.jpg", "author": "Kagor at the Ukrainian language Wikipedia", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/", "name": "Cestoviny s jemnou omáčkou", "nameEn": "Pasta with mild sauce", "url": "images/recipes/78.webp", "resized": true},
  79: {"source": "https://commons.wikimedia.org/wiki/File:Blueberries,_bananas,_sour_cream_and_cottage_cheese.jpg", "author": "Alex Indigo from Toronto, Canada", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "name": "Tvarohový dezert s ovocím", "nameEn": "Cottage cheese dessert", "url": "images/recipes/79.webp", "resized": true},
  80: {"source": "https://commons.wikimedia.org/wiki/File:Fishfinger1.jpg", "author": "Superbass", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "name": "Rybie prsty domáce", "nameEn": "Homemade fish sticks", "url": "images/recipes/80.webp", "resized": true},
  81: {"source": "https://commons.wikimedia.org/wiki/File:Some_chicken_nuggets.jpg", "author": "K1234567890y", "license": "CC0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/deed.en", "name": "Pečené kuracie nugetky", "nameEn": "Baked chicken nuggets", "url": "images/recipes/81.webp", "resized": true},
  82: {"source": "https://commons.wikimedia.org/wiki/File:Broccoli_and_cheese.jpg", "author": "Renee Comet, National Cancer Institute", "license": "Public domain", "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/", "name": "Brokolica v pare so syrom", "nameEn": "Steamed broccoli with cheese", "url": "images/recipes/82.webp", "resized": true},
  83: {"source": "https://commons.wikimedia.org/wiki/File:Baked_macaroni_and_cheese_1.jpg", "author": "Martin", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "name": "Zapekané cestoviny so syrom", "nameEn": "Baked mac and cheese", "url": "images/recipes/83.webp", "resized": true},
  84: {"source": "https://commons.wikimedia.org/wiki/File:Mini_Pizza.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Hiba Umair", "url": "images/recipes/84.webp", "name": "Mini pizza", "nameEn": "Mini pizza", "resized": true},
  85: {"source": "https://commons.wikimedia.org/wiki/File:Egg_dip_or_egg_sandwich_spread.jpg", "author": "Siddb6", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Vajíčková nátierka", "nameEn": "Egg spread", "url": "images/recipes/85.webp", "resized": true},
  86: {"source": "https://commons.wikimedia.org/wiki/File:Griessbrei.jpg", "author": "© Alice Wiegand", "license": "CC BY-SA 3.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0", "name": "Krupicová kaša s ovocím", "nameEn": "Semolina pudding", "url": "images/recipes/86.webp", "resized": true},
  87: {"source": "https://commons.wikimedia.org/wiki/File:Banana_blueberry_oatmeal.jpg", "author": "Shisma", "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0", "name": "Ovsená kaša s ovocím", "nameEn": "Oatmeal with fruit", "url": "images/recipes/87.webp", "resized": true},
  88: {"name": "Jogurt s ovocím", "nameEn": "Yogurt with fruit", "url": "images/recipes/88.jpg", "source": "https://www.pexels.com/photo/4397236/", "license": "Pexels License", "licenseUrl": "https://www.pexels.com/license/"},
  89: {"source": "https://www.flickr.com/photos/36749444@N06/52617988966", "author": "Kanesue", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0/", "url": "images/recipes/89.webp", "name": "Zelené smoothie", "nameEn": "Green smoothie", "resized": true},
  90: {"name": "Hruškové pyré", "nameEn": "Pear puree", "url": "images/recipes/90.webp", "generated": true},
  91: {"name": "Brokolicové pyré", "nameEn": "Broccoli puree", "url": "images/recipes/91.webp", "generated": true},
  92: {"name": "Cuketové pyré", "nameEn": "Zucchini puree", "url": "images/recipes/92.webp", "generated": true},
  93: {"name": "Slivkové pyré", "nameEn": "Plum puree", "url": "images/recipes/93.jpg", "source": "https://commons.wikimedia.org/wiki/File:%D0%A1%D0%BB%D0%B8%D0%B2%D0%BE%D0%B2%D0%BE%D0%B5_%D0%BF%D1%8E%D1%80%D0%B5_01.jpg", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "author": "Anastasiya Lvova"},
  94: {"source": "https://commons.wikimedia.org/wiki/File:Mashed_Cauliflower-628.jpg", "author": "DC Central Kitchen", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "name": "Karfiolové pyré", "nameEn": "Cauliflower puree", "url": "images/recipes/94.webp", "resized": true},
  95: {"name": "Hokkaido tekvicové pyré", "nameEn": "Hokkaido pumpkin puree", "url": "images/recipes/95.jpg", "source": "https://commons.wikimedia.org/wiki/File:Pumpkin_Puree_Drained_(4107746280).jpg", "license": "CC BY-SA 2.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0", "author": "Veganbaking.net"},
  96: {"name": "Kuracie pyré s mrkvou", "nameEn": "Chicken puree with carrots", "url": "images/recipes/96.webp", "generated": true},
  97: {"name": "Lososové pyré s batatom", "nameEn": "Salmon puree with sweet potato", "url": "images/recipes/97.webp", "generated": true},
  98: {"name": "Hovädzie pyré s tekvicou", "nameEn": "Beef puree with pumpkin", "url": "images/recipes/98.webp", "generated": true},
  99: {"name": "Ryžová kaša s mrkvou a hovädzím", "nameEn": "Rice porridge with carrot and beef", "url": "images/recipes/99.webp", "generated": true},
  100: {"name": "Hrachová kaša s morčacím", "nameEn": "Pea porridge with turkey", "url": "images/recipes/100.webp", "generated": true},
  101: {"source": "https://commons.wikimedia.org/wiki/File:Sopa_de_Quinoa.jpg", "author": "Robert Luna", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "name": "Zeleninová polievka s quinoou", "nameEn": "Vegetable soup with quinoa", "url": "images/recipes/101.webp", "resized": true},
  102: {"source": "https://commons.wikimedia.org/wiki/File:Nugget_Sayur.jpg", "author": "Titi Hidayanti", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0", "name": "Domáce zeleninové nugetky", "nameEn": "Homemade veggie nuggets", "url": "images/recipes/102.webp", "resized": true},
};

function normalizeDishPhotoName(name) {
  return typeof name === 'string'
    ? name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
    : '';
}

const CATALOG_PHOTOS_BY_NAME = new Map();
for (const photo of Object.values(DEFAULT_RECIPE_PHOTOS)) {
  if (photo.generated) continue;
  for (const name of [photo.name, photo.nameEn]) {
    const key = normalizeDishPhotoName(name);
    if (!key) continue;
    if (!CATALOG_PHOTOS_BY_NAME.has(key)) CATALOG_PHOTOS_BY_NAME.set(key, photo);
    else if (CATALOG_PHOTOS_BY_NAME.get(key) !== photo) CATALOG_PHOTOS_BY_NAME.set(key, null);
  }
}

function catalogPhoto(recipe) {
  const photo = DEFAULT_RECIPE_PHOTOS[recipe.id];
  // Retain legacy image metadata for existing credits, but only offer real photos.
  if (photo?.name === recipe.name) return photo.generated ? null : photo;
  // Bundled and imported recipes retain their existing photo rules.
  if (recipe.source || !(Number(recipe.id) > 102)) return null;
  return CATALOG_PHOTOS_BY_NAME.get(normalizeDishPhotoName(recipe.name)) || null;
}

function getRecipeImageSource(recipe) {
  if (recipe.imageData) return recipe.imageData;
  if (recipe.image && !recipe.image.includes('placehold.co')) return recipe.image;
  return catalogPhoto(recipe)?.url || '';
}

function renderRecipeAIBadge(recipe, image) {
  if (!recipe || !image) return '';
  const photo = catalogPhoto(recipe);
  return photo?.generated && photo.url === image
    ? `<span class="recipe-ai-badge">${t('Vygenerované AI', 'AI-generated')}</span>` : '';
}

function renderRecipeImageCredit(recipe, image) {
  const photo = catalogPhoto(recipe);
  if (!photo || photo.url !== image) return '';
  if (photo.generated) return renderRecipeAIBadge(recipe, image);
  if (!photo.source) {
    const id = photo.url.match(/\/photos\/(\d+)\//)[1];
    return `<a href="https://www.pexels.com/photo/${id}/" target="_blank" rel="noopener noreferrer">Pexels</a>`;
  }
  const source = photo.source.startsWith('https://www.pexels.com/') ? 'Pexels' :
    photo.source.startsWith('https://www.flickr.com/') ? 'Flickr' : 'Wikimedia Commons';
  const credit = photo.author ? photo.author + ' · ' + source : source;
  const license = photo.licenseUrl
    ? `<a href="${escAttr(photo.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(photo.license)}</a>`
    : esc(photo.license);
  const resized = photo.resized ? ' · ' + t('zmenšená fotka', 'photo resized') : '';
  return `<a href="${escAttr(photo.source)}" target="_blank" rel="noopener noreferrer">${esc(credit)}</a> · ${license}${resized}`;
}

function refreshRecipeImages() {
  render();
  renderDashboard();
  showTipOfDay();
  showToast(t('Obrázky boli obnovené', 'Images refreshed'), 'success');
}
