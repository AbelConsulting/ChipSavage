const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const { loadStage } = require('./reachability.js');

function setup(enemyType = 'BASIC', realManager = false) {
    const context = loadStage('level_1');
    for (const name of ['enemy', 'enemyManager']) {
        vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', `${name}.js`), 'utf8'), context);
    }
    context.enemyType = enemyType;
    vm.runInContext(`
        Enemy.prototype.loadSprites = function () { this.animations = {}; };
        globalThis.enemy = new Enemy(260, 0, enemyType);
        enemy.y = 680 - enemy.height;
        enemy.speed = 0;
        enemy.velocityX = 0;
        globalThis.manager = new EnemyManager();
    `, context);
    const { game, enemy, manager } = context;
    manager.enemies = [enemy];
    manager.spawningEnabled = false;
    manager.tryDropItem = () => {};
    if (!realManager) manager.update = () => {};
    const player = context.newPlayer();
    player.x = 100;
    player.y = 616;
    player.onGround = true;
    player.golfAmmo = 1;
    Object.assign(game, {
        state: 'PLAYING',
        gameMode: 'arcade',
        player,
        enemyManager: manager,
        itemManager: null,
        gameStats: {},
        damageNumbers: [],
        hitSparks: [],
        updateCamera() {},
        _spawnFloatingText() {},
        _spawnHitSparkInstance() {}
    });
    return { context, game, player, enemy, manager };
}

function advance(game, frames = 80) {
    for (let frame = 0; frame < frames; frame++) game.update(1 / 60);
}

for (const [shot, minimumDamage] of [['gold', 30], ['fireball', 45], ['bomb', 45]]) {
    test(`${shot} is a meaningful ranged attack and damages each enemy only once`, () => {
        const { game, player, enemy } = setup();
        const health = enemy.health;
        player.selectGolfShot(shot);
        player.shootGolfProjectile();
        assert.equal(player.golfAmmo, 0);
        advance(game);
        const damage = health - enemy.health;
        assert.ok(damage >= minimumDamage, `${shot} dealt only ${damage}`);
        assert.equal(game.gameStats.golfShotsHit, 1);
        assert.equal(game.gameStats.enemiesHitByGolfShot, 1);
        if (shot === 'gold') assert.equal(enemy.isGolfHit, true);
        if (shot === 'fireball') assert.ok(enemy.burnTimer > 0);
    });
}

test('bombs retain area damage and falloff without repeatedly damaging targets', () => {
    const { context, game, player, enemy, manager } = setup();
    vm.runInContext(`
        globalThis.farEnemy = new Enemy(370, 0, 'BASIC');
        farEnemy.y = 680 - farEnemy.height;
    `, context);
    const farEnemy = context.farEnemy;
    manager.enemies.push(farEnemy);
    const x = enemy.x + enemy.width / 2;
    const y = enemy.y + enemy.height / 2;
    player.createGolfImpact(x, y, 'bomb');
    advance(game);
    const closeDamage = enemy.maxHealth - enemy.health;
    const farDamage = farEnemy.maxHealth - farEnemy.health;
    assert.ok(closeDamage > farDamage && farDamage >= 30);
    assert.equal(game.gameStats.enemiesHitByGolfShot, 2);
});

test('shielded enemies still absorb direct shot damage', () => {
    for (const shot of ['gold', 'fireball', 'bomb']) {
        const { game, player, enemy } = setup('SECOND_BASIC');
        enemy.shieldActive = true;
        const health = enemy.health;
        player.createGolfImpact(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, shot);
        advance(game, 1);
        assert.equal(enemy.health, health, `${shot} bypassed the shield`);
    }
});

test('boss summon shields still halve the increased fireball damage', () => {
    const damage = shielded => {
        const { game, player, enemy } = setup('BOSS10');
        enemy._bossSummonShield = shielded;
        enemy.bossSpecialActive = shielded;
        const health = enemy.health;
        player.createGolfImpact(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 'fireball');
        advance(game, 1);
        return health - enemy.health;
    };
    const full = damage(false);
    assert.ok(full >= 45);
    assert.equal(damage(true), Math.floor(full / 2));
});

test('a hookshot impact damages without changing its grapple effect', () => {
    const { game, player, enemy } = setup();
    const health = enemy.health;
    player.createGolfImpact(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 'hookshot');
    advance(game, 1);
    assert.ok(health - enemy.health >= 30);
    assert.ok(player.velocityX > 0, 'The hook impact should still pull toward the enemy');
});

test('a ranged knockout is removed and counted by the real enemy manager', () => {
    const { game, player, manager } = setup('BASIC', true);
    player.selectGolfShot('bomb');
    player.shootGolfProjectile();
    advance(game);
    assert.equal(manager.enemiesDefeated, 1);
    assert.equal(manager.enemies.length, 0);
    assert.equal(game.gameStats.enemiesDefeated, 1);
});

test('fireball burn finishes a surviving rival through the normal defeat pipeline', () => {
    const { game, player, enemy, manager } = setup('BASIC', true);
    player.selectGolfShot('fireball');
    player.shootGolfProjectile();
    advance(game);
    assert.ok(enemy.health <= 0);
    assert.equal(manager.enemiesDefeated, 1);
});
