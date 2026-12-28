const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

function setup() {
    const context = vm.createContext({
        console,
        __err(...args) { throw new Error(args.join(' ')); }
    });
    for (const name of ['config', 'utils', 'spriteLoader', 'levelData', 'enemy', 'enemyManager']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', `${name}.js`), 'utf8'), context);
    }
    vm.runInContext(`
        globalThis.loader = spriteLoader;
        for (const prefix of ['boss', 'boss1', 'boss2', 'gopher', 'divot_king', 'basic', ...CHAMPION_SPRITE_PREFIXES]) {
            for (const state of ['idle', 'walk', 'attack', 'attack1', 'throw', 'hurt']) {
                spriteLoader.sprites[prefix + '_' + state] = { width: 512, height: 128 };
            }
            delete spriteLoader.sprites.boss2_walk;
            spriteLoader.sprites.boss2_run = { width: 512, height: 128 };
            spriteLoader.sprites.boss2_jump = { width: 512, height: 128 };
        }
        spriteLoader._ready = true;
        globalThis.stage = LEVEL_CONFIGS.find(s => s.id === 'level_2_boss');
        globalThis.manager = new EnemyManager();
        globalThis.boss = manager.spawnBoss(stage.boss, stage);
    `, context);
    return context;
}

test('fifth enemy sprites render larger per animation without changing its hitbox', () => {
    const context = setup();
    vm.runInContext(`
        for (const state of ['idle', 'walk', 'attack', 'hurt']) {
            spriteLoader.sprites['fifth_' + state] = { width: 512, height: 128 };
        }
        globalThis.fifth = new Enemy(100, 200, 'FIFTH_BASIC');
        fifth.facingRight = true;
        globalThis.drawCalls = [];
        for (const state of ['idle', 'walk', 'attack', 'hurt']) {
            fifth.animations[state].draw = (...args) => drawCalls.push(args.slice(1));
        }
        globalThis.canvasContext = new Proxy({}, {
            get: (target, key) => key in target ? target[key] : () => {},
            set: () => true
        });
        for (const state of ['idle', 'walk', 'attack', 'hurt']) {
            fifth.animationState = state;
            fifth.currentAnimation = fifth.animations[state];
            fifth.draw(canvasContext);
        }
    `, context);

    const scales = [1.25, 1.18, 1.12, 1];
    for (const [index, scale] of scales.entries()) {
        const spriteSize = 65 * scale;
        assert.deepEqual(JSON.parse(JSON.stringify(context.drawCalls[index])), [
            100 - (spriteSize - 65) / 2,
            200 - (spriteSize - 65),
            spriteSize,
            spriteSize,
            false
        ]);
    }
    assert.equal(context.fifth.width, 65);
    assert.equal(context.fifth.height, 65);
    assert.equal(context.fifth.y + context.fifth.height, 265);
});

test('Municipal boss uses Big Iron artwork and the ground-slam combat type', () => {
    const { boss, manager, stage, loader } = setup();
    assert.equal(stage.boss.spritePrefix, 'big_iron');
    assert.equal(boss.enemyType, 'BOSS2');
    assert.equal(boss.bossAbility, 'groundSlam');
    assert.equal(boss.width, 128);
    assert.equal(boss.height, 128);
    for (const state of ['idle', 'walk', 'attack', 'hurt']) {
        assert.equal(boss.animations[state].spriteSheet, loader.getSprite(`big_iron_${state}`));
        assert.equal(boss.animations[state].frameCount, 4);
    }
    const context = setup();
    vm.runInContext(`
        globalThis.original = new EnemyManager().spawnBoss({ ...stage.boss, spritePrefix: undefined }, stage);
    `, context);
    for (const key of ['enemyType', 'health', 'maxHealth', 'speed', 'attackDamage', 'attackRange', 'attackWindup', 'attackCooldown', 'x', 'y']) {
        assert.equal(boss[key], context.original[key], key);
    }
    assert.equal(manager.spawnBoss(stage.boss, stage), boss);
    assert.equal(manager.enemies.length, 1);
});

