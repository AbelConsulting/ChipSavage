const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const achievementKey = 'chipsavage_achievements_v1';

function setup(values = {}) {
    const storage = new Map(Object.entries(values));
    const events = [];
    const context = vm.createContext({
        console,
        localStorage: {
            getItem: key => storage.has(key) ? storage.get(key) : null,
            setItem: (key, value) => storage.set(key, String(value)),
            removeItem: key => storage.delete(key)
        },
        CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
        dispatchEvent: event => events.push(event),
        setTimeout() {},
        __err(source, error) { throw error; }
    });
    context.window = context;
    for (const file of ['highscores', 'enemyManager', 'game']) {
        let source = fs.readFileSync(path.join(root, 'js', `${file}.js`), 'utf8');
        if (file === 'highscores') source = source.replace(/^import .*;.*$/m, '');
        vm.runInContext(source, context);
    }
    const game = vm.runInContext('Object.create(Game.prototype)', context);
    return { context, game, storage, events, achievements: () => JSON.parse(storage.get(achievementKey) || '{}') };
}

test('resetting local achievements clears lifetime progress without changing other data', () => {
    const keys = [achievementKey, 'achievements', 'totalIdolsCollected', 'fastestCompletion',
        'chipsavage_totalRuns', 'chipsavage_totalEnemiesDefeated',
        'chipsavage_totalBossesDefeated', 'chipsavage_totalPlayTime'];
    const { context, storage } = setup(Object.fromEntries([
        ...keys.map(key => [key, '123']), ['chipsavage_local_save_v1', 'save'], ['scores', 'scores']
    ]));
    const legacy = { unlocked: new Set(['first']), achievements: { first: { unlocked: true } }, queue: [{}] };
    context.game = { achievements: legacy };
    assert.equal(context.Highscores.resetAchievements(), true);
    for (const key of keys) assert.equal(storage.has(key), false, key);
    assert.equal(storage.get('chipsavage_local_save_v1'), 'save');
    assert.equal(storage.get('scores'), 'scores');
    assert.equal(legacy.unlocked.size, 0);
    assert.equal(legacy.achievements.first.unlocked, false);
    assert.equal(legacy.queue.length, 0);
    assert.equal(context.Highscores.checkAchievements({ totalEnemiesDefeated: 0 }).length, 0);
});

test('achievement reset reports storage failures', () => {
    const { context } = setup();
    const warnings = [];
    context.console = { warn: (...args) => warnings.push(args) };
    context.localStorage.removeItem = () => { throw new Error('storage unavailable'); };
    assert.equal(context.Highscores.resetAchievements(), false);
    assert.equal(warnings.length, 1);
});

test('Android back cancels a reset confirmation before leaving settings', () => {
    const clicked = [];
    const elements = {
        'reset-confirm-dialog': { open: true },
        'reset-confirm-cancel': { click: () => clicked.push('cancel') },
        'menu-settings-overlay': { getClientRects: () => [{}] },
        'menu-settings-back': { click: () => clicked.push('settings') }
    };
    const context = vm.createContext({
        window: { addEventListener() {} },
        document: { getElementById: id => elements[id] || null, querySelector: () => null },
        getComputedStyle: () => ({ visibility: 'visible' }),
        console
    });
    vm.runInContext(fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8') +
        '\nglobalThis.app = Object.create(GameApp.prototype);', context);
    assert.equal(context.app._handleNativeBack(), true);
    assert.deepEqual(clicked, ['cancel']);
});

test('a victorious round records lifetime totals once and unlocks cross-run achievements', () => {
    const { context, game, storage, events, achievements } = setup({
        chipsavage_totalEnemiesDefeated: '999',
        chipsavage_totalBossesDefeated: '19',
        chipsavage_totalPlayTime: '3500'
    });
    context.LEVEL_CONFIGS = [{}];
    Object.assign(game, {
        state: 'PLAYING',
        score: 100,
        enemyManager: { enemiesDefeated: 2, _exploderChainKills: 1 },
        player: { comboCount: 0 },
        gameStats: { startTime: Date.now() / 1000 - 120, bossesDefeated: 1, damageTaken: 1, fullTourEligible: true, levelsCompleted: 1 },
        dispatchGameStateChange() {},
        audioManager: { stopMusic() {}, playSound() {} }
    });
    game.victory();
    assert.equal(storage.get('chipsavage_totalEnemiesDefeated'), '1001');
    assert.equal(storage.get('chipsavage_totalBossesDefeated'), '20');
    assert.ok(Number(storage.get('chipsavage_totalPlayTime')) >= 3620);
    for (const id of ['world_saver', 'mass_extinction', 'veteran_hunter', 'time_invested', 'chain_reaction']) {
        assert.equal(achievements()[id].unlocked, true, id);
        assert.equal(events.filter(event => event.detail.id === id).length, 1, id);
    }
    game._finalizeRunStats();
    assert.equal(storage.get('chipsavage_totalEnemiesDefeated'), '1001');
    assert.equal(storage.get('chipsavage_totalBossesDefeated'), '20');
});

