const assert = require('node:assert/strict');
const { test } = require('node:test');
const { loadStage, analyzeReachability } = require('./reachability.js');

const shots = { rock: 'bomb', vine: 'fireball', shock: 'gold' };
const gates = [
    ['level_8', 5160, 'vine'],
    ['level_9', 4680, 'shock'],
    ['level_9', 8160, 'rock'],
    ['level_10', 3960, 'rock'],
    ['level_10', 7560, 'vine'],
    ['level_10', 11160, 'shock']
];

function tick(level, player) {
    level.update(1 / 60);
    player.update(1 / 60, level);
}

for (const [id, x, material] of gates) {
    test(`${id} ${material} gate has a usable refill and requires its matching shot`, () => {
        const { level, stage, items, game, newPlayer } = loadStage(id);
        const player = newPlayer();
        game.player = player;
        const gate = level.platforms.find(p => p.type === 'wall' && p.x === x && p.material === material);
        assert.ok(gate);
        assert.ok(stage.skunkPowerups.some(p => p.x === gate.ammoRefill.x && p.y === gate.ammoRefill.y));
        for (let y = -400; y < level.height + 120; y += 8) {
            assert.ok(level.getWallAt({ x, y, width: 64, height: 8 }), `Unsealed bypass at y=${y}`);
        }
        for (const shot of ['gold', 'fireball', 'bomb', 'hookshot'].filter(shot => shot !== shots[material])) {
            assert.equal(level.hitWall(gate, shot).destroyed, false);
        }

        const findShield = () => level.platforms.find(p => level.isShieldTile(p) &&
            p.sourceX === gate.ammoRefill.x && p.sourceY === gate.ammoRefill.y);
        const shield = findShield();
        assert.ok(shield);
        player.x = shield.x - player.width;
        player.y = shield.y + shield.height + 25 - player.height;
        player.facingRight = true;
        player.golfAmmo = 0;
        player.attack();
        game.updateShieldTiles();
        items.update(0.45);
        player.x = shield.x;
        const pickup = items.checkPlayerCollision(player)[0];
        assert.ok(pickup);
        items.applyItemEffect(player, pickup);
        assert.equal(player.golfAmmo, 2);

        // A spent or missed shot must not make the intact gate a softlock.
        player.golfAmmo = 0;
        items.update(1 / 60);
        level.updateProgressionPickups(player, items);
        assert.ok(findShield());
        level.updateProgressionPickups(player, items);
        assert.equal(level.platforms.filter(p => level.isShieldTile(p) &&
            p.sourceX === gate.ammoRefill.x && p.sourceY === gate.ammoRefill.y).length, 1);

        const ground = level.platforms.find(p => p.type === 'static' && p.height === 40 &&
            gate.x > p.x && gate.x < p.x + p.width);
        assert.ok(ground);
        player.x = gate.x - 145;
        player.y = ground.y - player.height;
        player.onGround = true;
        player.golfAmmo = 1;
        player.selectGolfShot(shots[material]);
        player.shootGolfProjectile();
        for (let frame = 0; frame < 120 && level.platforms.includes(gate); frame++) tick(level, player);
        assert.ok(!level.platforms.includes(gate));
        player.keys = { arrowright: true };
        for (let frame = 0; frame < 120 && player.x <= gate.x + gate.width; frame++) tick(level, player);
        assert.ok(player.x > gate.x + gate.width, 'The opened passage must be walkable');
    });
}

for (const [id, startX, startY, anchorX, landingX, delay, releaseX, idolX] of [
    ['level_8', 13200, 450, 13440, 13800, 25, 120, 13896],
    ['level_10', 12660, 480, 12900, 13260, 10, 160, 13344]
]) {
    test(`${id} trophy requires a hookshot and has a repeatable ammo supply`, () => {
        const { context, level, stage, surfaces, reached } = analyzeReachability(id, { startX });
        const landing = surfaces.find(p => p.x === landingX && p.y === 180);
        assert.ok(landing);
        assert.equal(reached.has(landing), false, 'The trophy perch must not be reachable by jumps or climbs');
        const anchor = level.platforms.find(p => p.type === 'anchor' && p.x === anchorX);
        assert.ok(anchor && anchor.ammoRefill);
        const findShield = () => level.platforms.find(p => level.isShieldTile(p) &&
            p.sourceX === anchor.ammoRefill.x && p.sourceY === anchor.ammoRefill.y);
        assert.ok(findShield());
        const player = context.newPlayer();
        player.golfAmmo = 0;
        level.hitWall(findShield(), 'melee');
        level.updateProgressionPickups(player, context.items);
        assert.equal(findShield(), undefined, 'A pending pickup must not be duplicated');
        level.pendingPowerupDrops.length = 0;
        level.updateProgressionPickups(player, context.items);
        assert.ok(findShield(), 'The anchor refill must return after a missed swing');

        const approach = context.newPlayer();
        const shield = findShield();
        approach.x = shield.x;
        approach.y = shield.y + shield.height + 25 - approach.height;
        approach.onGround = true;
        approach.keys = { arrowright: true };
        approach.jump();
        let reachedLaunch = false;
        for (let frame = 0; frame < 180; frame++) {
            if (frame === 10) approach.jump();
            tick(level, approach);
            if (approach.onGround && approach._groundPlatform &&
                approach._groundPlatform.y === startY &&
                startX >= approach._groundPlatform.x &&
                startX <= approach._groundPlatform.x + approach._groundPlatform.width) {
                reachedLaunch = true;
                break;
            }
        }
        assert.ok(reachedLaunch, 'The launch shelf must be reachable from the refill without ammo');

        player.x = startX;
        player.y = startY - player.height;
        player.onGround = true;
        player.golfAmmo = 1;
        player.keys = { arrowright: true };
        player.jump();
        for (let frame = 0; frame < delay; frame++) tick(level, player);
        assert.equal(player.findHookshotTarget(level), anchor);
        player.selectGolfShot('hookshot');
        player.shootGolfProjectile();
        for (let frame = 0; frame < 90 && !player.hookshotSwing; frame++) tick(level, player);
        assert.ok(player.hookshotSwing);
        let released = false;
        let landed = false;
        for (let frame = 0; frame < 180; frame++) {
            if (!released && player.hookshotSwing && player.x > anchor.x + releaseX) {
                player.releaseHookshotSwing(true);
                released = true;
            }
            player.keys = player.x < landing.x + 50 ? { arrowright: true } : { arrowleft: true };
            tick(level, player);
            if (released && player.onGround && player._groundPlatform === landing) {
                landed = true;
                break;
            }
        }
        assert.ok(landed, `Missed trophy perch at ${player.x},${player.y}`);
        const idol = stage.idols.find(p => p.x === idolX);
        assert.ok(idol && idol.x >= landing.x && idol.x <= landing.x + landing.width && idol.y + 40 === landing.y);
        const pickup = context.items.spawnGoldenIdol(idol.x, idol.y);
        player.keys = { arrowright: true };
        let collected = false;
        for (let frame = 0; frame < 120; frame++) {
            tick(level, player);
            if (context.items.checkPlayerCollision(player).includes(pickup)) {
                collected = true;
                break;
            }
        }
        assert.ok(collected, 'The trophy must be collectible from its perch');
        for (let frame = 0; frame < 180 && !(player.onGround && player.y + player.height >= 580); frame++) {
            tick(level, player);
        }
        assert.ok(player.onGround && player.y + player.height >= 580, 'The player must be able to return to the course');
    });
}