test('Divot King sheets are preloaded, transparent, and packaged as four complete frames', async () => {
    const sharp = require('sharp');
    const { loader } = setup();
    const loaded = new Map();
    loader.loadSprite = async (name, assetPath) => { loaded.set(name, assetPath.split('?')[0]); };
    await loader.loadAllSprites();
    for (const state of ['idle', 'attack', 'throw', 'hurt']) {
        const key = `divot_king_${state}`;
        const relative = `assets/sprites/enemies/${key}.png`;
        assert.equal(loaded.get(key), relative);
        assert.equal(loader.expectedFrames[key], 4);
        const bytes = fs.readFileSync(path.join(__dirname, '..', relative));
        assert.deepEqual(fs.readFileSync(path.join(__dirname, '..', 'www', relative)), bytes);
        const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        assert.equal(info.width, 512);
        assert.equal(info.height, 128);
        const frames = new Set();
        for (let frame = 0; frame < 4; frame++) {
            let visible = 0;
            const pixels = [];
            for (let y = 0; y < 128; y++) {
                for (let x = 0; x < 128; x++) {
                    const i = (y * 512 + frame * 128 + x) * 4;
                    if (data[i + 3] > 60) visible++;
                    if (x === 0 || x === 127 || y === 0 || y === 127) {
                        assert.equal(data[i + 3], 0, `${key} frame ${frame} touches its boundary`);
                    }
                    pixels.push(data[i], data[i + 1], data[i + 2], data[i + 3]);
                }
            }
            assert.ok(visible > 1000, `${key} frame ${frame} is empty`);
            frames.add(Buffer.from(pixels).toString('base64'));
        }
        assert.equal(frames.size, 4, `${key} contains repeated frames`);
    }
});

test('Divot King poses follow the combat tells and preserve the falling crown', () => {
    const context = setup();
    vm.runInContext(`
        globalThis.finalStage = LEVEL_CONFIGS.find(s => s.id === 'level_10_boss');
        globalThis.king = new EnemyManager().spawnBoss(finalStage.boss, finalStage);
    `, context);
    const { king, loader } = context;
    const calls = [];
    const clips = [];
    const ctx = new Proxy({
        drawImage: (...args) => calls.push(args),
        clip: (...args) => clips.push(args),
        createLinearGradient: () => ({ addColorStop() {} })
    }, {
        get: (target, key) => key in target ? target[key] : () => {},
        set: (target, key, value) => { target[key] = value; return true; }
    });
    const pose = (phase, timer, sheet, sourceX) => {
        calls.length = 0;
        king.divotPhase = phase;
        king.divotTimer = timer;
        king.drawDivotKing(ctx);
        assert.equal(calls[0][0], loader.getSprite(`divot_king_${sheet}`));
        assert.equal(calls[0][1], sourceX);
    };
    assert.equal(king.animations.idle.spriteSheet, loader.getSprite('divot_king_idle'));
    pose('sweep_windup', 0.7, 'attack', 0);
    pose('sweep_windup', 0.1, 'attack', 128);
    pose('sweep', 0.17, 'attack', 256);
    pose('barrage_windup', 0.7, 'throw', 0);
    pose('barrage_windup', 0.1, 'throw', 128);
    king.divotRecoveryAttack = 'barrage';
    pose('recovery', 1.2, 'throw', 256);
    king.defeatProgress = 0.5;
    pose('defeated', 0, 'hurt', 0);
    assert.equal(calls.length, 2);
    assert.equal(calls[1][1], 40);
    assert.ok(clips.some(args => args[0] === 'evenodd'));
    calls.length = 0;
    king.divotPhase = 'burrow';
    king.drawDivotKing(ctx);
    assert.equal(calls.length, 0);
    loader.sprites.divot_king_attack = { width: 512, height: 128, _isPlaceholder: true };
    king.divotPhase = 'sweep_windup';
    king.divotTimer = 0.1;
    king.drawDivotKing(ctx);
    assert.equal(calls.length, 0);
});

test('Pine Valley playoff spawns the gopher in the arena with its own artwork', () => {
    const context = setup();
    vm.runInContext(`
        globalThis.run = LEVEL_CONFIGS.find(s => s.id === 'level_1');
        globalThis.playoff = LEVEL_CONFIGS.find(s => s.id === 'level_1_boss');
        globalThis.gopher = new EnemyManager().spawnBoss(playoff.boss, playoff);
    `, context);
    const { run, playoff, gopher, loader } = context;
    assert.equal(run.boss, undefined);
    assert.equal(playoff.boss.spritePrefix, 'gopher');
    assert.equal(gopher.bossName, 'THE GOPHER');
    assert.equal(gopher.bossTitle, 'Caddie of Pine Valley');
    assert.equal(gopher.enemyType, 'BOSS');
    assert.equal(gopher.bossAbility, 'charge');
    assert.ok(playoff.completion.bossTriggerX < gopher.x);
    assert.ok(gopher.x + gopher.width < playoff.completion.exitX);
    const platform = playoff.platforms.find(p => p.type === 'static' && p.x <= gopher.x &&
        p.x + p.width >= gopher.x + gopher.width && p.y === 610);
    assert.ok(platform);
    assert.equal(gopher.y + gopher.height, platform.y);
    for (const state of ['idle', 'walk', 'attack', 'hurt']) {
        assert.equal(gopher.animations[state].spriteSheet, loader.getSprite(`gopher_${state}`));
        assert.equal(gopher.animations[state].frameCount, 4);
    }
});

