# Basics

[← Back to contents](00%20Contents.md)

## Difficulty

- Easy Difficulty; 50% reduced global enemy spawns.; 50% less enemy health and damage.; 25% more loot in all containers.
- Normal Difficulty; No modifiers.; The standard difficulty for this modpack.
- Hard Difficulty; Rebalanced, harder enemies in all districts.; Loot in containers reduced by 50%.; Death will reduce your max health from unique foods, requiring you to eat them again.; More frequent, buffed and longer horde waves.

Vanilla mob damage: Easy = min(D, D÷2+1), Normal = D, Hard = 1.5×D.
Container loot amounts: Easy ×1.25, Hard ×0.5 (at least 1), from `kubejs/server_scripts/functions/loot_difficulty.js`. Gear worn by horde mobs never drops.

## Hordes

- The infection mutates... Your survival timeline has permanently advanced by 15 days!
- 20 mobs per wave, lasts 10000 ticks, a wave every 2000 ticks, starts at 12000, every 15 days

As days pass, hordes switch to stronger spawn tables:

| Dimension | Difficulty | From day | Mobs (weight) |
|---|---|---|---|
| Abyss hordes | Easy/Normal | 209 | Infected Human(10), Infected Scientist(10), Plagued(5), Lacerator(5), Bioblob(5) |
| Abyss hordes | Easy/Normal | 224 | Infected Human(10), Infected Scientist(10), Plagued(5), Lacerator(5), Bioblob(5), Knight(5), Griefer(5) |
| Abyss hordes | Easy/Normal | 239 | Phayres(5), Plagued(5), Lacerator(5), Knight(5), Griefer(5), Braiomil(5), Leaper(5) |
| Abyss hordes | Easy/Normal | 249 | Phayres(5), Plagued(5), Lacerator(5), Knight(5), Braiomil(5), Leaper(5), Slasher(5), Spitter(5), Howler(5), Stalker(5) |
| Abyss hordes | Easy/Normal | 269 | Phayres(5), Knight(5), Griefer(5), Braiomil(5), Leaper(5), Spitter(5), Howler(5), Stalker(5), Brute(5), Volatile(5) |
| Abyss hordes | Easy/Normal | 279 | Phayres(5), Knight(5), Griefer(5), Braiomil(5), Leaper(5), Spitter(5), Howler(5), Stalker(5), Brute(5), Volatile(5) |
| Abyss hordes | Easy/Normal | 299 | Phayres(5), Leaper(5), Howler(5), Stalker(5), Brute(5), Volatile(5), Gorgon(5), Inebriater(5) |
| Abyss hordes | Easy/Normal | 329 | Phayres(5), Leaper(5), Howler(5), Stalker(5), Brute(5), Gorgon(5), Inebriater(5), Conductor(5), Protector(5), Nuckelavee(5) |
| Abyss hordes | Easy/Normal | 359 | Phayres(5), Leaper(5), Howler(5), Stalker(5), Brute(5), Inebriater(5), Conductor(5), Protector(5), Nuckelavee(5) |
| Abyss hordes | Easy/Normal | 389 | Phayres(5), Leaper(5), Stalker(5), Brute(5), Protector(5), Scamper(5), Specter(5) |
| Abyss hordes | Easy/Normal | 419 | Phayres(5), Leaper(5), Stalker(5), Brute(5), Protector(5), Scamper(5), Specter(5), Gastgeber(5) |
| Abyss hordes | Easy/Normal | 449 | Phayres(5), Brute(5), Protector(5), Scamper(5), Specter(5), Gastgeber(5), Wendigo(5), Brotkatze(5) |
| Abyss hordes | Easy/Normal | 499 | Phayres(5), Protector(5), Scamper(5), Specter(5), Gastgeber(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Hollenhund(5) |
| Abyss hordes | Hard | 209 | Phayres(5), Plagued(5), Lacerator(5), Knight(5), Braiomil(5), Leaper(5), Slasher(5), Spitter(5), Howler(5), Stalker(5) |
| Abyss hordes | Hard | 219 | Phayres(5), Knight(5), Griefer(5), Braiomil(5), Leaper(5), Spitter(5), Howler(5), Stalker(5), Brute(5), Volatile(5) |
| Abyss hordes | Hard | 239 | Phayres(5), Knight(5), Griefer(5), Braiomil(5), Leaper(5), Spitter(5), Howler(5), Stalker(5), Brute(5), Volatile(5) |
| Abyss hordes | Hard | 249 | Phayres(5), Leaper(5), Howler(5), Stalker(5), Brute(5), Volatile(5), Gorgon(5), Inebriater(5) |
| Abyss hordes | Hard | 269 | Phayres(5), Leaper(5), Howler(5), Stalker(5), Brute(5), Gorgon(5), Inebriater(5), Conductor(5), Protector(5), Nuckelavee(5) |
| Abyss hordes | Hard | 299 | Phayres(5), Leaper(5), Howler(5), Stalker(5), Brute(5), Inebriater(5), Conductor(5), Protector(5), Nuckelavee(5) |
| Abyss hordes | Hard | 329 | Phayres(5), Leaper(5), Stalker(5), Brute(5), Protector(5), Scamper(5), Specter(5) |
| Abyss hordes | Hard | 359 | Phayres(5), Leaper(5), Stalker(5), Brute(5), Protector(5), Scamper(5), Specter(5), Gastgeber(5) |
| Abyss hordes | Hard | 389 | Phayres(5), Brute(5), Protector(5), Scamper(5), Specter(5), Gastgeber(5), Wendigo(5), Brotkatze(5) |
| Abyss hordes | Hard | 449 | Phayres(5), Protector(5), Scamper(5), Specter(5), Gastgeber(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Hollenhund(5) |
| Abyss hordes | Hard | 499 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Hollenhund(5), Sieger(5) |
| Abyss hordes | Hard | 599 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), spore:hinden(5) |
| Abyss hordes | Hard | 699 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Stahlmorder(5) |
| Abyss hordes | Hard | 799 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Hohlfresser(5) |
| Abyss hordes | Hard | 899 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Grakensenker(5) |
| Abyss hordes | Hard | 999 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Leviathan(5) |
| Abyss hordes | Hard | 1099 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Verfalldrache(5) |
| Abyss hordes | Hard | 1299 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Sieger(5), Stahlmorder(5) |
| Abyss hordes | Hard | 1499 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Hohlfresser(5), Grakensenker(5) |
| Abyss hordes | Hard | 1699 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Hollenhund(5), Verfalldrache(5), Leviathan(5) |
| Abyss hordes | Hard | 1999 | Phayres(5), Wendigo(5), Brotkatze(5), Groberfub(5), Ogre(5), Hollenhund(5), Verfalldrache(2), Leviathan(2), Hohlfresser(2), Grakensenker(2), Sieger(2), Stahlmorder(2) |
| Overworld hordes | Easy/Normal | 0 | Zombie(30), Infected Police(5) |
| Overworld hordes | Easy/Normal | 14 | Zombie(30), Infected Police(5) |
| Overworld hordes | Easy/Normal | 29 | Zombie(30), Infected Police(5), The Wheezer(5) |
| Overworld hordes | Easy/Normal | 44 | Zombie(25), The Bomber(5), The Wheezer(5), The Hunter(5) |
| Overworld hordes | Easy/Normal | 59 | Zombie(25), Sucker(5), The Wheezer(5), The Hunter(5) |
| Overworld hordes | Easy/Normal | 74 | Zombie(25), Sucker(5), The Moonflower(5), The Hunter(3) |
| Overworld hordes | Easy/Normal | 89 | Zombie(25), Sucker(5), The Moonflower(5), The Pregnant(3) |
| Overworld hordes | Easy/Normal | 104 | Zombie(25), Sucker(5), The Glitter(5), The Pregnant(3) |
| Overworld hordes | Easy/Normal | 119 | Zombie(25), Sucker(5), Inflated(5), The Glitter(5), The Pregnant(3) |
| Overworld hordes | Easy/Normal | 134 | Zombie(25), Inflated(5), The Glitter(5), The Pregnant(3), The Bigger Suck(2) |
| Overworld hordes | Easy/Normal | 149 | Infected Military(25), Inflated(5), The Glitter(5), The Pregnant(3), The Bigger Suck(3) |
| Overworld hordes | Easy/Normal | 164 | Infected Military(25), Revived(3), Inflated(5), Goon(5), The Bigger Suck(5) |
| Overworld hordes | Easy/Normal | 179 | Infected Military(25), The Bigger Suck(5), Inflated(5), Goon(5), Demolisher(3) |
| Overworld hordes | Easy/Normal | 209 | Infected Military(25), The Bigger Suck(5), Inflated(5), Goon(5), Zero Patient(2) |
| Overworld hordes | Easy/Normal | 254 | Infected Military(25), The Bigger Suck(5), Inflated(5), The Clogger(2) |
| Overworld hordes | Easy/Normal | 299 | Infected Military(25), The Bigger Suck(5), Inflated(5), The Clogger(1), Zero Patient(1), Rat King(1) |
| Overworld hordes | Easy/Normal | 344 | Infected Military(25), The Bigger Suck(5), Inflated(5), The Clogger(1), Zero Patient(1), Rat King(1), The Heavy(1) |
| Overworld hordes | Easy/Normal | 404 | Infected Military(25), The Bigger Suck(5), Inflated(5), The Clogger(3), Zero Patient(3), Rat King(3), The Heavy(3) |
| Overworld hordes | Hard | 0 | Zombie(25), Infected Police(5), The Wheezer(5), The Hunter(5) |
| Overworld hordes | Hard | 14 | Zombie(25), Infected Police(5), The Wheezer(5), The Hunter(5) |
| Overworld hordes | Hard | 29 | Zombie(25), The Wheezer(5), The Hunter(5), The Bomber(5) |
| Overworld hordes | Hard | 44 | The Hunter(5), The Moonflower(5), The Wheezer(5), The Rod(5), The Bomber(5) |
| Overworld hordes | Hard | 59 | The Hunter(15), The Moonflower(15), The Wheezer(5), The Rod(5), The Bomber(5) |
| Overworld hordes | Hard | 74 | The Hunter(15), The Moonflower(15), The Wheezer(5), Boomer(5), Clicker(5) |
| Overworld hordes | Hard | 89 | The Hunter(15), The Moonflower(15), The Wheezer(5), The Skeeper(5), The Swarmer(5) |
| Overworld hordes | Hard | 104 | The Hunter(15), The Moonflower(15), The Skeeper(5), The Swarmer(5), The Pregnant(5) |
| Overworld hordes | Hard | 119 | The Hunter(15), The Moonflower(15), The Skeeper(5), The Swarmer(5), The Pregnant(5), The Glitter(5) |
| Overworld hordes | Hard | 134 | The Hunter(15), The Moonflower(15), Sucker(10), The Skeeper(5), The Pregnant(5), The Glitter(5) |
| Overworld hordes | Hard | 149 | The Hunter(15), The Glitter(10), The Bigger Suck(10), The Skeeper(5), The Pregnant(5) |
| Overworld hordes | Hard | 164 | The Hunter(15), The Glitter(10), The Bigger Suck(10), Infected Military(5), The Skeeper(5), The Pregnant(5) |
| Overworld hordes | Hard | 179 | The Hunter(15), The Glitter(10), The Bigger Suck(10), Infected Military(5), The Digger(5), The Pregnant(5) |
| Overworld hordes | Hard | 209 | The Glitter(15), The Bigger Suck(10), Infected Military(5), The Digger(5), The Face(5) |
| Overworld hordes | Hard | 254 | The Glitter(15), The Bigger Suck(10), Night Hunter(5), Infected Juggernaut(5), The Digger(5), The Face(5) |
| Overworld hordes | Hard | 299 | The Glitter(15), The Bigger Suck(10), Night Hunter(5), Infected Juggernaut(5), The Spectre(5), The Digger(5), The Face(5) |
| Overworld hordes | Hard | 344 | The Glitter(15), The Bigger Suck(10), Night Hunter(5), Infected Juggernaut(5), The Spectre(5), The Digger(5), The Face(5), Demolisher(3), Zero Patient(3) |
| Overworld hordes | Hard | 404 | The Glitter(15), The Bigger Suck(10), Night Hunter(5), Infected Juggernaut(5), The Spectre(5), The Digger(5), The Face(5), The Clogger(3), The Heavy(3) |
| Overworld hordes | Hard | 479 | The Glitter(15), The Bigger Suck(10), undead_revamp2:night_hunter(5), Infected Juggernaut(5), The Spectre(5), The Digger(5), The Face(5), The Clogger(3), The Heavy(3), Demolisher(3), Zero Patient(3), Rat King(3) |
| Overworld hordes | Hard | 524 | The Glitter(15), The Bigger Suck(10), The Wheezer(5), Night Hunter(5), Infected Juggernaut(5), The Spectre(5), The Digger(5), The Face(5), The Clogger(3), The Heavy(3), Demolisher(3), Zero Patient(3), Rat King(3) |
| Overworld hordes | Hard | 599 | The Glitter(15), The Bigger Suck(10), The Wheezer(5), Night Hunter(5), Infected Juggernaut(5), The Spectre(5), The Digger(5), The Face(5), The Clogger(3), The Heavy(3), Demolisher(3), Zero Patient(3), Rat King(3) |
| Overworld hordes | Hard | 799 | The Glitter(15), The Bigger Suck(10), The Wheezer(5), Night Hunter(5), Infected Juggernaut(5), The Spectre(5), The Digger(5), The Face(5), The Clogger(5), The Heavy(5), The Great Visage(5) |

## Haunted buildings

- You cannot loot chests until you've defeated the horde!
- The horde has been defeated!
- You've entered a horde building!
- The horde seems to be lessening...

Which buildings are haunted and what spawns there is listed under each building in "Map and buildings".

## Infection

- Cures infection: [Golden Apple](Items/07%20Food%20and%20medical.md#k-minecraft-golden-apple), [Enchanted Golden Apple](Items/07%20Food%20and%20medical.md#k-minecraft-enchanted-golden-apple)
- Immunity items: [Enchanted Golden Apple](Items/07%20Food%20and%20medical.md#k-minecraft-enchanted-golden-apple), [Golden Apple](Items/07%20Food%20and%20medical.md#k-minecraft-golden-apple)
- Mobs killed by the infected turn into: Pig → Zig 5%, Sheep → Zheep 5%, Cat → Zat 5%, Wolf → Zolf 5%, minecraft:chick → Zhick 5%, Cow → Zow 5%, Llama → Zlama 5%, Horse → Zorse 5%, Dolphin → Zolphin 5%, Bear → Zear 5%, Polar Bear → Zear 5%

## Radiation and hazards

- Shielding: tagged blocks / items absorb radiation (`#deceasedcraft:radioactive/protection` 100%, `#deceasedcraft:radioactive/protection_2` 75%), others 1%; dose applied every 20 ticks, max 5000.0, decays 10.0/tick

| Dose | Effect |
|---|---|
| 500.0–5000.0 | client_fx fxId=nausea, intensity=0.25, durationTicks=100, duration=100 |
| 1000.0–1500.0 | damage damageType=deceasedcraft:radiation_damage_type, scaleAmount={'type': 'constant', 'value': 1.0}, amount=1 |
| 1500.0–2000.0 | damage damageType=deceasedcraft:radiation_damage_type, scaleAmount={'type': 'constant', 'value': 1.0}, amount=2 |
| 2000.0–2500.0 | damage damageType=deceasedcraft:radiation_damage_type, scaleAmount={'type': 'constant', 'value': 1.0}, amount=4 |
| 2500.0–3000.0 | damage damageType=deceasedcraft:radiation_damage_type, scaleAmount={'type': 'constant', 'value': 2.0}, amount=6 |
| 3000.0–5000.0 | damage damageType=deceasedcraft:radiation_damage_type, scaleAmount={'type': 'constant', 'value': 2.0}, amount=12 |

Radiation sources: The Clogger, The Heavy, Demolisher, Zero Patient, Rat King, The Face（intensity 30.0，up to 8 blocks）, Infected Hazmat, Inflated, The Rabidus, The Digger, Guardian, Goon, Revived（intensity 10.0，up to 6 blocks）, Infected Juggernaut, Night Hunter, Faceless, Divided, Ram, The Spectre, The Bigger Suck, Fetus, Explosive Infected（intensity 20.0，up to 6 blocks）, （intensity 10.0，up to 12 blocks）, `{'item': 'undergarden:depthrock_utherium_ore'}`（intensity 10.0，up to 12 blocks）, Item（intensity 10.0，up to 12 blocks）, （intensity 10.0，up to 12 blocks）, `{'item': 'undergarden:shiverstone_utherium_ore'}`（intensity 10.0，up to 12 blocks）, Item（intensity 10.0，up to 12 blocks）, `{'item': 'undergarden:utheric_shard'}`（intensity 40.0，up to 12 blocks）, Item（intensity 40.0，up to 12 blocks）, （intensity 3240.0，up to 12 blocks）, `{'item': 'undergarden:utherium_block'}`（intensity 3240.0，up to 12 blocks）, Item（intensity 3240.0，up to 12 blocks）, `{'item': 'undergarden:utherium_crystal'}`（intensity 360.0，up to 12 blocks）, Item（intensity 360.0，up to 12 blocks）, `deceasedcraft:multi_nuclearpowerplant/multi_nuclearpowerplant_36`（intensity 5000.0，up to 112 blocks）, （intensity 600.0，up to 12 blocks）, `{'item': 'bigreactors:blutonium_block'}`（intensity 600.0，up to 10 blocks）, Item（intensity 600.0，up to 10 blocks）, `{'item': 'bigreactors:blutonium_ingot'}`, `{'item': 'bigreactors:blutonium_dust'}`（intensity 60.0，up to 10 blocks）, Item（intensity 60.0，up to 10 blocks）, （intensity 200.0，up to 12 blocks）, `{'item': 'bigreactors:cyanite_block'}`（intensity 200.0，up to 12 blocks）, Item（intensity 200.0，up to 12 blocks）, `{'item': 'bigreactors:cyanite_ingot'}`, `{'item': 'bigreactors:cyanite_dust'}`（intensity 20.0，up to 12 blocks）, Item（intensity 20.0，up to 12 blocks）, （intensity 600.0，up to 24 blocks）, `{'item': 'bigreactors:reinforced_reactorfuelrod'}`（intensity 600.0，up to 24 blocks）, Item（intensity 600.0，up to 24 blocks）, （intensity 1200.0，up to 12 blocks）, `{'item': 'bigreactors:inanite_block'}`（intensity 1200.0，up to 12 blocks）, Item（intensity 1200.0，up to 12 blocks）, `{'item': 'bigreactors:inanite_ingot'}`, `{'item': 'bigreactors:inanite_dust'}`（intensity 120.0，up to 12 blocks）, Item（intensity 120.0，up to 12 blocks）, （intensity 1400.0，up to 12 blocks）, `{'item': 'bigreactors:insanite_block'}`（intensity 1400.0，up to 12 blocks）, Item（intensity 1400.0，up to 12 blocks）, `{'item': 'bigreactors:insanite_ingot'}`, `{'item': 'bigreactors:insanite_dust'}`, `{'item': 'bigreactors:insanite_block'}`（intensity 140.0，up to 12 blocks）, Item（intensity 140.0，up to 12 blocks）, （intensity 800.0，up to 12 blocks）, `{'item': 'bigreactors:ludicrite_block'}`（intensity 800.0，up to 12 blocks）, Item（intensity 800.0，up to 12 blocks）, `{'item': 'bigreactors:ludicrite_ingot'}`, `{'item': 'bigreactors:ludicrite_dust'}`（intensity 80.0，up to 12 blocks）, Item（intensity 80.0，up to 12 blocks）, （intensity 0.05，up to 6 blocks）, `{'item': 'immersiveengineering:ore_uranium'}`, `{'item': 'immersiveengineering:deepslate_ore_uranium'}`, `{'item': 'immersiveengineering:raw_block_uranium'}`（intensity 0.05，up to 6 blocks）, Item（intensity 0.05，up to 6 blocks）, （intensity 1000.0，up to 12 blocks）, `{'item': 'bigreactors:ridiculite_block'}`（intensity 1000.0，up to 12 blocks）, Item（intensity 1000.0，up to 12 blocks）, `{'item': 'bigreactors:ridiculite_ingot'}`, `{'item': 'bigreactors:ridiculite_dust'}`, `{'item': 'bigreactors:ridiculite_block'}`（intensity 100.0，up to 12 blocks）, Item（intensity 100.0，up to 12 blocks）, （intensity 400.0，up to 6 blocks）, `{'item': 'apocalypsenow:toxic_waste_barrel'}`（intensity 400.0，up to 6 blocks）, Item（intensity 400.0，up to 6 blocks）, （intensity 0.25，up to 6 blocks）, `{'item': 'immersiveengineering:storage_uranium'}`, `{'item': 'immersiveengineering:slab_storage_uranium'}`, `{'item': 'v_slab_compat:immersiveengineering/storage_uranium_vertical_slab'}`（intensity 0.25，up to 6 blocks）, Item（intensity 0.25，up to 6 blocks）, `{'item': 'immersiveengineering:ingot_uranium'}`, `{'item': 'immersiveengineering:dust_uranium'}`, `{'item': 'immersiveengineering:plate_uranium'}`, `{'item': 'immersiveengineering:raw_uranium'}`（intensity 0.1，up to 6 blocks）, Item（intensity 0.05，up to 6 blocks）, （intensity 50.0，up to None blocks）

## Skills

- **Combat**：Gain XP by killing zombies with melee weapons! (Melee Damage, Attack Speed, Melee Armor Shred)
- **Precision**：Gain XP by killing zombies with guns! (Ranged Damage, Critical Chance, Critical Damage)
- **Defense**：Gain XP by receiving damage from enemies! (Armor Bonus, Resistance, Hardness)
- **Vitality**：Gain XP by recovering health! (Health, Healing, Infection Resistance)
- **Athlete**：Gain XP by running, jumping and swimming! (Movement Speed, Swim Speed, Dodge)
- **Endurance**：Gain XP by running, jumping, swimming, or by receiving damage from enemies! (Max Stamina, Stamina Recovery, Fall Reduction)
- **Spelunker**：Gain XP by mining ores! (Mining Speed, Fortune, Experience Gain, Anvil Cost, Luck)

## Tips

- TqLxQuanZ: Did you know you can perform parkour? Be sure to check out the ParCool book guide for tips and techniques.
- TqLxQuanZ: Many advanced materials require machines from Immersive Engineering or Create to manufacture, so be sure to familiarize yourself with them.
- TqLxQuanZ: Many of Immersive Engineering's multiblock machines can be found in buildings in the wasteland.
- TqLxQuanZ: Unable to find the biome you need? Give Nature's Compass a try!
- TqLxQuanZ: Weapons have varying attack ranges, speeds, and patterns.
- TqLxQuanZ: Each type of building contains unique loot specific to its category. Loot restaurants for food, hospitals for medical supplies, or police stations for guns!
- TqLxQuanZ: You can acquire bullets or ammunition from special buildings or purchase from specific NPC.
- _C70_: Converting an existing building into your base is a recommended strategy, as it can provide shelter and security while saving resources.
- TqLxQuanZ: The Hazmat suit offers immunity to infection, making them a crucial protective garment against zombies.
- CaptainSparklez: You can press space bar while driving to straighten your car. Helps a lot when navigating the subways.
- Mygnol: Remember, you can always consult the Quest Book if you're lost at any time by pressing F7.

