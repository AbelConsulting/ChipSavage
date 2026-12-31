const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.join(__dirname, '..');

function loadCampaignLevels() {
    const context = vm.createContext({ console, Math });
    vm.runInContext(fs.readFileSync(path.join(root, 'js', 'levelData.js'), 'utf8'), context);
    return vm.runInContext('LEVEL_CONFIGS', context);
}

function loadEnemyManager() {
    const context = vm.createContext({
        console,
        Math,
        Utils: { randomInt: min => min },
        __err(source, error) { throw error; }
    });
    vm.runInContext(`
        globalThis.Config = { DEBUG: false };
        globalThis.Enemy = class {
            constructor(x, y, enemyType) {
                this.x = x;
                this.y = y;
                this.enemyType = enemyType;
                this.width = 65;
                this.height = 65;
                this.speed = 100;
                this.attackCooldown = 2;
                this.detectionRange = 300;
                this.attackRange = 80;
                this.facingRight = false;
            }
        };
    `, context);
    vm.runInContext(fs.readFileSync(path.join(root, 'js', 'enemyManager.js'), 'utf8'), context);
    return vm.runInContext('new EnemyManager()', context);
}

test('campaign spawn points stay away from entries, exits, and boss triggers', () => {
    for (const stage of loadCampaignLevels()) {
        assert.ok(stage.spawnPoints.length >= 2, stage.id);
        const spawnEndX = typeof stage.completion.bossTriggerX === 'number'
            ? Math.min(stage.completion.exitX, stage.completion.bossTriggerX)
            : stage.completion.exitX;
        for (const point of stage.spawnPoints) {
            assert.equal(typeof point.x, 'number', `${stage.id} has a boundary spawn`);
            assert.ok(point.x >= 1000, `${stage.id} spawns near its entry at ${point.x}`);
            assert.ok(point.x <= spawnEndX - 1000,
                `${stage.id} spawns near its exit or boss gate at ${point.x}`);
        }
    }
});

test('campaign spawns choose a safe point near the player, not at either level edge', () => {
    const manager = loadEnemyManager();
    manager.allowedEnemyTypes = ['BASIC'];
    manager.spawnEnemy({
        width: 5000,
        completionConfig: { exitX: 4900, bossTriggerX: 3000 },
        spawnPoints: [
            { x: 100, y: 300 },
            { x: 1200, y: 300 },
            { x: 1900, y: 300 },
            { x: 3000, y: 300 },
            { x: 4000, y: 300 }
        ]
    }, { x: 1000, width: 64 });

    assert.equal(manager.enemies.length, 1);
    assert.equal(manager.enemies[0].x, 1900);
});

test('campaign spawns wait rather than appearing next to the player', () => {
    const manager = loadEnemyManager();
    manager.allowedEnemyTypes = ['BASIC'];
    manager.spawnEnemy({
        width: 5000,
        completionConfig: { exitX: 4900 },
        spawnPoints: [{ x: 2000, y: 300 }]
    }, { x: 2000, width: 64 });

    assert.equal(manager.enemies.length, 0);
});

test('survival keeps its existing edge-spawn behavior', () => {
    const manager = loadEnemyManager();
    manager.allowedEnemyTypes = ['BASIC'];
    manager.spawnEnemy({
        width: 2800,
        spawnPoints: [{ x: 'right', y: 300 }]
    });

    assert.equal(manager.enemies.length, 1);
    assert.equal(manager.enemies[0].x, 2850);
});