test('gopher sheets are transparent, preloaded, and packaged as four 128px frames', async () => {
    const sharp = require('sharp');
    const { loader } = setup();
    const loaded = new Map();
    loader.loadSprite = async (name, assetPath) => { loaded.set(name, assetPath.split('?')[0]); };
    await loader.loadAllSprites();
    for (const state of ['idle', 'walk', 'attack', 'hurt']) {
        const key = `gopher_${state}`;
        const relative = `assets/sprites/enemies/${key}.png`;
        assert.equal(loaded.get(key), relative);
        assert.equal(loader.expectedFrames[key], 4);
        const animation = loader.createAnimation(key, 4);
        assert.equal(animation.frameWidth, 128);
        assert.equal(animation.frameStride, 128);
        const bytes = fs.readFileSync(path.join(__dirname, '..', relative));
        assert.deepEqual(fs.readFileSync(path.join(__dirname, '..', 'www', relative)), bytes);
        const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        assert.equal(info.width, 512);
        assert.equal(info.height, 128);
        for (let frame = 0; frame < 4; frame++) {
            assert.equal(data[frame * 128 * 4 + 3], 0);
            let opaque = 0;
            let vest = 0;
            for (let y = 0; y < 128; y++) {
                for (let x = frame * 128; x < (frame + 1) * 128; x++) {
                    const i = (y * 512 + x) * 4;
                    if (data[i + 3] > 0) {
                        opaque++;
                        if (data[i + 1] > data[i] * 1.2 && data[i + 1] > data[i + 2] * 1.2) vest++;
                    }
                }
            }
            assert.ok(opaque > 1000, `${key} frame ${frame} is empty`);
            assert.ok(vest > 30, `${key} frame ${frame} lost its green outfit`);
        }
    }
});

test('alternate and original boss artwork remain available, and basic enemies are unchanged', () => {
    const context = setup();
    vm.runInContext(`
        globalThis.first = new EnemyManager().spawnBoss({ type: 'BOSS', spritePrefix: 'boss2' });
        globalThis.original = new EnemyManager().spawnBoss({
            type: 'BOSS'
        });
        globalThis.basic = new Enemy(0, 0);
    `, context);
    for (const state of ['idle', 'attack', 'hurt', 'jump']) {
        assert.equal(context.first.animations[state].spriteSheet, context.loader.getSprite(`boss2_${state}`));
    }
    assert.equal(context.first.animations.walk.spriteSheet, context.loader.getSprite('boss2_run'));
    for (const key of ['enemyType', 'health', 'maxHealth', 'speed', 'attackDamage', 'attackRange', 'attackWindup', 'attackCooldown', 'bossAbility', 'x', 'y']) {
        assert.equal(context.first[key], context.original[key], key);
    }
    assert.equal(context.original.animations.idle.spriteSheet, context.loader.getSprite('boss_idle'));
    assert.equal(context.original.animations.walk.spriteSheet, context.loader.getSprite('boss_walk'));
    assert.equal(context.original.animations.attack.spriteSheet, context.loader.getSprite('boss_attack1'));
    assert.equal(context.original.animations.hurt.spriteSheet, context.loader.getSprite('boss_hurt'));
    assert.equal(context.basic.animations.idle.spriteSheet, context.loader.getSprite('basic_idle'));
    context.boss.loadSprites();
    assert.equal(context.boss.animations.attack.spriteSheet, context.loader.getSprite('big_iron_attack'));
});

