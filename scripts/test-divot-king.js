const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

function setup() {
    const root = path.join(__dirname, '..');
    const context = vm.createContext({ console, __err(...args) { throw new Error(args.join(' ')); } });
    for (const name of ['config', 'utils', 'spriteLoader', 'levelData', 'enemy', 'enemyManager', 'game']) {
        vm.runInContext(fs.readFileSync(path.join(root, 'js', `${name}.js`), 'utf8'), context);
    }
    vm.runInContext(`
        globalThis.stage = LEVEL_CONFIGS.find(stage => stage.id === 'level_10_boss');
        globalThis.manager = new EnemyManager();
        globalThis.boss = manager.spawnBoss(stage.boss);
        globalThis.baseHealth = Config.ENEMY_HEALTH;
        globalThis.first = LEVEL_CONFIGS.find(stage => stage.id === 'level_1_boss');
        globalThis.game = Object.create(Game.prototype);
        globalThis.rectCollision = Utils.rectCollision;
    `, context);
    const level = {
        width: context.stage.width,
        height: 720,
        bossConfig: context.stage.boss,
        spawnPoints: context.stage.spawnPoints,
        checkPlatformCollision(rect) {
            return rect.y + rect.height >= 580
                ? { collided: true, landingY: 580 - rect.height }
                : { collided: false };
        }
    };
    const player = {
        x: context.stage.boss.arena.left + 100, y: 516, width: 64, height: 64,
        getRect() { return { x: this.x, y: this.y, width: this.width, height: this.height }; },
        takeDamage() { return true; }
    };
    context.boss.y = 452;
    return { ...context, level, player };
}

function advanceUntil(boss, player, level, phase, limit = 15) {
    for (let t = 0; t < limit; t += 0.02) {
        boss.update(0.02, player, level);
        if (boss.divotPhase === phase) return;
    }
    assert.fail(`did not reach ${phase}; current phase ${boss.divotPhase}`);
}

test('final stage spawns a distinct boss without changing the first champion', () => {
    const { boss, stage, baseHealth, first } = setup();
    assert.equal(stage.boss.type, 'BOSS10');
    assert.equal(boss.bossName, 'THE DIVOT KING');
    assert.equal(boss.isBossType(), true);
    assert.equal(boss.maxHealth, Math.floor(baseHealth * stage.boss.healthMultiplier));
    assert.equal(first.boss.bossName, 'THE GOPHER');
});

test('burrow telegraphs a moving, low hitbox and leaves a damageable recovery', () => {
    const { boss, player, level, manager } = setup();
    advanceUntil(boss, player, level, 'burrow_windup');
    assert.equal(boss.isAttackDamageActive(), false);
    const startX = boss.x;
    advanceUntil(boss, player, level, 'burrow');
    boss.update(0.1, player, level);
    assert.ok(boss.x < startX);
    assert.equal(boss.isAttackDamageActive(), true);
    player.x = boss.x + 30;
    assert.equal(manager.checkEnemyAttacks(player).hit, true);
    player.y = boss.y;
    assert.equal(manager.checkEnemyAttacks(player).hit, false);
    advanceUntil(boss, player, level, 'recovery');
    assert.equal(boss.isAttackDamageActive(), false);
    const hp = boss.health;
    boss.takeDamage(10, 1, { knockback: 0, hitStun: 0 });
    assert.equal(boss.health, hp - 10);
});

test('barrage follows a tell, creates arcing projectiles, and sweep has a recovery', () => {
    const { boss, player, level } = setup();
    advanceUntil(boss, player, level, 'barrage_windup');
    assert.equal(boss.thrownProjectiles.length, 0);
    advanceUntil(boss, player, level, 'recovery');
    assert.equal(boss.thrownProjectiles.length, 3);
    const projectile = boss.thrownProjectiles[0];
    const initialVy = projectile.velocityY;
    boss.update(0.1, player, level);
    assert.ok(projectile.velocityY > initialVy);
    advanceUntil(boss, player, level, 'sweep_windup');
    assert.equal(boss.isAttackDamageActive(), false);
    advanceUntil(boss, player, level, 'sweep');
    assert.equal(boss.isAttackDamageActive(), true);
    assert.equal(boss.attackHitbox.height, 42);
    advanceUntil(boss, player, level, 'recovery');
    assert.equal(boss.isAttackDamageActive(), false);
});

