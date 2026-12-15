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
        for (const prefix of ['boss', 'boss1', 'boss2', 'gopher', 'basic', ...CHAMPION_SPRITE_PREFIXES]) {
            for (const state of ['idle', 'walk', 'attack', 'attack1', 'hurt']) {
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

test('Pine Valley gopher encounter spawns on the final ground and uses its own artwork', () => {
    const context = setup();
    vm.runInContext(`
        globalThis.run = LEVEL_CONFIGS.find(s => s.id === 'level_1');
        globalThis.gopher = new EnemyManager().spawnBoss(run.boss, run);
    `, context);
    const { run, gopher, loader } = context;
    assert.equal(run.boss.spritePrefix, 'gopher');
    assert.equal(gopher.bossName, 'THE GOPHER');
    assert.equal(gopher.bossTitle, 'Caddie of Pine Valley');
    assert.equal(gopher.enemyType, 'BOSS');
    assert.equal(gopher.bossAbility, 'charge');
    assert.ok(run.completion.bossTriggerX > 12370);
    assert.ok(run.completion.bossTriggerX < gopher.x);
    assert.ok(gopher.x + gopher.width < run.completion.exitX);
    const ground = run.platforms.find(p => p.type === 'static' && p.x <= gopher.x &&
        p.x + p.width >= run.completion.exitX && p.y === 670);
    assert.ok(ground);
    assert.equal(gopher.y + gopher.height, ground.y);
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

test('Greenskeeper and original boss artwork remain available, and basic enemies are unchanged', () => {
    const context = setup();
    vm.runInContext(`
        globalThis.first = new EnemyManager().spawnBoss(LEVEL_CONFIGS.find(s => s.id === 'level_1_boss').boss);
        globalThis.original = new EnemyManager().spawnBoss({
            ...LEVEL_CONFIGS.find(s => s.id === 'level_1_boss').boss,
            spritePrefix: undefined, bossName: undefined
        });
        globalThis.basic = new Enemy(0, 0);
    `, context);
    assert.equal(context.first.bossName, 'THE GREENSKEEPER');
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

test('Greenskeeper uses jump/run states while retaining attack and hurt priority', () => {
    const context = setup();
    vm.runInContext(`
        globalThis.first = new EnemyManager().spawnBoss(LEVEL_CONFIGS.find(s => s.id === 'level_1_boss').boss);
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