test('the eight courses spawn their themed champions with the expected abilities and animations', () => {
    const context = setup();
    const champions = [
        ['THE BIG IRON', 'groundSlam', 'big_iron'],
        ['RANGE RAT', 'rapidStrike', 'range_rat'],
        ['SLICE KING', 'projectile', 'slice_king'],
        ['BOGEYMAN', 'teleport', 'bogeyman'],
        ['DR DIVOT', 'summon', 'dr_divot'],
        ['CADDIE CRUSHER', 'crystalBarrage', 'caddie_crusher'],
        ['SAND TRAP', 'charge', 'sand_trap'],
        ['THE SCRATCH KING', 'projectile', 'scratch_king']
    ];
    for (const [index, [name, ability, prefix]] of champions.entries()) {
        context.stageId = `level_${index + 2}_boss`;
        vm.runInContext(`
            globalThis.championStage = LEVEL_CONFIGS.find(s => s.id === stageId);
            globalThis.champion = new EnemyManager().spawnBoss(championStage.boss, championStage);
        `, context);
        const { champion, championStage, loader } = context;
        assert.equal(champion.enemyType, `BOSS${index + 2}`);
        assert.equal(champion.bossName, name);
        assert.equal(champion.bossAbility, ability);
        for (const state of ['idle', 'walk', 'attack', 'hurt']) {
            assert.equal(champion.animations[state].spriteSheet, loader.getSprite(`${prefix}_${state}`));
            assert.equal(champion.animations[state].frameCount, 4);
        }
        assert.ok(championStage.completion.bossTriggerX < champion.x);
        assert.ok(champion.x + champion.width < championStage.completion.exitX);
        champion._startBossSpecial({ x: champion.x - 200, y: champion.y, width: 64, height: 64 });
        assert.equal(champion.bossSpecialActive, true, name);
    }
});

test('Big Iron slam hits on both sides and restores its normal attack without changing base damage', () => {
    const { boss, manager } = setup();
    const damage = boss.attackDamage;
    const player = {
        x: 930, y: 606, width: 32, height: 64,
        getRect() { return { x: this.x, y: this.y, width: this.width, height: this.height }; },
        takeDamage(value) { this.damage = value; return true; }
    };
    const level = {
        width: 4000, height: 720,
        platforms: [{ x: 0, y: 670, width: 4000 }],
        checkPlatformCollision(rect) {
            return rect.y + rect.height >= 670
                ? { collided: true, landingY: 670 - rect.height }
                : { collided: false };
        }
    };
    boss.x = 1000;
    boss.y = 542;
    boss.velocityY = 0;
    boss.bossEntranceDone = true;
    boss.bossSpecialActive = true;
    boss.bossSpecialTimer = 1;
    boss._bossSlamPhase = 'fall';
    boss._updateBossSpecial(0.016, player, level);
    boss.update(0.016, player, level);
    assert.equal(boss.attackHitbox.x, boss.x - 80);
    assert.equal(boss.attackHitbox.y, boss.y + boss.height - 40);
    assert.equal(manager.checkEnemyAttacks(player).damage, Math.floor(damage * 1.5));
    assert.equal(player.damage, Math.floor(damage * 1.5));
    assert.equal(boss.attackDamage, damage);
    player.x = 100;
    boss.bossSpecialCooldown = 5;
    boss.update(0.31, player, level);
    assert.equal(boss._bossSlamImpactActive, false);
    assert.equal(boss.attackHitbox.width, 120);
    assert.equal(boss.attackDamage, damage);
});

test('rapid and projectile specials warn before they become dangerous', () => {
    for (const [type, label] of [
        ['BOSS3', 'COMBO!'],
        ['BOSS4', 'INCOMING!'],
        ['BOSS7', 'BARRAGE!'],
        ['BOSS9', 'INCOMING!']
    ]) {
        const context = setup();
        context.type = type;
        vm.runInContext(`globalThis.champion = new EnemyManager().spawnBoss({ type, spawnX: 1000, spawnY: 542 });`, context);
        const { champion } = context;
        const player = {
            x: 1300, y: 606, width: 64, height: 64,
            getRect() { return { x: this.x, y: this.y, width: this.width, height: this.height }; }
        };
        const level = {
            width: 4000, height: 720,
            platforms: [{ x: 0, y: 670, width: 4000 }],
            checkPlatformCollision(rect) {
                return rect.y + rect.height >= 670
                    ? { collided: true, landingY: 670 - rect.height }
                    : { collided: false };
            }
        };
        champion.bossEntranceDone = true;
        champion.state = 'CHASE';
        const damage = champion.attackDamage;
        champion._startBossSpecial(player);
        assert.equal(champion._bossTelegraph().label, label);
        champion.hitStunTimer = 1;
        champion.update(0.2, player, level);
        assert.equal(champion._bossSpecialWindup, 0.6);
        champion.hitStunTimer = 0;
        champion.isGolfHit = true;
        champion.skunkTimer = 1;
        champion.update(0.2, player, level);
        assert.equal(champion._bossSpecialWindup, 0.6);
        assert.equal(champion.thrownProjectiles.length, 0);
        champion.isGolfHit = false;
        champion.update(0.3, player, level);
        assert.equal(champion._bossTelegraph().label, label);
        assert.equal(champion.isAttacking, false);
        assert.equal(champion.thrownProjectiles.length, 0);
        champion.update(0.31, player, level);
        champion.update(0.02, player, level);
        assert.equal(champion._bossSpecialWindup, 0);
        assert.equal(champion.attackDamage, damage);
        if (type === 'BOSS3') assert.ok(champion._bossRapidHits > 0);
        else assert.ok(champion.thrownProjectiles.length > 0);
    }
});