test('only an uninterrupted full tour earns completion records and achievements', async () => {
    for (const [start, holes, eligible] of [
        [0, [0, 1, 2], true],
        [2, [2], false],
        [1, [1, 2], false],
        [0, [0, 2], false]
    ]) {
        const { context, game, storage, achievements } = setup({ fastestCompletion: '500' });
        context.LEVEL_CONFIGS = [{ id: 'one' }, { id: 'two' }, { id: 'three' }];
        Object.assign(game, {
            state: 'MENU', height: 720,
            player: { health: 100, height: 40, comboCount: 0 },
            enemyManager: { enemiesDefeated: 0 },
            audioManager: { stopMusic() {}, playSound() {} },
            dispatchGameStateChange() {}, _clearAllInput() {},
            loadLevel(index) { this.currentLevelIndex = index; },
            stopMenuMusic() {}, async ensureLevelMusic() {}, centerCameraOnPlayer() {}
        });
        await game.startGame(start);
        game.gameStats.startTime = Date.now() / 1000 - 120;
        for (const index of holes) {
            game.currentLevelIndex = index;
            game.state = 'PLAYING';
            game.completeLevel();
        }
        game.victory();
        assert.equal(game.gameStats.gameCompleted, eligible, `${start}: ${holes}`);
        assert.equal(game.gameStats.newFastestCompletion, eligible);
        assert.equal(storage.get('fastestCompletion') === '500', !eligible);
        for (const id of ['world_saver', 'flawless_run', 'speed_demon', 'speed_god']) {
            assert.equal(!!achievements()[id]?.unlocked, eligible, `${start}: ${holes}: ${id}`);
        }
        assert.equal(achievements().perfect_level.unlocked, true);
    }
});

test('a slower full tour does not claim a new best time', async () => {
    const { context, game, storage } = setup({ fastestCompletion: '60' });
    context.LEVEL_CONFIGS = [{}];
    Object.assign(game, {
        state: 'PLAYING', score: 0,
        enemyManager: { enemiesDefeated: 0 }, player: { comboCount: 0 },
        gameStats: { startTime: Date.now() / 1000 - 120, fullTourEligible: true, levelsCompleted: 1, newFastestCompletion: false },
        dispatchGameStateChange() {}, audioManager: { stopMusic() {}, playSound() {} }
    });
    game.victory();
    assert.equal(game.gameStats.gameCompleted, true);
    assert.equal(game.gameStats.newFastestCompletion, false);
    assert.equal(storage.get('fastestCompletion'), '60');
});

test('melee defeats count only lethal kicks and airborne attacks', () => {
    const { context, game } = setup();
    context.Utils = { rectCollision: () => true };
    const manager = vm.runInContext('new EnemyManager()', context);
    const rival = health => ({
        health, getRect() { return {}; },
        takeDamage(damage) { this.health -= damage; }
    });
    const player = {
        isAttacking: true, isKicking: true, onGround: true,
        hitEnemies: new Set(), attackDamage: 10, attackHitbox: {}, facingRight: true
    };
    game.player = player;
    game.gameStats = {};
    manager.enemies = [rival(10), rival(30), rival(0)];
    game._recordAttackDefeats(manager.checkPlayerAttack(player));
    assert.equal(game.gameStats.kickKills, 1);
    assert.equal(game.gameStats.airKills || 0, 0);

    player.isKicking = false;
    player.onGround = false;
    player.hitEnemies.clear();
    manager.enemies = [rival(10)];
    game._recordAttackDefeats(manager.checkPlayerAttack(player));
    assert.equal(game.gameStats.kickKills, 1);
    assert.equal(game.gameStats.airKills, 1);

    player.isKicking = true;
    player.hitEnemies.clear();
    manager.enemies = [rival(10), rival(10)];
    game._recordAttackDefeats(manager.checkPlayerAttack(player));
    assert.equal(game.gameStats.kickKills, 3);
    assert.equal(game.gameStats.airKills, 3);
});

test('a new run resets chain knockouts', () => {
    const { context } = setup();
    const manager = vm.runInContext('new EnemyManager()', context);
    manager._exploderChainKills = 5;
    manager.reset();
    assert.equal(manager._exploderChainKills, 0);
});

test('a clean hole unlocks One-Ball Round even after a death on an earlier hole', () => {
    const { context, game, achievements } = setup();
    Object.assign(game, {
        state: 'PLAYING', gameMode: 'arcade',
        gameStats: { levelsCompleted: 0, perfectLevels: 0, levelDamageTaken: 10, deathsThisRun: 1, levelDeaths: 1 },
        dispatchGameStateChange() {},
        audioManager: { playSound() {} }
    });
    game.completeLevel();
    context.Highscores.checkAchievements(game.gameStats);
    assert.equal(achievements().no_lives_lost, undefined);
    game.state = 'PLAYING';
    game.gameStats.levelDeaths = 0;
    game.completeLevel();
    context.Highscores.checkAchievements(game.gameStats);
    assert.equal(game.gameStats.lifeSafeLevels, 1);
    assert.equal(achievements().no_lives_lost.unlocked, true);
});