test('enraged burrow leads to a faster sweep and a longer recovery', () => {
    const { boss, player, level } = setup();
    boss.health = boss.maxHealth * 0.5;
    advanceUntil(boss, player, level, 'emerge');
    assert.equal(boss.bossEnraged, true);
    advanceUntil(boss, player, level, 'sweep_windup');
    advanceUntil(boss, player, level, 'sweep');
    assert.ok(boss.divotTimer <= 0.22);
    advanceUntil(boss, player, level, 'recovery');
    assert.ok(boss.divotTimer >= 1.7);
    boss.hitStunTimer = 0.4;
    boss.divotPhase = 'sweep';
    boss.divotTimer = 0.2;
    boss.update(0.02, player, level);
    assert.equal(boss.isAttackDamageActive(), false);
    assert.equal(boss.divotTimer, 0.2);
});

test('the boss remains bounded and is removed by the normal defeat pipeline', () => {
    const { boss, player, level, manager } = setup();
    boss.bossEntranceDone = true;
    boss.x = boss.arena.right - boss.width;
    boss.divotDirection = 1;
    boss.divotPhase = 'burrow';
    boss.divotTimer = 1;
    boss.update(0.1, player, level);
    assert.equal(boss.x, boss.arena.right - boss.width);
    boss.x = boss.arena.left;
    boss.divotDirection = -1;
    boss.update(0.1, player, level);
    assert.equal(boss.x, boss.arena.left);
    assert.equal(manager.getBoss(), boss);
    boss.takeDamage(boss.health, 1, { knockback: 0, hitStun: 0 });
    manager.spawningEnabled = false;
    manager.update(0.02, player, level);
    assert.equal(manager.getBoss(), null);
    assert.equal(manager.enemiesDefeated, 1);
});

test('phase two warns before sending jumpable turf waves in both directions', () => {
    const { boss, player, level, rectCollision } = setup();
    boss.health = boss.maxHealth * 0.6;
    boss.bossEntranceDone = true;
    boss.divotNextAttack = 3;
    advanceUntil(boss, player, level, 'shockwave_windup');
    assert.equal(boss.bossPhase, 2);
    assert.equal(boss.thrownProjectiles.length, 0);
    boss.update(0.5, player, level);
    assert.equal(boss.thrownProjectiles.length, 0);
    advanceUntil(boss, player, level, 'recovery');
    assert.equal(boss.thrownProjectiles.length, 2);
    const [left, right] = boss.thrownProjectiles;
    assert.ok(left.velocityX < 0 && right.velocityX > 0);
    const rect = { x: left.x - left.width / 2, y: left.y - left.height / 2, width: left.width, height: left.height };
    assert.equal(rectCollision(rect, { x: left.x - 20, y: 516, width: 40, height: 64 }), true);
    assert.equal(rectCollision(rect, { x: left.x - 20, y: 430, width: 40, height: 64 }), false);
    const y = left.y;
    boss.update(0.1, player, level);
    assert.equal(left.y, y);
    assert.equal(left.velocityY, 0);
    assert.ok(boss.divotTimer > 1);
});

test('the last phase chains a burrow, sweep and warned shockwave before recovery', () => {
    const { boss, player, level } = setup();
    boss.health = boss.maxHealth * 0.25;
    advanceUntil(boss, player, level, 'emerge');
    assert.equal(boss.bossPhase, 3);
    advanceUntil(boss, player, level, 'sweep');
    advanceUntil(boss, player, level, 'shockwave_windup');
    assert.equal(boss.thrownProjectiles.length, 0);
    assert.equal(boss.isAttackDamageActive(), false);
    advanceUntil(boss, player, level, 'recovery');
    assert.equal(boss.thrownProjectiles.length, 2);
    assert.ok(boss.divotTimer >= 1.9);
});

test('the final arena checkpoint is used only during the active encounter', () => {
    const { game, boss, player, level, stage } = setup();
    Object.assign(game, {
        level, player, gameMode: 'arcade', bossEncountered: true, bossDefeated: false,
        _pendingRespawn: { deathX: stage.boss.arena.right - 100 }
    });
    player.maxHealth = 100;
    boss.health = 400;
    game._performRespawn();
    assert.equal(player.x, stage.boss.arena.checkpointX);
    assert.equal(player.y, stage.boss.arena.checkpointY);
    assert.equal(player.health, 100);
    assert.equal(player.invulnerableTimer, 2);
    assert.equal(boss.health, 400);
    game.bossDefeated = true;
    game._finalBossDefeat = {};
    assert.equal(game._activeBossArena(), stage.boss.arena);
    game._finalBossDefeat = null;
    assert.equal(game._activeBossArena(), null);
    game._pendingRespawn = { deathX: stage.boss.arena.right - 100 };
    game._performRespawn();
    assert.equal(player.x, stage.spawnPoints[0].x);
});