test('boss warnings describe existing charge, slam, teleport and final-boss tells', () => {
    const context = setup();
    const { boss } = context;
    boss.bossEntranceDone = true;
    boss.bossSpecialActive = true;
    boss._bossSlamPhase = 'jump';
    assert.equal(boss._bossTelegraph().label, 'SLAM! JUMP!');
    boss.bossAbility = 'charge';
    boss._bossChargeWindup = 0.4;
    boss.bossChargeDirX = -1;
    assert.equal(boss._bossTelegraph().label, '<<< CHARGE');
    boss.bossAbility = 'teleport';
    boss._bossTeleportPhase = 'wait';
    boss._bossTeleportOldX = 0;
    boss._bossTeleportOldY = 500;
    assert.equal(boss._bossTelegraph().x, boss.width / 2);
    assert.equal(boss._bossTelegraph().label, 'TELEPORT!');
    boss.health = 0;
    assert.equal(boss._bossTelegraph(), null);

    vm.runInContext(`globalThis.king = new EnemyManager().spawnBoss({ type: 'BOSS10' });`, context);
    context.king.bossEntranceDone = true;
    for (const [phase, label] of [
        ['burrow_windup', 'BURROW!'],
        ['barrage_windup', 'INCOMING!'],
        ['sweep_windup', 'SWEEP!'],
        ['shockwave_windup', 'SHOCKWAVE!']
    ]) {
        context.king.divotPhase = phase;
        assert.equal(context.king._bossTelegraph().label, label);
    }
    context.king.divotPhase = 'recovery';
    assert.equal(context.king._bossTelegraph(), null);
});

test('champion sheets are preloaded, transparent, and packaged with four visible frames', async () => {
    const sharp = require('sharp');
    const { loader } = setup();
    const loaded = new Map();
    loader.loadSprite = async (name, assetPath) => { loaded.set(name, assetPath.split('?')[0]); };
    await loader.loadAllSprites();
    for (const prefix of ['big_iron', 'range_rat', 'slice_king', 'bogeyman', 'dr_divot', 'caddie_crusher', 'sand_trap', 'scratch_king']) {
        for (const state of ['idle', 'walk', 'attack', 'hurt']) {
            const key = `${prefix}_${state}`;
            const relative = `assets/sprites/enemies/${key}.png`;
            assert.equal(loaded.get(key), relative);
            assert.equal(loader.expectedFrames[key], 4);
            const bytes = fs.readFileSync(path.join(__dirname, '..', relative));
            assert.deepEqual(fs.readFileSync(path.join(__dirname, '..', 'www', relative)), bytes);
            const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
            assert.equal(info.width, 512);
            assert.equal(info.height, 128);
            for (let frame = 0; frame < 4; frame++) {
                assert.equal(data[frame * 128 * 4 + 3], 0, `${key} frame ${frame} background`);
                let opaque = 0;
                for (let y = 0; y < 128; y++) {
                    for (let x = frame * 128; x < (frame + 1) * 128; x++) {
                        if (data[(y * 512 + x) * 4 + 3] > 0) opaque++;
                    }
                }
                assert.ok(opaque > 1000 && opaque < 10000, `${key} frame ${frame} coverage: ${opaque}`);
            }
        }
    }
});