test('a defeated round still records lifetime totals once', () => {
    const { game, storage, achievements } = setup({ chipsavage_totalEnemiesDefeated: '999' });
    Object.assign(game, {
        state: 'PLAYING', gameMode: 'arcade', lives: 1, score: 100,
        enemyManager: { enemiesDefeated: 2 },
        player: { health: 0, comboCount: 0, startDeath() {} },
        gameStats: { startTime: Date.now() / 1000 - 20, bossesDefeated: 0 },
        dispatchGameStateChange() {},
        audioManager: { stopMusic() {} }
    });
    game._handlePlayerDeath();
    assert.equal(storage.get('chipsavage_totalEnemiesDefeated'), '1001');
    assert.equal(achievements().mass_extinction.unlocked, true);
    game._finalizeRunStats();
    assert.equal(storage.get('chipsavage_totalEnemiesDefeated'), '1001');
});

test('a failed save does not announce an unlock and can be retried', () => {
    const { context, storage, events, achievements } = setup();
    const warnings = [];
    context.console = { warn: (...args) => warnings.push(args) };
    const save = context.localStorage.setItem;
    context.localStorage.setItem = () => { throw new Error('storage unavailable'); };
    assert.equal(context.Highscores.checkAchievements({ enemiesDefeated: 1 }).length, 0);
    assert.equal(events.length, 0);
    assert.equal(storage.has(achievementKey), false);
    assert.equal(warnings.length, 1);
    context.localStorage.setItem = save;
    assert.equal(context.Highscores.checkAchievements({ enemiesDefeated: 1 }).length, 1);
    assert.equal(events.length, 1);
    assert.equal(achievements().first_kill.unlocked, true);
});

test('Android back closes the achievements gallery before the clubhouse', () => {
    const clicked = [];
    const elements = {
        'menu-achievements-overlay': { getClientRects: () => [{}] },
        'menu-achievements-back': { click: () => clicked.push('achievements') },
        'menu-settings-overlay': { getClientRects: () => [] },
        'menu-settings-back': { click: () => clicked.push('settings') }
    };
    const context = vm.createContext({
        window: { addEventListener() {} },
        document: { getElementById: id => elements[id] || null, querySelector: () => null },
        getComputedStyle: () => ({ visibility: 'visible' }),
        console
    });
    vm.runInContext(fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8') +
        '\nglobalThis.app = Object.create(GameApp.prototype);', context);
    assert.equal(context.app._handleNativeBack(), true);
    assert.deepEqual(clicked, ['achievements']);
});

test('Android back closes the Tour Map', () => {
    let closed = false;
    const elements = {
        'menu-tour-overlay': { getClientRects: () => [{}] },
        'menu-tour-back': { click: () => { closed = true; } }
    };
    const context = vm.createContext({
        window: { addEventListener() {} },
        document: { getElementById: id => elements[id] || null, querySelector: () => null },
        getComputedStyle: () => ({ visibility: 'visible' }),
        console
    });
    vm.runInContext(fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8') +
        '\nglobalThis.app = Object.create(GameApp.prototype);', context);
    assert.equal(context.app._handleNativeBack(), true);
    assert.equal(closed, true);
});

test('Android back dismisses a score prompt before navigating away', () => {
    let skipped = 0;
    const context = vm.createContext({
        window: { addEventListener() {} },
        document: {
            getElementById: () => null,
            querySelector: () => ({ querySelector: () => ({ click: () => { skipped++; } }) })
        },
        getComputedStyle: () => ({ visibility: 'visible' }),
        console
    });
    vm.runInContext(fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8') +
        '\nglobalThis.app = Object.create(GameApp.prototype);', context);
    context.app.game = { state: 'VICTORY', _advanceVictoryEnding() { throw new Error('must not advance'); } };
    assert.equal(context.app._handleNativeBack(), true);
    assert.equal(skipped, 1);
});

test('Android back is consumed during game-over lockout and advances the ending', () => {
    const context = vm.createContext({
        window: { addEventListener() {} },
        document: { getElementById: () => null, querySelector: () => null },
        getComputedStyle: () => ({ visibility: 'visible' }),
        console
    });
    vm.runInContext(fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8') +
        '\nglobalThis.app = Object.create(GameApp.prototype);', context);
    let advanced = 0;
    context.app.game = { state: 'GAME_OVER', _advanceVictoryEnding() { advanced++; } };
    assert.equal(context.app._handleNativeBack(), true);
    context.app.game.state = 'VICTORY';
    assert.equal(context.app._handleNativeBack(), true);
    assert.equal(advanced, 1);
});
