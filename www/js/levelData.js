/*!
 * Chip Savage
 * Copyright (c) 2026 Mephitideus Interactive. All Rights Reserved.
 * Proprietary and confidential — unauthorized copying, distribution, or use
 * of this file, via any medium, is strictly prohibited. See LICENSE for terms.
 */

const LEVEL_CONFIGS = [
    // =========================================================
    // STAGE 1-1: FOREST OUTSKIRTS — THE RUN
    // =========================================================
    {
        name: "Pine Valley Front Nine",
        id: "level_1",
        storyIntro: ["The Divot King has rigged the Underground Tour.",
            "Chip enters Pine Valley to find proof and take the tour back."],
        width: 13200,
        completion: { exitX: 13100 },
        background: 'bg_1',
        music: ['forest_theme', 'gameplay'],
        spawnPoints: [ 
            { x: 1200, y: 300 },
            { x: 1900, y: 300 },
            { x: 2600, y: 300 },
            { x: 3450, y: 300 },
            { x: 4300, y: 300 },
            { x: 5200, y: 300 },
            { x: 6100, y: 300 },
            { x: 7000, y: 300 },
            { x: 7900, y: 300 },
            { x: 8600, y: 300 },
            { x: 9200, y: 300 },
            { x: 10800, y: 300 },
            { x: 11600, y: 300 },
            { x: 12400, y: 300 },
            { x: 'right', y: 300 },
            { x: 'left', y: 300 } 
        ],
        platforms: [
            // --- Ground spine with forced traversal breaks ---
            { x: 0, y: 680, width: 1500, height: 40, type: 'static', tile: 'ground_tile' },
            { x: 1850, y: 680, width: 1450, height: 40, type: 'static', tile: 'ground_tile' },
            { x: 3650, y: 660, width: 1750, height: 40, type: 'static', tile: 'ground_tile' },
            { x: 5750, y: 680, width: 1750, height: 40, type: 'static', tile: 'ground_tile' },
            { x: 7850, y: 670, width: 1950, height: 40, type: 'static', tile: 'ground_tile' },
            { x: 10220, y: 670, width: 2980, height: 40, type: 'static', tile: 'ground_tile' },

            // --- Section A: first wall gate ---
             { x: 8, y: 280, width: 25, height: 20, type: 'static', tile: 'platform5_tile' },
             { x: 8, y: 200, width: 25, height: 24, type: 'moving', axis: 'y', range: 50, speed: 1.4, tile: 'platform5_tile' },
             { x: 8, y: 450, width: 35, height: 24, type: 'moving', axis: 'x', range: 50, speed: 1.4, tile: 'platform5_tile' },
             { x: 325, y: 25, width: 48, height: 48, type: 'anchor' },
            { x: 1180, y: 400, width: 80, height: 380, type: 'wall', material: 'vine' },
            { x: 1138, y: 400, width: 36, height: 380, type: 'climb', style: 'vine' },
            { x: 980, y: 400, width: 360, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 780, y: 540, width: 160, height: 24, type: 'static', tile: 'platform2_tile' },

            // Gap 1: drifting ledge and stepping stone below a hookshot crossing to the far ground.
            { x: 1700, y: 500, width: 150, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 1770, y: 140, width: 48, height: 48, type: 'anchor' },
            { x: 1360, y: 310, width: 180, height: 24, type: 'moving', axis: 'x', range: 60, speed: 1.4, tile: 'platform6_tile' },

            // Optional bomb shortcut; the low ladder keeps it passable without ammo.
            { x: 2210, y: 520, width: 64, height: 160, type: 'wall', material: 'rock' },
            { x: 2168, y: 520, width: 36, height: 160, type: 'climb', style: 'ladder' },
            { x: 2150, y: 520, width: 200, height: 24, type: 'static', tile: 'platform3_tile' },

            // --- Section B: watchtower choke ---
            { x: 2750, y: 300, width: 90, height: 380, type: 'wall', material: 'rock' },
            { x: 2708, y: 300, width: 36, height: 380, type: 'climb', style: 'ladder' },
            { x: 2490, y: 300, width: 420, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 2280, y: 300, width: 100, height: 24, type: 'static', tile: 'platform6_tile' },
            // Watchtower bonus: spend Stun or climb the upper shock screen.
            { x: 2770, y: 80, width: 64, height: 110, type: 'wall', material: 'shock' },
            { x: 2728, y: 80, width: 36, height: 110, type: 'climb', style: 'ladder' },
            { x: 2710, y: 80, width: 180, height: 24, type: 'static', tile: 'platform3_tile' },

            // Gap 2: a slow, wide lift reached from the ground, with an upper ledge above its travel.
            { x: 3340, y: 520, width: 170, height: 24, type: 'moving', axis: 'y', range: 56, speed: 1.2, tile: 'platform4_tile' },
            { x: 3370, y: 330, width: 130, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 3675, y: 100, width: 48, height: 48, type: 'anchor' },
            { x: 3810, y: 410, width: 130, height: 24, type: 'static', tile: 'platform4_tile' },

            // --- Section C: ravine wall and upper branch ---
            { x: 4580, y: 320, width: 90, height: 340, type: 'wall', material: 'vine' },
            { x: 4538, y: 320, width: 36, height: 340, type: 'climb', style: 'vine' },
            { x: 4300, y: 320, width: 250, height: 24, type: 'static', tile: 'platform4_tile' },
            // Cup alcove: jump off the ravine roof, then burn or climb the vine.
            { x: 4750, y: 320, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 4800, y: 160, width: 64, height: 160, type: 'wall', material: 'vine' },
            { x: 4758, y: 160, width: 36, height: 160, type: 'climb', style: 'vine' },
            { x: 4750, y: 160, width: 110, height: 24, type: 'static', tile: 'platform5_tile' },

            // Gap 3: lower shuttle route and upper hookshot reward route.
            { x: 5480, y: 560, width: 150, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 5650, y: 500, width: 100, height: 24, type: 'moving', axis: 'x', range: 60, speed: 1.4, tile: 'platform3_tile' },

            // --- Section D: climb, dismount, then burn the mandatory vine passage ---
            // The solid cap blocks the upper lane; the base extends below the fall-death line.
            { x: 6880, y: -720, width: 95, height: 1040, type: 'wall', material: 'solid' },
            { x: 6880, y: 320, width: 95, height: 160, type: 'wall', material: 'vine', ammoRefill: { x: 6710, y: 440 } },
            { x: 6880, y: 480, width: 95, height: 420, type: 'wall', material: 'solid' },
            { x: 6836, y: 480, width: 36, height: 200, type: 'climb', style: 'ladder' },
            { x: 6620, y: 480, width: 260, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 6060, y: 320, width: 240, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 6340, y: 260, width: 260, height: 24, type: 'static', tile: 'platform6_tile' },

            // Gap 4: hook from the post-gate ledge or take the lower bridge.
            { x: 7350, y: 500, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 7580, y: 540, width: 120, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 7740, y: 480, width: 120, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 7850, y: 430, width: 150, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 8010, y: 430, width: 190, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 7650, y: 64, width: 48, height: 48, type: 'anchor' },

            // --- Section E: final fortress wall run ---
            { x: 8940, y: 270, width: 110, height: 400, type: 'wall', material: 'vine' },
            { x: 8896, y: 270, width: 36, height: 400, type: 'climb', style: 'vine' },
            { x: 8670, y: 270, width: 520, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 8120, y: 280, width: 260, height: 24, type: 'static', tile: 'platform6_tile' },
            // Staggered ammo shelves require two distinct jumps, not a ground pickup.
            { x: 8230, y: 430, width: 150, height: 24, type: 'static', tile: 'platform6_tile' },
            // Optional Stun shortcut with a ladder bypass for players without ammo.
            { x: 8460, y: 510, width: 80, height: 160, type: 'wall', material: 'shock', tile: 'wall_tile_shock' },
            { x: 8418, y: 510, width: 36, height: 160, type: 'climb', style: 'ladder' },
            { x: 8350, y: 510, width: 250, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 9520, y: 470, width: 280, height: 24, type: 'static', tile: 'platform3_tile' },

            // --- Upper return lane: ties early and mid districts into looped traversal ---
            { x: 2140, y: 210, width: 360, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 2690, y: 190, width: 320, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 3240, y: 215, width: 340, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 3820, y: 195, width: 340, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 4370, y: 205, width: 360, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 4960, y: 210, width: 330, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 5320, y: 64, width: 48, height: 48, type: 'anchor' },
            { x: 5590, y: 250, width: 230, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 5900, y: 270, width: 180, height: 24, type: 'static', tile: 'platform6_tile' },

            // --- Section F: ridge maze with dual gates (late-game expansion) ---
            { x: 10280, y: 300, width: 108, height: 370, type: 'wall', material: 'rock' },
            { x: 10236, y: 300, width: 36, height: 370, type: 'climb', style: 'ladder' },
            { x: 9890, y: 560, width: 130, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 10060, y: 500, width: 130, height: 24, type: 'moving', axis: 'y', range: 48, speed: 1.45, tile: 'platform3_tile' },
            { x: 9980, y: 300, width: 500, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 10610, y: 320, width: 240, height: 24, type: 'static', tile: 'platform6_tile' },
            // Ridge cup: a bomb shortcut or short climb above the landing ledge.
            { x: 10690, y: 240, width: 64, height: 80, type: 'wall', material: 'rock' },
            { x: 10648, y: 240, width: 36, height: 80, type: 'climb', style: 'ladder' },
            { x: 10610, y: 240, width: 240, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 10480, y: 560, width: 150, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 10660, y: 500, width: 150, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 10880, y: 520, width: 140, height: 24, type: 'moving', axis: 'y', range: 80, speed: 1.45, tile: 'platform3_tile' },
            { x: 11080, y: 450, width: 190, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 11260, y: 360, width: 108, height:  310, type: 'wall', material: 'vine' },
            { x: 11216, y: 360, width: 36, height: 310, type: 'climb', style: 'vine' },
            { x: 10980, y: 360, width: 460, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 11000, y: 230, width: 160, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 11480, y: 260, width: 260, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 11280, y: 64, width: 48, height: 48, type: 'anchor' },

            // --- Section G: final canopy run and exit approach ---
            { x: 11780, y: 540, width: 130, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 11950, y: 470, width: 130, height: 24, type: 'moving', axis: 'x', range: 60, speed: 1.6, tile: 'platform2_tile' },
            { x: 11690, y: 600, width: 120, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 11890, y: 600, width: 160, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 12110, y: 570, width: 160, height: 24, type: 'moving', axis: 'y', range: 55, speed: 1.5, tile: 'platform2_tile' },
            { x: 12130, y: 435, width: 180, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 12280, y: 300, width: 90, height: 370, type: 'wall', material: 'rock' },
            { x: 12236, y: 300, width: 36, height: 370, type: 'climb', style: 'ladder' },
            { x: 12070, y: 300, width: 300, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 12370, y: 340, width: 220, height: 24, type: 'static', tile: 'platform2_tile' },
            // Final cup: climb the rock tower, jump to the alcove, then clear its vine screen.
            { x: 12400, y: 240, width: 200, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 12440, y: 160, width: 64, height: 80, type: 'wall', material: 'vine' },
            { x: 12398, y: 160, width: 36, height: 80, type: 'climb', style: 'vine' },
            { x: 12400, y: 160, width: 200, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 12540, y: 150, width: 48, height: 48, type: 'anchor' },
            { x: 12630, y: 420, width: 250, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 12880, y: 500, width: 220, height: 24, type: 'static', tile: 'platform3_tile' }
        ],
        idols: [
            // First climb, vine alcove, fortress jump, ridge screen, final alcove.
            { x: 5, y: 65 },
            { x: 2900, y: 625 },
            { x: 9030, y: 130 },
        ],
        // Ball placements become shields 25px above their support, retaining their powerup type.
        speedBoosts: [
             // Upper shock screen, mandatory fire passage, late rooftop jump.
            { x: 2820, y: 40 },
            { x: 7090, y: 440 },
            { x: 11060, y: 190 }
        ],
        damageBoosts: [
            // Hookshot canopy crossing and the final moving-platform ascent.
            { x: 5960, y: 230 },
            { x: 12190, y: 395 }
        ],
        skunkPowerups: [
            // Ammo stays on jump/climb approaches, never behind an ammo-only gate.
            { x: 1280, y: 360 },
            { x: 1750, y: 460 },
            { x: 2330, y: 260 },
            { x: 5630, y: 210 },
            { x: 6710, y: 440 },
            { x: 7390, y: 460 },
            { x: 8270, y: 240 },
            { x: 8270, y: 390 },
            { x: 10320, y: 260 },
            { x: 11040, y: 320 },
            { x: 12680, y: 380 }
        ],
        enemyConfig: {
            spawnInterval: 3.0,
            maxEnemies: 6,
            aggression: 0.55,
            allowedTypes: ['BASIC', 'FIFTH_BASIC', "THIRD_BASIC"]
        }
    },

    // =========================================================
    // STAGE 1-2: FOREST SHOWDOWN
    // =========================================================
    {
        name: "Pine Valley Playoff",
        id: "level_1_boss",
        width: 5200,
        completion: { bossTriggerX: 4380, exitX: 5100 },
        boss: {
            type: "BOSS",
            spritePrefix: "gopher",
            bossName: "THE GOPHER",
            bossTitle: "Caddie of Pine Valley",
            taunt: "Think you can play on the King's turf?",
            defeatLine: "I only guarded the gate. The marshal has the scorecards.",
            spawnX: 4680,
            spawnY: 482,
            healthMultiplier: 4.0,
            speedMultiplier: 1.0,
            attackDamageMultiplier: 1.2
        },
        background: 'bg_1',
        music: ['forest_theme', 'gameplay'],
        spawnPoints: [
            { x: 200, y: 300 },
            { x: 640, y: 300 },
            { x: 1220, y: 300 },
            { x: 1850, y: 300 },
            { x: 2520, y: 300 },
            { x: 3050, y: 300 },
            { x: 3720, y: 300 },
            { x: 4300, y: 300 },
            { x: 'right', y: 300 }
        ],
        platforms: [
            // Ground lane with stepped pockets
            { x: 0, y: 680, width: 5200, height: 40, type: 'static', tile: 'ground_tile' },

            // Entry quarter: low-intensity warm-up loop
            { x: 300, y: 560, width: 260, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 720, y: 470, width: 230, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 1130, y: 380, width: 220, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 1470, y: 460, width: 90, height: 220, type: 'wall', material: 'vine' },
            { x: 1428, y: 460, width: 34, height: 220, type: 'climb', style: 'vine' },
            { x: 1610, y: 520, width: 190, height: 24, type: 'moving', axis: 'y', range: 70, speed: 1.35, tile: 'platform2_tile' },
            { x: 1830, y: 420, width: 220, height: 24, type: 'static', tile: 'platform2_tile' },

            // Mid quarter: forked tower route
            { x: 2240, y: 500, width: 240, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2480, y: 380, width: 90, height: 300, type: 'wall', material: 'rock' },
            { x: 2438, y: 380, width: 34, height: 300, type: 'climb', style: 'ladder' },
            { x: 2260, y: 320, width: 230, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2710, y: 310, width: 240, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 2950, y: 520, width: 130, height: 24, type: 'moving', axis: 'x', range: 60, speed: 1.55, tile: 'platform5_tile' },
            { x: 3170, y: 430, width: 240, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 3360, y: 500, width: 150, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 3010, y: 120, width: 48, height: 48, type: 'anchor' },

            // Pre-boss quarter: layered catwalk with one last gate
            { x: 3520, y: 360, width: 96, height: 320, type: 'wall', material: 'vine' },
            { x: 3478, y: 360, width: 34, height: 320, type: 'climb', style: 'vine' },
            { x: 3250, y: 360, width: 500, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 3820, y: 290, width: 240, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 4090, y: 500, width: 260, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 4310, y: 390, width: 260, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 4510, y: 140, width: 48, height: 48, type: 'anchor' },

            // Boss arena scaffolding near trigger/exit
            { x: 4460, y: 610, width: 620, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 4700, y: 470, width: 210, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 4920, y: 400, width: 170, height: 24, type: 'static', tile: 'platform2_tile' },
        ],
        idols: [],
        speedBoosts: [{ x: 900, y: 430 }, { x: 3340, y: 320 }],
        damageBoosts: [{ x: 2600, y: 460 }, { x: 4340, y: 350 }],
        skunkPowerups: [{ x: 1600, y: 420 }, { x: 3860, y: 250 }],
        enemyConfig: {
            spawnInterval: 3.5,
            maxEnemies: 4,
            aggression: 0.65,
            allowedTypes: ['BASIC', 'SECOND_BASIC']
        }
    },

    // =========================================================
    // STAGE 2-1: SKUNK CITY — THE RUN
    // =========================================================
    {
        name: "Municipal Links",
        id: "level_2",
        storyIntro: ["The King's marshal is blacklisting local golfers.",
            "Chip heads through Municipal Links to find where the scorecards go."],
        width: 12000,
        completion: { exitX: 11900 },
        background: 'bg_2',
        music: ['city_theme', 'action_theme', 'gameplay'],
        spawnPoints: [ 
            { x: 'right', y: 300 },
            { x: 900, y: 300 },
            { x: 2100, y: 300 },
            { x: 3400, y: 260 },
            { x: 5000, y: 300 },
            { x: 6400, y: 240 },
            { x: 7900, y: 300 },
            { x: 9400, y: 250 },
            { x: 10800, y: 280 }
        ],
        platforms: [
            // Ground lanes with frequent breaks to force vertical movement
            { x: 0, y: 660, width: 1650, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 1980, y: 650, width: 1750, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 4100, y: 670, width: 1800, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 6250, y: 660, width: 1750, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 8360, y: 650, width: 1840, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 10480, y: 660, width: 1520, height: 40, type: 'static', tile: 'ground3_tile' },

            // District A: rock gate with a ladder bypass
            { x: 1220, y: 430, width: 96, height: 230, type: 'wall', material: 'rock' },
            { x: 1178, y: 430, width: 34, height: 230, type: 'climb', style: 'ladder' },
            { x: 980, y: 430, width: 420, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 1420, y: 390, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 780, y: 540, width: 180, height: 24, type: 'static', tile: 'platform2_tile' },

            // Gap A transition
            { x: 1690, y: 550, width: 120, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1840, y: 490, width: 160, height: 24, type: 'moving', axis: 'y', range: 75, speed: 1.6, tile: 'platform4_tile' },
            { x: 1910, y: 130, width: 48, height: 48, type: 'anchor' },
            { x: 2040, y: 410, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },

            // District B: vine billboard with a climb-around route
            { x: 2930, y: 380, width: 100, height: 270, type: 'wall', material: 'vine' },
            { x: 2888, y: 380, width: 34, height: 270, type: 'climb', style: 'vine' },
            { x: 2620, y: 380, width: 500, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 2230, y: 300, width: 220, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 3260, y: 300, width: 250, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 3140, y: 470, width: 180, height: 24, type: 'static', tile: 'platform2_tile' },
            // Billboard bonus: climb the vine tower, then clear the rooftop shock screen.
            { x: 3000, y: 240, width: 64, height: 140, type: 'wall', material: 'shock' },
            { x: 2958, y: 240, width: 36, height: 140, type: 'climb', style: 'ladder' },
            { x: 2920, y: 240, width: 240, height: 24, type: 'static', tile: 'platform5_tile' },

            // Gap B transition
            { x: 3780, y: 540, width: 130, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 3960, y: 470, width: 130, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 4020, y: 90, width: 48, height: 48, type: 'anchor' },
            { x: 4160, y: 390, width: 200, height: 24, type: 'static', tile: 'platform2_tile' },

            // District C: reinforced rock shaft
            { x: 5170, y: 400, width: 108, height: 270, type: 'wall', material: 'rock' },
            { x: 5128, y: 400, width: 34, height: 270, type: 'climb', style: 'ladder' },
            { x: 4860, y: 400, width: 520, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 5530, y: 320, width: 260, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 5400, y: 500, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            // Shaft cup: a second ascent or Stun shortcut above the rock gate.
            { x: 5210, y: 270, width: 64, height: 130, type: 'wall', material: 'shock' },
            { x: 5168, y: 270, width: 36, height: 130, type: 'climb', style: 'ladder' },
            { x: 5120, y: 270, width: 240, height: 24, type: 'static', tile: 'platform4_tile' },

            // Gap C transition
            { x: 5960, y: 540, width: 160, height: 24, type: 'moving', axis: 'x', range: 75, speed: 1.7, tile: 'platform4_tile' },
            { x: 6140, y: 480, width: 120, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 6200, y: 120, width: 48, height: 48, type: 'anchor' },
            { x: 6380, y: 410, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },

            // District D: overgrown alley split-rise
            { x: 7330, y: 360, width: 108, height: 300, type: 'wall', material: 'vine' },
            { x: 7288, y: 360, width: 34, height: 300, type: 'climb', style: 'vine' },
            { x: 7010, y: 360, width: 520, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 6580, y: 300, width: 250, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 7600, y: 290, width: 260, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 7460, y: 470, width: 170, height: 24, type: 'static', tile: 'platform2_tile' },
            // Alley reward: optional fire shortcut with a climbable fallback.
            { x: 7390, y: 220, width: 64, height: 140, type: 'wall', material: 'vine' },
            { x: 7348, y: 220, width: 36, height: 140, type: 'climb', style: 'vine' },
            { x: 7320, y: 220, width: 240, height: 24, type: 'static', tile: 'platform5_tile' },

            // Gap D transition
            { x: 8080, y: 540, width: 120, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 8230, y: 480, width: 160, height: 24, type: 'moving', axis: 'y', range: 70, speed: 1.8, tile: 'platform5_tile' },
            { x: 8420, y: 420, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },

            // District E: final rock gate and upper reward route
            { x: 9380, y: 340, width: 116, height: 320, type: 'wall', material: 'rock' },
            { x: 9338, y: 340, width: 34, height: 320, type: 'climb', style: 'ladder' },
            { x: 9050, y: 340, width: 540, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 9800, y: 300, width: 260, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 9620, y: 470, width: 190, height: 24, type: 'static', tile: 'platform4_tile' },
            // Final cup alcove above the rock tower; never required for the exit.
            { x: 9470, y: 210, width: 64, height: 130, type: 'wall', material: 'rock' },
            { x: 9428, y: 210, width: 36, height: 130, type: 'climb', style: 'ladder' },
            { x: 9400, y: 210, width: 240, height: 24, type: 'static', tile: 'platform6_tile' },

            // Final approach to city boss gate
            { x: 10820, y: 500, width: 300, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 11200, y: 430, width: 240, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 11620, y: 430, width: 240, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [
            { x: 1240, y: 390 },
            { x: 5300, y: 230 },
            { x: 9560, y: 170 }
        ],
        speedBoosts: [
            { x: 3100, y: 200 },
            { x: 7500, y: 180 }
        ],
        damageBoosts: [
            { x: 5590, y: 280 },
            { x: 10940, y: 460 }
        ],
        skunkPowerups: [
            // Supply on stable approach ledges, not floating above moving lifts.
            { x: 850, y: 500 },
            { x: 1740, y: 510 },
            { x: 4000, y: 430 },
            { x: 4220, y: 350 },
            { x: 4900, y: 360 },
            { x: 7680, y: 250 }
        ],
        enemyConfig: {
            spawnInterval: 2.0,
            maxEnemies: 10,
            aggression: 0.7,
            allowedTypes: ['BASIC', 'FAST_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 2-2: CITY SHOWDOWN
    // =========================================================
    {
        name: "Municipal Match Play",
        id: "level_2_boss",
        width: 4000,
        completion: { bossTriggerX: 3200, exitX: 3900 },
        boss: {
            type: "BOSS2",
            taunt: "No invitation, no championship.",
            defeatLine: "The originals went to Summit. The King wanted no paper trail.",
            spritePrefix: "big_iron",
            spawnX: 3480,
            spawnY: 520,
            healthMultiplier: 8.5,
            speedMultiplier: 1.1,
            attackDamageMultiplier: 1.6
        },
        background: 'bg_2',
        music: ['city_theme', 'action_theme', 'gameplay'],
        spawnPoints: [
            { x: 220, y: 300 },
            { x: 1280, y: 300 },
            { x: 2360, y: 290 },
            { x: 'right', y: 300 }
        ],
        platforms: [
            // Ground lane with arena pockets
            { x: 0, y: 660, width: 4000, height: 40, type: 'static', tile: 'ground3_tile' },

            // Left control tower (wider access lane)
            { x: 540, y: 470, width: 80, height: 190, type: 'wall', material: 'rock' },
            { x: 500, y: 470, width: 34, height: 190, type: 'climb', style: 'ladder' },
            { x: 240, y: 450, width: 520, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 820, y: 380, width: 280, height: 24, type: 'static', tile: 'platform2_tile' },

            // Mid arena lanes (reduced choke and safer transfer)
            { x: 1180, y: 410, width: 76, height: 250, type: 'wall', material: 'vine' },
            { x: 1138, y: 410, width: 34, height: 250, type: 'climb', style: 'vine' },
            { x: 980, y: 410, width: 420, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1490, y: 350, width: 300, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1920, y: 510, width: 190, height: 24, type: 'moving', axis: 'y', range: 70, speed: 1.4, tile: 'platform4_tile' },
            { x: 2140, y: 450, width: 230, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2040, y: 64, width: 48, height: 48, type: 'anchor' },

            // Right boss-side lane (single clean choke)
            { x: 2710, y: 390, width: 86, height: 270, type: 'wall', material: 'rock' },
            { x: 2668, y: 390, width: 34, height: 270, type: 'climb', style: 'ladder' },
            { x: 2400, y: 390, width: 620, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 3070, y: 330, width: 290, height: 24, type: 'static', tile: 'platform5_tile' },
            // Optional pre-fight power perch; the arena beyond x=3200 stays open.
            { x: 2520, y: 270, width: 64, height: 120, type: 'wall', material: 'shock' },
            { x: 2478, y: 270, width: 36, height: 120, type: 'climb', style: 'ladder' },
            { x: 2440, y: 270, width: 240, height: 24, type: 'static', tile: 'platform5_tile' },

            // Boss gate catwalk near trigger/exit
            { x: 3320, y: 490, width: 380, height: 24, type: 'static', tile: 'platform4_tile' }
        ],
        idols: [],
        speedBoosts: [{ x: 900, y: 340 }],
        damageBoosts: [{ x: 2600, y: 230 }],
        skunkPowerups: [{ x: 1720, y: 310 }],
        enemyConfig: {
            spawnInterval: 3.0,
            maxEnemies: 3,
            aggression: 0.65,
            allowedTypes: ['BASIC', 'FAST_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 3-1: MOUNTAIN DOJO — THE RUN
    // =========================================================
    {
        name: "Summit Driving Range",
        id: "level_3",
        storyIntro: ["The scorecards point to Summit Driving Range.",
            "A champion whispers: the King forces rivals to throw matches."],
        width: 15000,
        completion: { exitX: 14900 },
        background: 'bg_3',
        music: ['gameplay', 'action_theme'],
        spawnPoints: [ 
            { x: 'right', y: 300 }, 
            { x: 'left', y: 300 },
            { x: 1500, y: 300 },
            { x: 3000, y: 300 },
            { x: 4500, y: 300 },
            { x: 6000, y: 300 },
            { x: 7800, y: 300 },
            { x: 9300, y: 300 },
            { x: 11000, y: 300 },
            { x: 12600, y: 300 },
            { x: 14400, y: 300 }
        ],
        platforms: [
            { x: 0, y: 650, width: 3100, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 3550, y: 640, width: 3200, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 7050, y: 660, width: 2450, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 9950, y: 650, width: 2600, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 12850, y: 650, width: 850, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 14050, y: 650, width: 950, height: 40, type: 'static', tile: 'ground2_tile' },

            // Courtyard: low-end warmup with a moving perch before the first real climb.
            { x: 200, y: 540, width: 140, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 520, y: 460, width: 180, height: 24, type: 'moving', axis: 'x', range: 80, speed: 1.8, tile: 'platform4_tile' },
            { x: 860, y: 390, width: 220, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 1100, y: 420, width: 120, height: 200, type: 'wall', material: 'rock' },
            { x: 1058, y: 420, width: 34, height: 200, type: 'climb', style: 'ladder' },
            { x: 1210, y: 520, width: 240, height: 24, type: 'static', tile: 'platform2_tile' },

            // Training Hall: a staggered ridge that teaches timing before the gauntlet.
            { x: 1720, y: 420, width: 220, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 1960, y: 330, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2240, y: 240, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2500, y: 540, width: 120, height: 24, type: 'moving', axis: 'y', range: 110, speed: 2.3, tile: 'platform4_tile' },
            { x: 2670, y: 540, width: 120, height: 24, type: 'moving', axis: 'y', range: 140, speed: 2.0, timeOffset: 1.1, tile: 'platform4_tile' },
            { x: 2860, y: 410, width: 220, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 3140, y: 280, width: 140, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 3310, y: 80, width: 48, height: 48, type: 'anchor' },

            // The Gauntlet: a sequence of narrow ledges with a vine gate on the upper branch.
            { x: 3700, y: 560, width: 110, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 3850, y: 480, width: 150, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 4080, y: 380, width: 180, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 4340, y: 290, width: 180, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 4620, y: 490, width: 150, height: 24, type: 'moving', axis: 'x', range: 100, speed: 1.7, tile: 'platform6_tile' },
            { x: 4870, y: 360, width: 150, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 5100, y: 300, width: 190, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 5350, y: 360, width: 90, height: 260, type: 'wall', material: 'vine' },
            { x: 5308, y: 360, width: 34, height: 260, type: 'climb', style: 'vine' },
            { x: 5470, y: 500, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },

            // Upper Walkway: long, safer route with a gate that rewards the player for choosing a climb.
            { x: 5860, y: 340, width: 1450, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 6000, y: 250, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 6340, y: 200, width: 160, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 6730, y: 300, width: 190, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 7040, y: 440, width: 180, height: 24, type: 'moving', axis: 'y', range: 60, speed: 1.6, tile: 'platform4_tile' },
            { x: 7280, y: 520, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 7540, y: 80, width: 48, height: 48, type: 'anchor' },

            // Temple Gate: rock wall across the lower courtyard with a ladder bypass.
            { x: 7600, y: 460, width: 300, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 7700, y: 460, width: 100, height: 200, type: 'wall', material: 'rock' },
            { x: 7658, y: 460, width: 34, height: 200, type: 'climb', style: 'ladder' },

            // Inner temple: nested climbs and a bombable wall that creates a second route.
            { x: 8000, y: 560, width: 160, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 8300, y: 470, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 8630, y: 380, width: 210, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 9000, y: 470, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 9300, y: 410, width: 110, height: 210, type: 'wall', material: 'rock' },
            { x: 9258, y: 410, width: 34, height: 210, type: 'climb', style: 'ladder' },
            { x: 9430, y: 520, width: 220, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 9720, y: 520, width: 120, height: 24, type: 'moving', axis: 'y', range: 150, speed: 2.7, tile: 'platform6_tile' },
            { x: 10040, y: 420, width: 120, height: 24, type: 'moving', axis: 'y', range: 180, speed: 2.9, timeOffset: 1.2, tile: 'platform6_tile' },
            { x: 10380, y: 320, width: 180, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 10750, y: 260, width: 150, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 9760, y: 120, width: 48, height: 48, type: 'anchor' },

            // Side Shrine: a bombable shortcut through the far courtyard.
            { x: 10500, y: 450, width: 280, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 10600, y: 450, width: 90, height: 200, type: 'wall', material: 'rock' },
            { x: 10558, y: 450, width: 34, height: 200, type: 'climb', style: 'ladder' },

            // Upper ridge: the last big checkpoint before the final approach.
            { x: 11230, y: 350, width: 980, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 11360, y: 110, width: 48, height: 48, type: 'anchor' },
            { x: 11900, y: 220, width: 160, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 11720, y: 360, width: 100, height: 290, type: 'wall', material: 'vine' },
            { x: 11678, y: 360, width: 34, height: 290, type: 'climb', style: 'vine' },
            { x: 11880, y: 500, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 12160, y: 420, width: 160, height: 24, type: 'moving', axis: 'x', range: 70, speed: 1.8, tile: 'platform4_tile' },
            { x: 12480, y: 300, width: 220, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 12840, y: 420, width: 240, height: 24, type: 'static', tile: 'platform4_tile' },

            // Final approach: shock gate, a lift over the summit gap, then a vine gate before the exit.
            { x: 13180, y: 450, width: 320, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 13300, y: 450, width: 90, height: 200, type: 'wall', material: 'shock' },
            { x: 13258, y: 450, width: 34, height: 200, type: 'climb', style: 'ladder' },
            { x: 13560, y: 520, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 13820, y: 540, width: 140, height: 24, type: 'moving', axis: 'y', range: 80, speed: 1.7, tile: 'platform4_tile' },
            { x: 13880, y: 140, width: 48, height: 48, type: 'anchor' },
            { x: 14140, y: 430, width: 360, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 14250, y: 430, width: 90, height: 220, type: 'wall', material: 'vine' },
            { x: 14208, y: 430, width: 34, height: 220, type: 'climb', style: 'vine' }
        ],
        idols: [
            { x: 900, y: 350 },
            { x: 4430, y: 250 },
            { x: 11980, y: 180 }
        ],
        speedBoosts: [
            { x: 680, y: 420 },
            { x: 3600, y: 440 },
            { x: 8600, y: 340 },
            { x: 13680, y: 480 }
        ],
        damageBoosts: [
            { x: 5200, y: 270 },
            { x: 11880, y: 470 },
            { x: 14340, y: 380 }
        ],
        skunkPowerups: [
            { x: 1200, y: 480 },
            { x: 2460, y: 500 },
            { x: 4700, y: 450 },
            { x: 6200, y: 300 },
            { x: 8420, y: 430 },
            { x: 10180, y: 380 },
            { x: 11740, y: 460 },
            { x: 13450, y: 410 }
        ],
        enemyConfig: {
            spawnInterval: 1.4,
            maxEnemies: 11,
            aggression: 1.15,
            allowedTypes: ['BASIC', 'FAST_BASIC', 'SECOND_BASIC', 'THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 3-2: DOJO SHOWDOWN
    // =========================================================
    {
        name: "Range Championship",
        id: "level_3_boss",
        width: 4500,
        completion: { bossTriggerX: 3700, exitX: 4400 },
        boss: {
            type: "BOSS3",
            taunt: "Throw the match, or the King throws you out!",
            defeatLine: "He threatened to ban my whole club if I refused.",
            spritePrefix: "range_rat",
            spawnX: 3980,
            spawnY: 520,
            healthMultiplier: 10.5,
            speedMultiplier: 1.15,
            attackDamageMultiplier: 2.0
        },
        background: 'bg_3',
        music: ['gameplay', 'action_theme'],
        spawnPoints: [
            { x: 200, y: 300 },
            { x: 'right', y: 300 }
        ],
        platforms: [
            { x: 0, y: 650, width: 4500, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 300, y: 530, width: 240, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 780, y: 450, width: 260, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 900, y: 450, width: 90, height: 200, type: 'wall', material: 'rock' },
            { x: 858, y: 450, width: 34, height: 200, type: 'climb', style: 'ladder' },
            { x: 1100, y: 480, width: 100, height: 24, type: 'moving', axis: 'y', range: 150, speed: 2.5, tile: 'platform4_tile' },
            { x: 1350, y: 330, width: 300, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 1800, y: 100, width: 48, height: 48, type: 'anchor' },
            { x: 2000, y: 490, width: 280, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2300, y: 430, width: 280, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 2400, y: 430, width: 90, height: 220, type: 'wall', material: 'vine' },
            { x: 2358, y: 430, width: 34, height: 220, type: 'climb', style: 'vine' },
            { x: 2600, y: 380, width: 260, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 3150, y: 510, width: 300, height: 24, type: 'static', tile: 'platform3_tile' },
            { x: 3750, y: 410, width: 240, height: 24, type: 'static', tile: 'platform4_tile' }
        ],
        idols: [],
        speedBoosts: [{ x: 1500, y: 290 }],
        damageBoosts: [{ x: 2700, y: 340 }],
        skunkPowerups: [{ x: 2000, y: 450 }],
        enemyConfig: {
            spawnInterval: 2.0,
            maxEnemies: 5,
            aggression: 1.0,
            allowedTypes: ['BASIC', 'FAST_BASIC', 'SECOND_BASIC', 'THIRD_BASIC']
        }
    },

    // =========================================================
    // STAGE 4-1: CRYSTAL CAVERNS — THE RUN
    // =========================================================
    {
        name: "Crystal Back Nine",
        id: "level_4",
        storyIntro: ["The Slice King guards the original match records.",
            "Chip follows the paper trail into the crystal caves."],
        width: 16000,
        completion: { exitX: 15900 },
        background: 'bg_caves_crystal',
        music: ['cave_ambient', 'ambient_cave_loop', 'action_theme'],
        spawnPoints: [ 
            { x: 'right', y: 300 }, 
            { x: 'left', y: 300 },
            { x: 1600, y: 300 },
            { x: 3200, y: 300 },
            { x: 4800, y: 300 },
            { x: 6400, y: 300 },
            { x: 8000, y: 300 },
            { x: 9600, y: 300 },
            { x: 11200, y: 300 },
            { x: 12800, y: 300 },
            { x: 14400, y: 300 }
        ],
        platforms: [
            { x: 0, y: 640, width: 3200, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 3550, y: 630, width: 3400, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 7350, y: 650, width: 3600, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 11350, y: 640, width: 4650, height: 40, type: 'static', tile: 'ground3_tile' },
            
            // Cavern Entrance
            { x: 300, y: 550, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 600, y: 450, width: 160, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 900, y: 350, width: 200, height: 24, type: 'static', tile: 'platform6_tile' },
            
            // Stalactite Descent
            { x: 1300, y: 450, width: 140, height: 24, type: 'moving', axis: 'y', range: 120, speed: 1.8, tile: 'platform6_tile' },
            { x: 1650, y: 550, width: 140, height: 24, type: 'moving', axis: 'y', range: 120, speed: 2.2, timeOffset: 1.0, tile: 'platform6_tile' },
            { x: 2000, y: 450, width: 220, height: 24, type: 'static', tile: 'platform5_tile' },
            
            // Underground River
            { x: 2500, y: 520, width: 800, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 3500, y: 400, width: 180, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 3850, y: 300, width: 180, height: 24, type: 'static', tile: 'platform6_tile' },
            
            // Crystal Chamber
            { x: 4300, y: 450, width: 120, height: 24, type: 'moving', axis: 'x', range: 100, speed: 1.5, tile: 'platform6_tile' },
            { x: 4700, y: 550, width: 120, height: 24, type: 'moving', axis: 'x', range: 100, speed: 1.5, timeOffset: 1.5, tile: 'platform6_tile' },
            { x: 5100, y: 450, width: 240, height: 24, type: 'static', tile: 'platform5_tile' },
            
            // Deep Chasm
            { x: 5600, y: 380, width: 140, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 5900, y: 280, width: 140, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 6100, y: 64, width: 48, height: 48, type: 'anchor' },
            { x: 6200, y: 380, width: 140, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 6500, y: 480, width: 140, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 6800, y: 580, width: 140, height: 24, type: 'static', tile: 'platform5_tile' },
            
            // Glowing Mushroom Grove
            { x: 7300, y: 500, width: 900, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 8400, y: 400, width: 220, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 8800, y: 500, width: 220, height: 24, type: 'static', tile: 'platform5_tile' },
            
            // Floating Crystals
            { x: 9300, y: 450, width: 130, height: 24, type: 'moving', axis: 'y', range: 150, speed: 2.0, tile: 'platform6_tile' },
            { x: 9650, y: 350, width: 130, height: 24, type: 'moving', axis: 'y', range: 150, speed: 2.4, timeOffset: 1.2, tile: 'platform6_tile' },
            { x: 10000, y: 450, width: 130, height: 24, type: 'moving', axis: 'y', range: 150, speed: 2.0, timeOffset: 2.4, tile: 'platform6_tile' },
            { x: 10180, y: 120, width: 48, height: 48, type: 'anchor' },
            
            // Upper Ledges
            { x: 10500, y: 360, width: 1200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 12000, y: 460, width: 240, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 12450, y: 560, width: 280, height: 24, type: 'static', tile: 'platform5_tile' },
            
            // Precarious Path
            { x: 13000, y: 480, width: 150, height: 24, type: 'moving', axis: 'x', range: 120, speed: 2.0, tile: 'platform6_tile' },
            { x: 13400, y: 380, width: 150, height: 24, type: 'moving', axis: 'x', range: 120, speed: 2.0, timeOffset: 1.5, tile: 'platform6_tile' },
            
            // Approach to Boss Arena
            { x: 14000, y: 500, width: 800, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 15000, y: 450, width: 300, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [
            { x: 980, y: 320 },
            { x: 2700, y: 490 },
            { x: 10600, y: 330 }
        ],
        speedBoosts: [
            { x: 2200, y: 420 },    // Underground river
            { x: 8600, y: 370 }     // Mushroom grove
        ],
        damageBoosts: [
            { x: 5300, y: 420 },    // Crystal chamber
            { x: 13200, y: 450 }    // Before boss
        ],
        skunkPowerups: [
            { x: 2400, y: 480 },   // Cave entrance skunk ammo
            { x: 6800, y: 390 }    // Underground skunk ammo
        ],
        enemyConfig: {
            spawnInterval: 1.5,
            maxEnemies: 10,
            aggression: 1.2,
            allowedTypes: ['BASIC', 'FAST_BASIC', 'SECOND_BASIC', 'THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 4-2: CRYSTAL SHOWDOWN
    // =========================================================
    {
        name: "Gemstone Playoff",
        id: "level_4_boss",
        width: 4500,
        completion: { bossTriggerX: 3700, exitX: 4400 },
        boss: {
            type: "BOSS4",
            taunt: "You'll never get your hands on the King's records.",
            defeatLine: "These are the originals. No one could beat the King honestly.",
            spritePrefix: "slice_king",
            spawnX: 3980,
            spawnY: 520,
            healthMultiplier: 11.5,
            speedMultiplier: 1.1,
            attackDamageMultiplier: 1.8
        },
        background: 'bg_caves_crystal',
        music: ['cave_ambient', 'ambient_cave_loop', 'action_theme'],
        spawnPoints: [
            { x: 200, y: 300 },
            { x: 'right', y: 300 }
        ],
        platforms: [
            { x: 0, y: 640, width: 4500, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 300, y: 550, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 800, y: 430, width: 180, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 1300, y: 340, width: 160, height: 24, type: 'moving', axis: 'y', range: 120, speed: 1.8, tile: 'platform6_tile' },
            { x: 1850, y: 490, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 2400, y: 370, width: 180, height: 24, type: 'moving', axis: 'x', range: 100, speed: 1.5, tile: 'platform6_tile' },
            { x: 2950, y: 510, width: 220, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 3450, y: 400, width: 200, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 3900, y: 490, width: 240, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [],
        speedBoosts: [{ x: 1000, y: 390 }],
        damageBoosts: [{ x: 2700, y: 330 }],
        skunkPowerups: [{ x: 1900, y: 450 }],
        enemyConfig: {
            spawnInterval: 1.8,
            maxEnemies: 5,
            aggression: 1.1,
            allowedTypes: ['BASIC', 'FAST_BASIC', 'SECOND_BASIC', 'THIRD_BASIC', 'FOURTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 5-1: CRYSTAL CAVERNS DEPTHS — THE RUN
    // =========================================================
    {
        name: "The Deep Rough",
        id: "level_5",
        storyIntro: ["The records lead beneath the course to the old tour archive.",
            "Someone buried the standings before the King took control."],
        width: 16000,
        completion: { exitX: 15900 },
        background: 'bg_cave_depths',
        music: ['cave_ambient', 'ambient_cave_loop', 'action_theme'],
        spawnPoints: [ 
            { x: 'right', y: 300 }, 
            { x: 'left', y: 300 },
            { x: 1600, y: 300 },
            { x: 3200, y: 300 },
            { x: 4800, y: 300 },
            { x: 6400, y: 300 },
            { x: 8000, y: 300 },
            { x: 9600, y: 300 },
            { x: 11200, y: 300 },
            { x: 12800, y: 300 },
            { x: 14400, y: 300 }
        ],
        platforms: [
            { x: 0, y: 630, width: 3000, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 3400, y: 620, width: 3200, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 7000, y: 640, width: 3300, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 10750, y: 630, width: 5250, height: 40, type: 'static', tile: 'ground3_tile' },

            // Depths Entrance: Tight ledges with drop-offs
            { x: 200, y: 530, width: 140, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 480, y: 430, width: 120, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 750, y: 530, width: 160, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 1050, y: 400, width: 180, height: 24, type: 'static', tile: 'platform6_tile' },

            // Sinking Columns: vertical oscillators at different phases
            { x: 1500, y: 500, width: 110, height: 24, type: 'moving', axis: 'y', range: 180, speed: 2.0, tile: 'platform6_tile' },
            { x: 1800, y: 420, width: 110, height: 24, type: 'moving', axis: 'y', range: 180, speed: 2.4, timeOffset: 0.8, tile: 'platform6_tile' },
            { x: 2100, y: 340, width: 110, height: 24, type: 'moving', axis: 'y', range: 180, speed: 2.0, timeOffset: 1.6, tile: 'platform6_tile' },
            { x: 2400, y: 460, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },

            // Chasm Bridge: long narrow crossing
            { x: 2900, y: 500, width: 600, height: 24, type: 'static', tile: 'platform4_tile' },

            // Fungal Shelves: wide stagger pattern
            { x: 3600, y: 540, width: 250, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 4000, y: 440, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 4350, y: 340, width: 200, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 4700, y: 440, width: 250, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 5100, y: 540, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },

            // Echo Chamber: horizontal movers over a pit
            { x: 5500, y: 460, width: 130, height: 24, type: 'moving', axis: 'x', range: 150, speed: 1.6, tile: 'platform6_tile' },
            { x: 5950, y: 380, width: 130, height: 24, type: 'moving', axis: 'x', range: 150, speed: 1.6, timeOffset: 1.2, tile: 'platform6_tile' },
            { x: 6250, y: 90, width: 48, height: 48, type: 'anchor' },
            { x: 6400, y: 460, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },

            // Waterfall Cliff: ascending staircase
            { x: 7200, y: 560, width: 160, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 7500, y: 480, width: 160, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 7800, y: 400, width: 160, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 8100, y: 320, width: 220, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 8500, y: 400, width: 160, height: 24, type: 'static', tile: 'platform5_tile' },

            // Crystal Maze: zigzag with mixed movers
            { x: 9000, y: 500, width: 140, height: 24, type: 'moving', axis: 'y', range: 130, speed: 2.2, tile: 'platform6_tile' },
            { x: 9400, y: 380, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 9800, y: 500, width: 140, height: 24, type: 'moving', axis: 'y', range: 130, speed: 2.2, timeOffset: 1.5, tile: 'platform6_tile' },

            // High Ledge Run
            { x: 10400, y: 350, width: 900, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 11600, y: 450, width: 280, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 12100, y: 350, width: 240, height: 24, type: 'static', tile: 'platform6_tile' },

            // Collapsing Path to Boss
            { x: 12700, y: 480, width: 120, height: 24, type: 'moving', axis: 'x', range: 130, speed: 2.0, tile: 'platform6_tile' },
            { x: 13200, y: 400, width: 120, height: 24, type: 'moving', axis: 'x', range: 130, speed: 2.0, timeOffset: 1.0, tile: 'platform6_tile' },
            { x: 13650, y: 100, width: 48, height: 48, type: 'anchor' },

            // Boss Arena Approach
            { x: 13800, y: 500, width: 700, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 14800, y: 430, width: 350, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [
            { x: 1700, y: 520 },
            { x: 5700, y: 350 },
            { x: 12150, y: 430 }
        ],
        speedBoosts: [
            { x: 900, y: 320 },     // Entrance
            { x: 7800, y: 470 },    // Deep section
            { x: 12600, y: 530 }    // Late game
        ],
        damageBoosts: [
            { x: 3650, y: 370 },    // Mid section
            { x: 10700, y: 330 },   // Upper ledges
            { x: 14500, y: 470 }    // Pre-boss
        ],
        skunkPowerups: [
            { x: 2200, y: 490 },   // Bamboo grove skunk ammo
            { x: 7100, y: 440 }    // Zen garden skunk ammo
        ],
        enemyConfig: {
            spawnInterval: 1.2,
            maxEnemies: 12,
            aggression: 1.4,
            allowedTypes: ['FAST_BASIC', 'SECOND_BASIC', 'THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 5-2: DEPTHS SHOWDOWN
    // =========================================================
    {
        name: "Deep Rough Playoff",
        id: "level_5_boss",
        width: 4500,
        completion: { bossTriggerX: 3700, exitX: 4400 },
        boss: {
            type: "BOSS5",
            taunt: "The old tour is buried. Join it!",
            defeatLine: "The old standings prove this tour once belonged to players.",
            spritePrefix: "bogeyman",
            spawnX: 3980,
            spawnY: 520,
            healthMultiplier: 12.5,
            speedMultiplier: 1.15,
            attackDamageMultiplier: 1.9
        },
        background: 'bg_cave_depths',
        music: ['cave_ambient', 'ambient_cave_loop', 'action_theme'],
        spawnPoints: [
            { x: 200, y: 300 },
            { x: 'right', y: 300 }
        ],
        platforms: [
            { x: 0, y: 630, width: 4500, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 250, y: 540, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 700, y: 440, width: 180, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 1200, y: 340, width: 160, height: 24, type: 'moving', axis: 'y', range: 140, speed: 2.0, tile: 'platform6_tile' },
            { x: 1750, y: 480, width: 220, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 2300, y: 380, width: 160, height: 24, type: 'moving', axis: 'y', range: 140, speed: 2.0, timeOffset: 1.2, tile: 'platform6_tile' },
            { x: 2850, y: 520, width: 240, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 3400, y: 430, width: 200, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 3900, y: 500, width: 240, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [],
        speedBoosts: [{ x: 950, y: 400 }],
        damageBoosts: [{ x: 2700, y: 340 }],
        skunkPowerups: [{ x: 1900, y: 440 }],
        enemyConfig: {
            spawnInterval: 1.6,
            maxEnemies: 6,
            aggression: 1.2,
            allowedTypes: ['FAST_BASIC', 'SECOND_BASIC', 'THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 6-1: NEON CROSSROADS — THE RUN
    // =========================================================
    {
        name: "Night Links",
        id: "level_6",
        storyIntro: ["Dr Divot designed the King's crooked courses.",
            "Chip needs to learn whether the architect helped rig the tour."],
        width: 12000,
        completion: { exitX: 11900 },
        background: 'bg_neon',
        music: ['city_theme', 'action_theme', 'gameplay'],
        spawnPoints: [ 
            { x: 'right', y: 300 }, 
            { x: 1000, y: 300 },
            { x: 2000, y: 300 },
            { x: 3000, y: 100 },
            { x: 4000, y: 300 },
            { x: 5000, y: 100 },
            { x: 6500, y: 300 },
            { x: 7800, y: 120 },
            { x: 9000, y: 300 },
            { x: 10400, y: 120 }
        ],
        platforms: [
            { x: 0, y: 620, width: 2400, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 2750, y: 610, width: 2700, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 5800, y: 630, width: 2700, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 8850, y: 620, width: 3150, height: 40, type: 'static', tile: 'ground3_tile' },
            // Neon Crossroads: rooftop parkour with neon signs
            // Street-level awnings
            { x: 200, y: 540, width: 300, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 650, y: 460, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1000, y: 380, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },

            // Neon Sign Hop: small platforms at varied heights
            { x: 1400, y: 480, width: 100, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1650, y: 380, width: 100, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 1900, y: 300, width: 120, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 2200, y: 400, width: 280, height: 24, type: 'static', tile: 'platform2_tile' },

            // Crossroads Plaza: wide platform hub
            { x: 2700, y: 500, width: 600, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 2640, y: 110, width: 48, height: 48, type: 'anchor' },

            // Billboard Elevators: vertical movers
            { x: 3500, y: 450, width: 120, height: 24, type: 'moving', axis: 'y', range: 200, speed: 1.8, tile: 'platform5_tile' },
            { x: 3800, y: 350, width: 120, height: 24, type: 'moving', axis: 'y', range: 200, speed: 1.8, timeOffset: 1.5, tile: 'platform5_tile' },
            { x: 4100, y: 480, width: 250, height: 24, type: 'static', tile: 'platform4_tile' },

            // Fire Escape: ascending zigzag
            { x: 4550, y: 530, width: 140, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 4850, y: 430, width: 140, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 5150, y: 330, width: 160, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 5500, y: 430, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },

            // Rooftop Highway: long run with gaps
            { x: 6000, y: 490, width: 500, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 6700, y: 420, width: 350, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 5700, y: 80, width: 48, height: 48, type: 'anchor' },

            // Floating Neon Bars: horizontal movers
            { x: 7200, y: 500, width: 110, height: 24, type: 'moving', axis: 'x', range: 120, speed: 2.0, tile: 'platform5_tile' },
            { x: 7600, y: 400, width: 110, height: 24, type: 'moving', axis: 'x', range: 120, speed: 2.0, timeOffset: 1.0, tile: 'platform5_tile' },

            // Antenna Perch
            { x: 8000, y: 350, width: 220, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 8400, y: 460, width: 300, height: 24, type: 'static', tile: 'platform4_tile' },

            // Final Alley
            { x: 9000, y: 380, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 8750, y: 100, width: 48, height: 48, type: 'anchor' },
            { x: 9400, y: 500, width: 700, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 10400, y: 420, width: 320, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 10900, y: 530, width: 250, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 11200, y: 430, width: 280, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [
            { x: 1200, y: 470 },
            { x: 6400, y: 490 },
            { x: 9800, y: 470 }
        ],
        speedBoosts: [
            { x: 2300, y: 370 },    // Early neon district
            { x: 7100, y: 390 }     // Rooftop section
        ],
        damageBoosts: [
            { x: 3500, y: 470 },    // Mid crossroads
            { x: 10900, y: 430 }    // Before boss
        ],
        skunkPowerups: [
            { x: 2600, y: 450 },   // Early metro skunk ammo
            { x: 7400, y: 380 }    // Neon chase skunk ammo
        ],
        enemyConfig: {
            spawnInterval: 1.6,
            maxEnemies: 9,
            aggression: 1.15,
            allowedTypes: ['SECOND_BASIC', 'THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 6-2: NEON SHOWDOWN
    // =========================================================
    {
        name: "Floodlight Playoff",
        id: "level_6_boss",
        width: 4000,
        completion: { bossTriggerX: 3200, exitX: 3900 },
        boss: {
            type: "BOSS6",
            taunt: "I drew the hazards. The King chose who had to face them.",
            defeatLine: "I should have spoken up when he turned my designs against you.",
            spritePrefix: "dr_divot",
            spawnX: 3480,
            spawnY: 520,
            healthMultiplier: 13.5,
            speedMultiplier: 1.15,
            attackDamageMultiplier: 2.0
        },
        background: 'bg_neon',
        music: ['city_theme', 'action_theme', 'gameplay'],
        spawnPoints: [
            { x: 200, y: 300 },
            { x: 'right', y: 300 }
        ],
        platforms: [
            { x: 0, y: 620, width: 4000, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 250, y: 530, width: 220, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 700, y: 430, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1150, y: 330, width: 160, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 1600, y: 400, width: 110, height: 24, type: 'moving', axis: 'x', range: 120, speed: 2.0, tile: 'platform5_tile' },
            { x: 1700, y: 470, width: 260, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 2250, y: 370, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 2800, y: 490, width: 220, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 3200, y: 380, width: 200, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [],
        speedBoosts: [{ x: 850, y: 390 }],
        damageBoosts: [{ x: 2500, y: 330 }],
        skunkPowerups: [{ x: 1800, y: 430 }],
        enemyConfig: {
            spawnInterval: 1.8,
            maxEnemies: 6,
            aggression: 1.2,
            allowedTypes: ['SECOND_BASIC', 'THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 7-1: CRYSTAL RIDGE — THE RUN
    // =========================================================
    {
        name: "Eagle Ridge",
        id: "level_7",
        storyIntro: ["The mountain pass is the last route to the championship.",
            "Caddie Crusher stands between Chip and the King's championship."],
        width: 16000,
        completion: { exitX: 15900 },
        background: 'bg_mountains',
        music: ['cave_ambient', 'ambient_cave_loop', 'action_theme'],
        spawnPoints: [
            { x: 'right', y: 300 },
            { x: 'left', y: 300 },
            { x: 1600, y: 300 },
            { x: 3200, y: 300 },
            { x: 4800, y: 300 },
            { x: 6400, y: 300 },
            { x: 8000, y: 300 },
            { x: 9600, y: 300 },
            { x: 11200, y: 300 },
            { x: 12800, y: 300 },
            { x: 14400, y: 300 }
        ],
        platforms: [
            { x: 0, y: 610, width: 2800, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 3200, y: 600, width: 3100, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 6750, y: 620, width: 3200, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 10400, y: 610, width: 5600, height: 40, type: 'static', tile: 'ground3_tile' },
            // Crystal Ridge: ascending ridge climb with crystal outcrops
            // Foothills: wide ledges to warm up
            { x: 250, y: 530, width: 260, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 700, y: 440, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1100, y: 520, width: 300, height: 24, type: 'static', tile: 'platform5_tile' },

            // First Ridge: stairstep ascent
            { x: 1600, y: 480, width: 160, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1900, y: 400, width: 160, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2200, y: 320, width: 200, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 2550, y: 400, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },

            // Crystal Outcrop: wide safe zone
            { x: 2950, y: 480, width: 500, height: 24, type: 'static', tile: 'platform5_tile' },

            // Swinging Crystals: pendulum-style movers
            { x: 3700, y: 400, width: 130, height: 24, type: 'moving', axis: 'x', range: 180, speed: 1.6, tile: 'platform6_tile' },
            { x: 4200, y: 340, width: 130, height: 24, type: 'moving', axis: 'x', range: 180, speed: 1.6, timeOffset: 1.3, tile: 'platform6_tile' },
            { x: 4550, y: 80, width: 48, height: 48, type: 'anchor' },
            { x: 4700, y: 450, width: 300, height: 24, type: 'static', tile: 'platform5_tile' },

            // Ridge Spine: thin high walkway
            { x: 5200, y: 360, width: 700, height: 24, type: 'static', tile: 'platform4_tile' },

            // Gem Grotto: descending then ascending
            { x: 6100, y: 450, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 6450, y: 530, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 6800, y: 450, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 7100, y: 370, width: 200, height: 24, type: 'static', tile: 'platform6_tile' },

            // Crystal Elevator Shafts: fast vertical movers
            { x: 7600, y: 500, width: 120, height: 24, type: 'moving', axis: 'y', range: 200, speed: 2.5, tile: 'platform6_tile' },
            { x: 7950, y: 380, width: 120, height: 24, type: 'moving', axis: 'y', range: 200, speed: 2.5, timeOffset: 1.0, tile: 'platform6_tile' },
            { x: 8200, y: 90, width: 48, height: 48, type: 'anchor' },
            { x: 8300, y: 460, width: 250, height: 24, type: 'static', tile: 'platform5_tile' },

            // Summit Approach
            { x: 8800, y: 380, width: 400, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 9500, y: 460, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 9900, y: 360, width: 180, height: 24, type: 'static', tile: 'platform6_tile' },

            // Peak Traverse: long run to boss
            { x: 10500, y: 430, width: 800, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 11600, y: 350, width: 300, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 12100, y: 460, width: 250, height: 24, type: 'static', tile: 'platform5_tile' },

            // Ridge Crest: final platforms before boss
            { x: 12700, y: 380, width: 140, height: 24, type: 'moving', axis: 'y', range: 120, speed: 2.0, tile: 'platform6_tile' },
            { x: 13100, y: 300, width: 140, height: 24, type: 'moving', axis: 'y', range: 120, speed: 2.0, timeOffset: 1.2, tile: 'platform6_tile' },
            { x: 13600, y: 420, width: 600, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 14500, y: 350, width: 400, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 15100, y: 450, width: 300, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [
            { x: 3100, y: 450 },
            { x: 7200, y: 340 },
            { x: 13800, y: 390 }
        ],
        speedBoosts: [
            { x: 2100, y: 420 },    // Early ridge
            { x: 5900, y: 250 },    // High chasm
            { x: 10800, y: 330 }    // Upper ledges
        ],
        damageBoosts: [
            { x: 4500, y: 520 },    // Crystal area
            { x: 8600, y: 470 },    // Mushroom section
            { x: 15100, y: 420 }    // Just before boss
        ],
        skunkPowerups: [
            { x: 2800, y: 470 },   // Temple gate skunk ammo
            { x: 7800, y: 380 }    // Mountain shrine skunk ammo
        ],
        enemyConfig: {
            spawnInterval: 1.4,
            maxEnemies: 11,
            aggression: 1.25,
            allowedTypes: ['SECOND_BASIC', 'THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 7-2: RIDGE SHOWDOWN
    // =========================================================
    {
        name: "Eagle Ridge Playoff",
        id: "level_7_boss",
        width: 5000,
        completion: { bossTriggerX: 4200, exitX: 4900 },
        boss: {
            type: "BOSS7",
            taunt: "Nobody gets past me to the championship!",
            defeatLine: "I thought the King was keeping the tour safe. I was wrong.",
            spritePrefix: "caddie_crusher",
            spawnX: 4480,
            spawnY: 520,
            healthMultiplier: 14.5,
            speedMultiplier: 1.15,
            attackDamageMultiplier: 2.1
        },
        background: 'bg_mountains',
        music: ['cave_ambient', 'ambient_cave_loop', 'action_theme'],
        spawnPoints: [
            { x: 200, y: 300 },
            { x: 'right', y: 300 }
        ],
        platforms: [
            { x: 0, y: 610, width: 5000, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 300, y: 530, width: 260, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 850, y: 430, width: 220, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1400, y: 330, width: 200, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 1800, y: 360, width: 130, height: 24, type: 'moving', axis: 'y', range: 180, speed: 2.2, tile: 'platform6_tile' },
            { x: 2000, y: 470, width: 280, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 2600, y: 370, width: 240, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 3200, y: 510, width: 260, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 3800, y: 400, width: 240, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 4300, y: 490, width: 280, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [],
        speedBoosts: [{ x: 1050, y: 390 }],
        damageBoosts: [{ x: 2800, y: 330 }],
        skunkPowerups: [{ x: 2100, y: 430 }],
        enemyConfig: {
            spawnInterval: 1.6,
            maxEnemies: 7,
            aggression: 1.3,
            allowedTypes: ['SECOND_BASIC', 'THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 8-1: ABYSSAL CAVERNS — THE RUN
    // =========================================================
    {
        name: "Devil's Dogleg",
        id: "level_8",
        storyIntro: ["The King knows Chip is coming and sends Sand Trap to ambush him.",
            "This time, there's no pretense of a fair match."],
        width: 16000,
        completion: { exitX: 15900 },
        background: 'bg_alleyway',
        music: ['cave_ambient', 'ambient_cave_loop'],
        spawnPoints: [
            { x: 'right', y: 300 },
            { x: 'left', y: 300 },
            { x: 1600, y: 300 },
            { x: 3200, y: 300 },
            { x: 4800, y: 300 },
            { x: 6400, y: 300 },
            { x: 8000, y: 300 },
            { x: 9600, y: 300 },
            { x: 11200, y: 300 },
            { x: 12800, y: 300 },
            { x: 14400, y: 300 }
        ],
        platforms: [
            { x: 0, y: 600, width: 2600, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 3050, y: 590, width: 3000, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 6550, y: 610, width: 3200, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 10250, y: 600, width: 5750, height: 40, type: 'static', tile: 'ground3_tile' },
            // Burn through the sealed passage; the nearby shield restocks spent shots.
            { x: 4300, y: -720, width: 90, height: 1120, type: 'wall', material: 'solid' },
            { x: 4300, y: 400, width: 90, height: 190, type: 'wall', material: 'vine', ammoRefill: { x: 4120, y: 550 } },
            { x: 4300, y: 590, width: 90, height: 310, type: 'wall', material: 'solid' },
            // Abyssal Caverns: perilous gaps, narrow bridges, treacherous drops
            // Threshold: rocky ledges at the abyss entrance
            { x: 200, y: 520, width: 220, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 600, y: 430, width: 150, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 950, y: 520, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 1300, y: 440, width: 250, height: 24, type: 'static', tile: 'platform4_tile' },

            // Stalactite Drops: fast vertical movers simulating falling rocks
            { x: 1800, y: 380, width: 100, height: 24, type: 'moving', axis: 'y', range: 220, speed: 3.0, tile: 'platform4_tile' },
            { x: 2100, y: 320, width: 100, height: 24, type: 'moving', axis: 'y', range: 220, speed: 3.0, timeOffset: 1.0, tile: 'platform4_tile' },
            { x: 2400, y: 440, width: 280, height: 24, type: 'static', tile: 'platform4_tile' },

            // Bone Bridge: very long narrow crossing over void
            { x: 2900, y: 500, width: 900, height: 24, type: 'static', tile: 'platform4_tile' },

            // Lava Shelf: wide shelf then descending
            { x: 4000, y: 420, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 4400, y: 350, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 4800, y: 440, width: 250, height: 24, type: 'static', tile: 'platform5_tile' },

            // Pendulum Crossing: horizontal movers over gaps
            { x: 5300, y: 480, width: 120, height: 24, type: 'moving', axis: 'x', range: 160, speed: 2.2, tile: 'platform4_tile' },
            { x: 5800, y: 380, width: 120, height: 24, type: 'moving', axis: 'x', range: 160, speed: 2.2, timeOffset: 1.5, tile: 'platform4_tile' },
            { x: 6200, y: 90, width: 48, height: 48, type: 'anchor' },
            { x: 6300, y: 480, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },

            // Mushroom Shelf: alternating heights
            { x: 6800, y: 530, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 7100, y: 430, width: 160, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 7400, y: 330, width: 160, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 7700, y: 430, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 8050, y: 530, width: 250, height: 24, type: 'static', tile: 'platform5_tile' },

            // Abyss Crossing: triple vertical movers
            { x: 8500, y: 450, width: 110, height: 24, type: 'moving', axis: 'y', range: 170, speed: 2.4, tile: 'platform4_tile' },
            { x: 8850, y: 350, width: 110, height: 24, type: 'moving', axis: 'y', range: 170, speed: 2.4, timeOffset: 0.7, tile: 'platform4_tile' },
            { x: 9200, y: 450, width: 110, height: 24, type: 'moving', axis: 'y', range: 170, speed: 2.4, timeOffset: 1.4, tile: 'platform4_tile' },
            { x: 9450, y: 110, width: 48, height: 48, type: 'anchor' },

            // Deep Shelf: safety platform
            { x: 9600, y: 400, width: 500, height: 24, type: 'static', tile: 'platform4_tile' },

            // Final Descent: steep drops to boss approach
            { x: 10400, y: 350, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 10800, y: 450, width: 300, height: 24, type: 'static', tile: 'platform5_tile' },
            // An isolated trophy perch is reached by swinging from the descent shelf.
            { x: 11200, y: 80, width: 48, height: 48, type: 'anchor', ammoRefill: { x: 10600, y: 560 } },
            { x: 11500, y: 180, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },

            // Boss Gauntlet
            { x: 12300, y: 460, width: 140, height: 24, type: 'moving', axis: 'x', range: 140, speed: 2.2, tile: 'platform4_tile' },
            { x: 12500, y: 380, width: 140, height: 24, type: 'moving', axis: 'x', range: 140, speed: 2.2, timeOffset: 1.0, tile: 'platform4_tile' },
            { x: 13100, y: 470, width: 700, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 14100, y: 400, width: 400, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 14800, y: 500, width: 350, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [
            { x: 2100, y: 420 },
            { x: 7700, y: 470 },
            { x: 11580, y: 140 }
        ],
        speedBoosts: [
            { x: 1500, y: 520 },    // Early depths
            { x: 5300, y: 420 },    // Mid section
            { x: 9500, y: 420 },    // Floating crystals
            { x: 13200, y: 450 }    // Late section
        ],
        damageBoosts: [
            { x: 3700, y: 370 },    // Underground section
            { x: 8600, y: 470 },    // Grove area
            { x: 12200, y: 430 },   // Upper section
            { x: 15200, y: 420 }    // Pre-boss
        ],
        skunkPowerups: [
            { x: 2900, y: 480 },   // Lava cavern skunk ammo
            { x: 7600, y: 410 },   // Volcanic vent skunk ammo
            { x: 4120, y: 550 },
            { x: 10600, y: 560 }
        ],
        enemyConfig: {
            spawnInterval: 1.2,
            maxEnemies: 12,
            aggression: 1.4,
            allowedTypes: ['THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 8-2: ABYSS SHOWDOWN
    // =========================================================
    {
        name: "Dogleg Playoff",
        id: "level_8_boss",
        width: 5000,
        completion: { bossTriggerX: 4200, exitX: 4900 },
        boss: {
            type: "BOSS8",
            taunt: "He said to make it look like an accident.",
            defeatLine: "I was sent to stop you. I won't stop you reaching the final.",
            spritePrefix: "sand_trap",
            spawnX: 4480,
            spawnY: 520,
            healthMultiplier: 15.5,
            speedMultiplier: 1.2,
            attackDamageMultiplier: 2.2
        },
        background: 'bg_alleyway',
        music: ['cave_ambient', 'ambient_cave_loop'],
        spawnPoints: [
            { x: 200, y: 300 },
            { x: 'right', y: 300 }
        ],
        platforms: [
            { x: 0, y: 600, width: 5000, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 250, y: 520, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 700, y: 420, width: 170, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1200, y: 320, width: 160, height: 24, type: 'moving', axis: 'y', range: 180, speed: 2.5, tile: 'platform4_tile' },
            { x: 1750, y: 460, width: 220, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2300, y: 350, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2900, y: 480, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 3450, y: 380, width: 160, height: 24, type: 'moving', axis: 'y', range: 180, speed: 2.5, timeOffset: 1.0, tile: 'platform4_tile' },
            { x: 4000, y: 500, width: 240, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 4500, y: 420, width: 220, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [],
        speedBoosts: [{ x: 900, y: 380 }],
        damageBoosts: [{ x: 2700, y: 310 }],
        skunkPowerups: [{ x: 2000, y: 420 }],
        enemyConfig: {
            spawnInterval: 1.4,
            maxEnemies: 7,
            aggression: 1.4,
            allowedTypes: ['THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 9-1: NEON NEXUS — THE RUN
    // =========================================================
    {
        name: "Midnight Fairway",
        id: "level_9",
        storyIntro: ["The Scratch King guards the last place in the championship.",
            "Chip needs the final scorecard to expose the rigging to everyone."],
        width: 12000,
        completion: { exitX: 11900 },
        background: 'bg_space',
        music: ['city_theme', 'action_theme', 'gameplay'],
        spawnPoints: [
            { x: 'right', y: 300 },
            { x: 1000, y: 300 },
            { x: 2000, y: 300 },
            { x: 3000, y: 100 },
            { x: 4000, y: 300 },
            { x: 5000, y: 100 },
            { x: 6500, y: 300 },
            { x: 7800, y: 120 },
            { x: 9000, y: 300 },
            { x: 10400, y: 120 }
        ],
        platforms: [
            { x: 0, y: 590, width: 2300, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 2750, y: 580, width: 2600, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 5800, y: 600, width: 2500, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 8750, y: 590, width: 3250, height: 40, type: 'static', tile: 'ground3_tile' },
            // Sealed circuit gates require a stun shot followed by a bomb.
            { x: 3900, y: -720, width: 90, height: 1120, type: 'wall', material: 'solid' },
            { x: 3900, y: 400, width: 90, height: 180, type: 'wall', material: 'shock', ammoRefill: { x: 3720, y: 540 } },
            { x: 3900, y: 580, width: 90, height: 320, type: 'wall', material: 'solid' },
            { x: 6800, y: -720, width: 90, height: 1120, type: 'wall', material: 'solid' },
            { x: 6800, y: 400, width: 90, height: 200, type: 'wall', material: 'rock', ammoRefill: { x: 6620, y: 560 } },
            { x: 6800, y: 600, width: 90, height: 300, type: 'wall', material: 'solid' },
            // Neon Nexus: dense urban obstacle course, lots of moving parts
            // Entrance Scaffolding
            { x: 180, y: 510, width: 200, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 520, y: 420, width: 160, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 850, y: 330, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 1200, y: 430, width: 250, height: 24, type: 'static', tile: 'platform2_tile' },

            // Data Stream: fast horizontal movers in sequence
            { x: 1650, y: 480, width: 110, height: 24, type: 'moving', axis: 'x', range: 140, speed: 2.5, tile: 'platform5_tile' },
            { x: 2000, y: 380, width: 110, height: 24, type: 'moving', axis: 'x', range: 140, speed: 2.5, timeOffset: 0.7, tile: 'platform5_tile' },
            { x: 2350, y: 480, width: 110, height: 24, type: 'moving', axis: 'x', range: 140, speed: 2.5, timeOffset: 1.4, tile: 'platform5_tile' },

            // Server Room: tight alternating heights
            { x: 2700, y: 400, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2640, y: 100, width: 48, height: 48, type: 'anchor' },
            { x: 3050, y: 510, width: 150, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 3350, y: 400, width: 150, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 3650, y: 300, width: 200, height: 24, type: 'static', tile: 'platform5_tile' },

            // Nexus Core: hub with surrounding platforms
            { x: 4000, y: 460, width: 600, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 4200, y: 340, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },

            // Hologram Bridge: vertical movers across a gap
            { x: 4800, y: 400, width: 100, height: 24, type: 'moving', axis: 'y', range: 180, speed: 2.8, tile: 'platform5_tile' },
            { x: 5100, y: 320, width: 100, height: 24, type: 'moving', axis: 'y', range: 180, speed: 2.8, timeOffset: 0.9, tile: 'platform5_tile' },
            { x: 5400, y: 400, width: 100, height: 24, type: 'moving', axis: 'y', range: 180, speed: 2.8, timeOffset: 1.8, tile: 'platform5_tile' },

            // Neon Catwalk
            { x: 5700, y: 480, width: 400, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 5580, y: 70, width: 48, height: 48, type: 'anchor' },

            // Circuit Board: zigzag descent
            { x: 6300, y: 400, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 6650, y: 500, width: 180, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 7000, y: 400, width: 180, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 7350, y: 300, width: 220, height: 24, type: 'static', tile: 'platform5_tile' },

            // Firewall: mixed movers gauntlet
            { x: 7800, y: 460, width: 100, height: 24, type: 'moving', axis: 'x', range: 100, speed: 2.0, tile: 'platform5_tile' },
            { x: 8100, y: 360, width: 100, height: 24, type: 'moving', axis: 'y', range: 120, speed: 2.3, tile: 'platform5_tile' },
            { x: 8450, y: 460, width: 250, height: 24, type: 'static', tile: 'platform2_tile' },

            // Terminal Run: boss approach
            { x: 8900, y: 380, width: 350, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 8620, y: 90, width: 48, height: 48, type: 'anchor' },
            { x: 9500, y: 480, width: 500, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 10200, y: 400, width: 300, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 10700, y: 500, width: 350, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 11200, y: 420, width: 280, height: 24, type: 'static', tile: 'platform5_tile' }
        ],
        idols: [
            { x: 2800, y: 370 },
            { x: 5900, y: 450 },
            { x: 9700, y: 450 }
        ],
        speedBoosts: [
            { x: 1300, y: 470 },    // Early nexus
            { x: 4900, y: 370 },    // Mid section
            { x: 8500, y: 400 }     // Late nexus
        ],
        damageBoosts: [
            { x: 2700, y: 370 },    // Early boost
            { x: 5600, y: 470 },    // Mid nexus
            { x: 9700, y: 470 },    // Late section
            { x: 11200, y: 430 }    // Just before boss
        ],
        skunkPowerups: [
            { x: 2700, y: 490 },   // Storm ruins skunk ammo
            { x: 7300, y: 430 },   // Thunder peak skunk ammo
            { x: 3720, y: 540 },
            { x: 6620, y: 560 }
        ],
        enemyConfig: {
            spawnInterval: 1.5,
            maxEnemies: 10,
            aggression: 1.25,
            allowedTypes: ['THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 9-2: NEXUS SHOWDOWN
    // =========================================================
    {
        name: "Midnight Playoff",
        id: "level_9_boss",
        width: 4000,
        completion: { bossTriggerX: 3200, exitX: 3900 },
        boss: {
            type: "BOSS9",
            taunt: "The final's fixed. You can't beat a rigged scorecard.",
            defeatLine: "The last scorecard is public now. The players will know the truth.",
            spritePrefix: "scratch_king",
            spawnX: 3480,
            spawnY: 520,
            healthMultiplier: 16.5,
            speedMultiplier: 1.2,
            attackDamageMultiplier: 2.3
        },
        background: 'bg_space',
        music: ['city_theme', 'action_theme', 'gameplay'],
        spawnPoints: [
            { x: 200, y: 300 },
            { x: 'right', y: 300 }
        ],
        platforms: [
            { x: 0, y: 590, width: 4000, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 200, y: 510, width: 200, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 650, y: 410, width: 160, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1100, y: 310, width: 150, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 1600, y: 450, width: 240, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 2100, y: 350, width: 160, height: 24, type: 'moving', axis: 'x', range: 130, speed: 2.2, tile: 'platform5_tile' },
            { x: 2700, y: 470, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 3100, y: 370, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
            { x: 3500, y: 460, width: 200, height: 24, type: 'static', tile: 'platform4_tile' }
        ],
        idols: [],
        speedBoosts: [{ x: 800, y: 370 }],
        damageBoosts: [{ x: 2600, y: 330 }],
        skunkPowerups: [{ x: 1750, y: 410 }],
        enemyConfig: {
            spawnInterval: 1.4,
            maxEnemies: 8,
            aggression: 1.4,
            allowedTypes: ['THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 10-1: FINAL SHOWDOWN — THE RUN
    // =========================================================
    {
        name: "Championship Course",
        id: "level_10",
        storyIntro: ["Chip brings the recovered scorecards to the King's championship.",
            "With every player watching, this match will decide who owns the tour."],
        width: 12000,
        completion: { exitX: 11900 },
        background: 'bg_final',
        music: ['boss_theme', 'action_theme', 'city_theme'],
        spawnPoints: [
            { x: 'right', y: 300 },
            { x: 1000, y: 300 },
            { x: 2000, y: 300 },
            { x: 3000, y: 100 },
            { x: 4000, y: 300 },
            { x: 5000, y: 100 },
            { x: 6500, y: 300 },
            { x: 7800, y: 120 },
            { x: 9000, y: 300 },
            { x: 10400, y: 120 }
        ],
        platforms: [
            { x: 0, y: 580, width: 2100, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 2600, y: 570, width: 2500, height: 40, type: 'static', tile: 'ground2_tile' },
            { x: 5600, y: 590, width: 2400, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 8500, y: 580, width: 3500, height: 40, type: 'static', tile: 'ground2_tile' },
            // The championship tests all three ball types in sequence.
            { x: 3300, y: -720, width: 90, height: 1120, type: 'wall', material: 'solid' },
            { x: 3300, y: 400, width: 90, height: 170, type: 'wall', material: 'rock', ammoRefill: { x: 3120, y: 530 } },
            { x: 3300, y: 570, width: 90, height: 330, type: 'wall', material: 'solid' },
            { x: 6300, y: -720, width: 90, height: 1120, type: 'wall', material: 'solid' },
            { x: 6300, y: 400, width: 90, height: 190, type: 'wall', material: 'vine', ammoRefill: { x: 6120, y: 550 } },
            { x: 6300, y: 590, width: 90, height: 310, type: 'wall', material: 'solid' },
            { x: 9300, y: -720, width: 90, height: 1120, type: 'wall', material: 'solid' },
            { x: 9300, y: 400, width: 90, height: 180, type: 'wall', material: 'shock', ammoRefill: { x: 9120, y: 540 } },
            { x: 9300, y: 580, width: 90, height: 320, type: 'wall', material: 'solid' },
            // Final Showdown: the hardest platforming, every trick used
            // War Zone Entry: tight quick hops
            { x: 150, y: 500, width: 160, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 450, y: 400, width: 130, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 750, y: 310, width: 130, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 1050, y: 400, width: 160, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1350, y: 500, width: 200, height: 24, type: 'static', tile: 'platform2_tile' },

            // Gauntlet Run: fast movers in both axes
            { x: 1750, y: 420, width: 100, height: 24, type: 'moving', axis: 'y', range: 200, speed: 3.0, tile: 'platform5_tile' },
            { x: 2050, y: 340, width: 100, height: 24, type: 'moving', axis: 'x', range: 160, speed: 2.8, tile: 'platform5_tile' },
            { x: 2400, y: 450, width: 100, height: 24, type: 'moving', axis: 'y', range: 200, speed: 3.0, timeOffset: 1.0, tile: 'platform5_tile' },
            { x: 2520, y: 100, width: 48, height: 48, type: 'anchor' },
            { x: 2700, y: 380, width: 220, height: 24, type: 'static', tile: 'platform4_tile' },

            // Crumbling Fortress: ascending then descending
            { x: 3100, y: 480, width: 150, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 3400, y: 380, width: 150, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 3700, y: 280, width: 180, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 4050, y: 380, width: 150, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 4350, y: 480, width: 250, height: 24, type: 'static', tile: 'platform2_tile' },

            // Death Bridge: long narrow with movers on each side
            { x: 4800, y: 420, width: 100, height: 24, type: 'moving', axis: 'x', range: 100, speed: 2.4, tile: 'platform5_tile' },
            { x: 5100, y: 350, width: 500, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 5480, y: 70, width: 48, height: 48, type: 'anchor' },
            { x: 5750, y: 420, width: 100, height: 24, type: 'moving', axis: 'x', range: 100, speed: 2.4, timeOffset: 1.2, tile: 'platform5_tile' },

            // Chaos Zone: mixed elevation with fast movers
            { x: 6100, y: 500, width: 180, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 6450, y: 400, width: 100, height: 24, type: 'moving', axis: 'y', range: 160, speed: 2.6, tile: 'platform5_tile' },
            { x: 6750, y: 300, width: 200, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 7100, y: 400, width: 100, height: 24, type: 'moving', axis: 'y', range: 160, speed: 2.6, timeOffset: 0.8, tile: 'platform5_tile' },
            { x: 7400, y: 500, width: 200, height: 24, type: 'static', tile: 'platform2_tile' },

            // Tower Ascent: steep vertical climb
            { x: 7800, y: 460, width: 120, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 8000, y: 360, width: 120, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 8200, y: 260, width: 160, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 8400, y: 90, width: 48, height: 48, type: 'anchor' },

            // Arena Approach: final stretch to the boss
            { x: 8600, y: 380, width: 400, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 9200, y: 480, width: 300, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 9700, y: 380, width: 250, height: 24, type: 'static', tile: 'platform6_tile' },
            { x: 10150, y: 480, width: 500, height: 24, type: 'static', tile: 'platform4_tile' },
            // Swing from the last shelf to the isolated championship trophy.
            { x: 10750, y: 80, width: 48, height: 48, type: 'anchor', ammoRefill: { x: 10000, y: 540 } },
            { x: 11050, y: 180, width: 200, height: 24, type: 'static', tile: 'platform4_tile' }
        ],
        idols: [
            { x: 2300, y: 270 },
            { x: 7600, y: 390 },
            { x: 11120, y: 140 }
        ],
        speedBoosts: [
            { x: 1300, y: 470 },    // Early final stretch
            { x: 3600, y: 470 },    // Mid section
            { x: 6950, y: 290 },    // Rooftop
            { x: 9700, y: 470 }     // Late section
        ],
        damageBoosts: [
            { x: 2300, y: 370 },    // Early power
            { x: 5100, y: 470 },    // Mid boost
            { x: 8500, y: 400 },    // Pre-final
            { x: 10900, y: 530 },   // Late boost
            { x: 11300, y: 430 }    // Just before final boss
        ],
        skunkPowerups: [
            { x: 2500, y: 500 },   // Void entrance skunk ammo
            { x: 7500, y: 440 },   // Shadow chamber skunk ammo
            { x: 3120, y: 530 },
            { x: 6120, y: 550 },
            { x: 9120, y: 540 },
            { x: 10000, y: 540 }
        ],
        enemyConfig: {
            spawnInterval: 1.3,
            maxEnemies: 12,
            aggression: 1.35,
            allowedTypes: ['THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    },

    // =========================================================
    // STAGE 10-2: FINAL CONFRONTATION
    // =========================================================
    {
        name: "The Final Putt",
        id: "level_10_boss",
        width: 5000,
        completion: { bossTriggerX: 4200, exitX: 4900 },
        boss: {
            type: "BOSS10",
            taunt: "This is my tour, Savage. You'll never take it!",
            reply: "Then it's time to give it back.",
            defeatLine: "I rigged the tour. Let the players decide what happens next.",
            spawnX: 4480,
            spawnY: 520,
            arena: { left: 4150, right: 4900, checkpointX: 4250, checkpointY: 516 },
            healthMultiplier: 19.0,
            speedMultiplier: 1.25,
            attackDamageMultiplier: 2.5
        },
        background: 'bg_final',
        music: ['action_theme', 'city_theme'],
        spawnPoints: [
            { x: 200, y: 300 },
            { x: 'right', y: 300 }
        ],
        platforms: [
            { x: 0, y: 580, width: 5000, height: 40, type: 'static', tile: 'ground3_tile' },
            { x: 200, y: 500, width: 180, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 650, y: 400, width: 150, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 1100, y: 300, width: 140, height: 24, type: 'moving', axis: 'y', range: 200, speed: 3.0, tile: 'platform5_tile' },
            { x: 1700, y: 440, width: 200, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 2250, y: 340, width: 160, height: 24, type: 'moving', axis: 'x', range: 150, speed: 2.8, tile: 'platform5_tile' },
            { x: 2850, y: 470, width: 200, height: 24, type: 'static', tile: 'platform2_tile' },
            { x: 3400, y: 370, width: 160, height: 24, type: 'moving', axis: 'y', range: 200, speed: 3.0, timeOffset: 1.0, tile: 'platform5_tile' },
            { x: 4000, y: 490, width: 260, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 4300, y: 485, width: 140, height: 24, type: 'static', tile: 'platform4_tile' },
            { x: 4500, y: 400, width: 200, height: 24, type: 'static', tile: 'platform2_tile' }
        ],
        idols: [],
        speedBoosts: [{ x: 850, y: 360 }],
        damageBoosts: [{ x: 2700, y: 300 }],
        skunkPowerups: [{ x: 1900, y: 400 }],
        enemyConfig: {
            spawnInterval: 1.2,
            maxEnemies: 8,
            aggression: 1.5,
            allowedTypes: ['THIRD_BASIC', 'FOURTH_BASIC', 'FIFTH_BASIC']
        }
    }
];

// Give the post-tutorial campaign courses more horizontal breathing room while
// preserving their layouts: platforms, pickups, and triggers share one scale.
const LEVEL_LENGTH_SCALE = 1.2;
const stretchLevelHorizontally = (level, scale) => {
    const scaleX = value => typeof value === 'number' ? Math.round(value * scale) : value;

    level.width = scaleX(level.width);
    if (level.completion) {
        for (const key of ['exitX', 'bossTriggerX']) {
            if (typeof level.completion[key] === 'number') {
                level.completion[key] = scaleX(level.completion[key]);
            }
        }
    }
    if (level.boss && typeof level.boss.spawnX === 'number') {
        level.boss.spawnX = scaleX(level.boss.spawnX);
    }
    if (level.boss && level.boss.arena) {
        for (const key of ['left', 'right', 'checkpointX']) {
            level.boss.arena[key] = scaleX(level.boss.arena[key]);
        }
    }
    for (const point of level.spawnPoints || []) {
        point.x = scaleX(point.x);
    }
    for (const platform of level.platforms || []) {
        platform.x = scaleX(platform.x);
        if (typeof platform.width === 'number') platform.width = scaleX(platform.width);
        if (platform.axis === 'x') {
            if (typeof platform.range === 'number') platform.range = scaleX(platform.range);
            if (typeof platform.speed === 'number') platform.speed /= scale;
        }
        if (platform.ammoRefill && typeof platform.ammoRefill.x === 'number') {
            platform.ammoRefill.x = scaleX(platform.ammoRefill.x);
        }
    }
    for (const field of ['idols', 'speedBoosts', 'damageBoosts', 'skunkPowerups']) {
        for (const point of level[field] || []) point.x = scaleX(point.x);
    }
};

const tutorialLevels = new Set(['level_1', 'level_1_boss', 'level_2', 'level_2_boss']);
LEVEL_CONFIGS.forEach(level => {
    if (!tutorialLevels.has(level.id)) stretchLevelHorizontally(level, LEVEL_LENGTH_SCALE);
});

// --- SURVIVAL MODE ARENA ---
// Compact fighting arena used exclusively for Survival Mode.
// No boss, no exit — enemies come in escalating waves until the player falls.
const SURVIVAL_ARENA_CONFIG = {
    name: "Endless Back Nine",
    id: "survival_arena",
    width: 2800,
    height: 780,
    background: 'bg_2',
    music: ['city_theme', 'action_theme', 'gameplay'],
    spawnPoints: [
        { x: 'right', y: 300 },
        { x: 'left',  y: 300 },
        { x: 2800,    y: 300 },
        { x: -50,     y: 300 }
    ],
    platforms: [
        // Ground
        { x: 0,    y: 660, width: 2800, height: 40, type: 'static', tile: 'ground3_tile' },
        // Lower-mid platforms
        { x: 80,   y: 520, width: 280, height: 24, type: 'static', tile: 'platform2_tile' },
        { x: 600,  y: 480, width: 260, height: 24, type: 'static', tile: 'platform2_tile' },
        { x: 1150, y: 520, width: 280, height: 24, type: 'static', tile: 'platform4_tile' },
        { x: 1700, y: 480, width: 260, height: 24, type: 'static', tile: 'platform2_tile' },
        { x: 2300, y: 520, width: 280, height: 24, type: 'static', tile: 'platform2_tile' },
        // Upper platforms
        { x: 380,  y: 360, width: 220, height: 24, type: 'static', tile: 'platform4_tile' },
        { x: 900,  y: 320, width: 220, height: 24, type: 'static', tile: 'platform4_tile' },
        { x: 1450, y: 360, width: 220, height: 24, type: 'static', tile: 'platform4_tile' },
        { x: 2000, y: 320, width: 220, height: 24, type: 'static', tile: 'platform4_tile' },
        // High platforms
        { x: 680,  y: 210, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
        { x: 1620, y: 210, width: 180, height: 24, type: 'static', tile: 'platform5_tile' },
        // Permanent grapple routes for Survival Hookshot play
        { x: 500,  y: 64, width: 48, height: 48, type: 'anchor' },
        { x: 1050, y: 64, width: 48, height: 48, type: 'anchor' },
        { x: 1600, y: 64, width: 48, height: 48, type: 'anchor' },
        { x: 2150, y: 64, width: 48, height: 48, type: 'anchor' }
    ],
    enemyConfig: {
        spawnInterval: 2.5,
        maxEnemies: 5,
        aggression: 1.0,
        allowedTypes: ['BASIC', 'FAST_BASIC']
    }
};