test('alternate boss artwork uses jump/run states while retaining attack and hurt priority', () => {
    const context = setup();
    vm.runInContext(`
        globalThis.first = new EnemyManager().spawnBoss({ type: 'BOSS', spritePrefix: 'boss2' });
    `, context);
    const first = context.first;
    first.velocityY = -100;
    first.velocityX = 100;
    first.updateAnimation(0.016);
    assert.equal(first.currentAnimation, first.animations.jump);
    first.isAttacking = true;
    first.updateAnimation(0.016);
    assert.equal(first.currentAnimation, first.animations.attack);
    first.hitStunTimer = 0.2;
    first.updateAnimation(0.016);
    assert.equal(first.currentAnimation, first.animations.hurt);
    first.hitStunTimer = 0;
    first.isAttacking = false;
    first.velocityY = 0;
    first.updateAnimation(0.016);
    assert.equal(first.currentAnimation, first.animations.walk);
    first.velocityX = 0;
    first.updateAnimation(0.016);
    assert.equal(first.currentAnimation, first.animations.idle);
    first.loadSprites();
    assert.equal(first.animations.walk.spriteSheet, context.loader.getSprite('boss2_run'));
});

test('right-facing enemy artwork flips only when the enemy faces left', () => {
    const context = setup();
    vm.runInContext(`
        globalThis.flipResults = [];
        globalThis.directionEnemy = new Enemy(0, 0, 'BASIC');
        directionEnemy.currentAnimation = {
            spriteSheet: {},
            draw(ctx, x, y, width, height, flipHorizontal) {
                flipResults.push(flipHorizontal);
            }
        };
        globalThis.noopContext = new Proxy({}, {
            get(target, key) {
                if (!(key in target)) target[key] = () => {};
                return target[key];
            }
        });
        directionEnemy.facingRight = true;
        directionEnemy.draw(noopContext);
        directionEnemy.facingRight = false;
        directionEnemy.draw(noopContext);
    `, context);

    assert.deepEqual(Array.from(context.flipResults), [false, true]);
});

test('boss2 sheets are preloaded as four 128px frames and packaged byte-for-byte', async () => {
    const { loader } = setup();
    const loaded = new Map();
    loader.loadSprite = async (name, assetPath) => { loaded.set(name, assetPath.split('?')[0]); };
    await loader.loadAllSprites();
    for (const state of ['idle', 'run', 'jump', 'attack', 'hurt']) {
        const key = `boss2_${state}`;
        const relative = path.join('assets', 'sprites', 'enemies', `${key}.png`);
        assert.equal(loaded.get(key), `assets/sprites/enemies/${key}.png`);
        assert.equal(loader.expectedFrames[key], 4);
        const animation = loader.createAnimation(key, 4);
        assert.equal(animation.frameWidth, 128);
        assert.equal(animation.frameStride, 128);
        assert.equal(animation.frameOffset, 0);
        const bytes = fs.readFileSync(path.join(__dirname, '..', relative));
        assert.equal(bytes.readUInt32BE(16), 512);
        assert.equal(bytes.readUInt32BE(20), 128);
        assert.deepEqual(fs.readFileSync(path.join(__dirname, '..', 'www', relative)), bytes);
    }
});

test('boss1 preload names, frame counts and packaged assets match the new artwork', async () => {
    const { loader: spriteLoader } = setup();
    const loaded = new Map();
    spriteLoader.loadSprite = async (name, assetPath) => { loaded.set(name, assetPath.split('?')[0]); };
    await spriteLoader.loadAllSprites();
    for (const state of ['idle', 'walk', 'attack', 'hurt']) {
        const key = `boss1_${state}`;
        const relative = `assets/sprites/enemies/${key}.png`;
        assert.equal(loaded.get(key), relative);
        assert.equal(spriteLoader.expectedFrames[key], 4);
        const animation = spriteLoader.createAnimation(key, 4);
        assert.equal(animation.frameWidth, 128);
        assert.equal(animation.frameStride, 128);
        assert.equal(animation.frameOffset, 0);
        const bytes = fs.readFileSync(path.join(__dirname, '..', relative));
        assert.equal(bytes.readUInt32BE(16), 512);
        assert.equal(bytes.readUInt32BE(20), 128);
        assert.deepEqual(fs.readFileSync(path.join(__dirname, '..', 'www', relative)), bytes);
    }
    for (const name of ['enemy', 'enemyManager', 'spriteLoader', 'levelData']) {
        assert.equal(
            fs.readFileSync(path.join(__dirname, '..', 'www', 'js', `${name}.js`), 'utf8'),
            fs.readFileSync(path.join(__dirname, '..', 'js', `${name}.js`), 'utf8')
        );
    }
});
