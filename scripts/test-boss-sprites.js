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
        for (const prefix of ['boss', 'boss1', 'boss2', 'gopher', 'basic']) {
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

test('Municipal boss uses boss1 sheets for all four animations without changing combat', () => {
    const { boss, manager, stage, loader } = setup();
    assert.equal(stage.boss.spritePrefix, 'boss1');
    assert.equal(boss.enemyType, 'BOSS');
    assert.equal(boss.width, 128);
    assert.equal(boss.height, 128);
    for (const state of ['idle', 'walk', 'attack', 'hurt']) {
        assert.equal(boss.animations[state].spriteSheet, loader.getSprite(`boss1_${state}`));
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

test('Greenskeeper uses boss2 artwork, level three uses original artwork, and basic enemies are unchanged', () => {
    const context = setup();
    vm.runInContext(`
        globalThis.first = new EnemyManager().spawnBoss(LEVEL_CONFIGS.find(s => s.id === 'level_1_boss').boss);
        globalThis.third = new EnemyManager().spawnBoss(LEVEL_CONFIGS.find(s => s.id === 'level_3_boss').boss);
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
    assert.equal(context.third.animations.idle.spriteSheet, context.loader.getSprite('boss_idle'));
    assert.equal(context.third.animations.walk.spriteSheet, context.loader.getSprite('boss_walk'));
    assert.equal(context.third.animations.attack.spriteSheet, context.loader.getSprite('boss_attack1'));
    assert.equal(context.third.animations.hurt.spriteSheet, context.loader.getSprite('boss_hurt'));
    assert.equal(context.basic.animations.idle.spriteSheet, context.loader.getSprite('basic_idle'));
    context.boss.loadSprites();
    assert.equal(context.boss.animations.attack.spriteSheet, context.loader.getSprite('boss1_attack'));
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
