const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.join(__dirname, '..');

function setup() {
    const window = new EventTarget();
    const document = new EventTarget();
    document.querySelector = () => null;
    const canvas = new EventTarget();
    const storage = new Map();
    const context = vm.createContext({
        window, document, console,
        localStorage: {
            getItem: key => storage.get(key) || null,
            setItem: (key, value) => storage.set(key, String(value))
        },
        setTimeout: () => 1,
        __err(...args) { throw new Error(args.join(' ')); }
    });
    for (const name of ['config', 'game']) {
        vm.runInContext(fs.readFileSync(path.join(root, 'js', `${name}.js`), 'utf8'), context);
    }
    const game = vm.runInContext('Object.create(Game.prototype)', context);
    Object.assign(game, {
        canvas, state: 'GAME_OVER', gameMode: 'arcade',
        audioManager: { playSound() {}, stopMusic() {} },
        _touchKeys: new Set(),
        dispatchGameStateChange() {},
        dispatchScoreChange() {}
    });
    return { game, window, canvas, context };
}

for (const mode of ['arcade', 'survival']) {
    for (const input of ['Enter', 'Space', 'click']) {
        test(`${mode} ${input} restarts directly and respects game-over lockout`, () => {
            const { game, window, canvas } = setup();
            game.gameMode = mode;
            let locked = true;
            game._isGameOverLocked = () => locked;
            const starts = [];
            game.startGame = (...args) => starts.push(args);
            game.setupInput();
            const send = () => {
                const isKey = input === 'Enter' || input === 'Space';
                const event = new Event(isKey ? 'keydown' : input, { cancelable: true });
                if (isKey) Object.assign(event, { code: input, key: input === 'Space' ? ' ' : 'Enter' });
                (isKey ? window : canvas).dispatchEvent(event);
            };
            send();
            assert.equal(starts.length, 0);
            locked = false;
            send();
            assert.deepEqual(starts, [[0, mode]]);
            assert.equal(game.reviveFromAd, undefined);
        });
    }
}

test('touching game-over results does not restart while scrolling', () => {
    const { game, canvas } = setup();
    let starts = 0;
    game._isGameOverLocked = () => false;
    game.startGame = () => { starts++; };
    game.setupInput();
    canvas.dispatchEvent(new Event('touchstart', { cancelable: true }));
    assert.equal(starts, 0);
    assert.equal(game.state, 'GAME_OVER');
});

test('pause describes the current arcade hole or endless run', () => {
    const { game, context } = setup();
    const info = {};
    const restart = {};
    context.document.getElementById = id => ({
        'pause-level-info': info,
        'pause-restart-btn': restart
    })[id] || null;
    game.state = 'PLAYING';
    game.gameMode = 'survival';
    game.currentLevelIndex = -1;
    game.score = 123;
    game.togglePause();
    assert.equal(info.textContent, 'Endless Back Nine — Score: 123');
    assert.equal(restart.textContent, '↺ Restart Run');
    game.state = 'PLAYING';
    game.gameMode = 'arcade';
    game.currentLevelIndex = 2;
    game.togglePause();
    assert.equal(info.textContent, 'Hole 3 — Score: 123');
    assert.equal(restart.textContent, '↺ Replay Hole');
});

test('a late high-score check cannot open a prompt for an earlier run', async () => {
    const { game, context } = setup();
    const timers = [];
    context.setTimeout = fn => { timers.push(fn); return timers.length; };
    let resolveCheck;
    let checks = 0;
    let prompts = 0;
    const highscores = {
        isHighScore() {
            checks++;
            return checks === 1 ? Promise.resolve(false) : new Promise(resolve => { resolveCheck = resolve; });
        },
        promptForInitials() { prompts++; }
    };
    context.Highscores = highscores;
    context.window.Highscores = highscores;
    Object.assign(game, {
        state: 'PLAYING', lives: 1, score: 100, currentLevelIndex: 0,
        player: { health: 0, startDeath() {} },
        gameStats: { startTime: Date.now() / 1000 },
        enemyManager: { enemiesDefeated: 0 },
        _finalizeRunStats() {}
    });
    game._handlePlayerDeath();
    timers[timers.length - 1]();
    game.gameStats = { startTime: Date.now() / 1000 };
    resolveCheck(true);
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(prompts, 0);
});

for (const [mode, lives, state] of [
    ['arcade', 3, 'PLAYING'],
    ['arcade', 1, 'GAME_OVER'],
    ['survival', 1, 'GAME_OVER'],
    ['survival', 2, 'PLAYING']
]) {
    test(`${mode} death with ${lives} lives preserves normal life and pickup behavior`, () => {
        const { game } = setup();
        let finalDeath;
        Object.assign(game, {
            state: 'PLAYING', gameMode: mode, lives,
            score: 0, currentLevelIndex: 0, survivalWave: 2,
            player: {
                health: 0, x: 100, y: 596, comboCount: 0,
                startDeath(options) { finalDeath = options.final; }
            },
            gameStats: { maxCombo: 0, startTime: Date.now() / 1000 },
            enemyManager: { enemiesDefeated: 0 }
        });
        game._handlePlayerDeath();
        assert.equal(game.lives, lives - 1);
        assert.equal(game.state, state);
        assert.equal(finalDeath, state === 'GAME_OVER');
        assert.equal(!!game.isRespawning, state === 'PLAYING');
        assert.equal(game.gameStats.deathsThisRun, 1);
    });
}

test('level completion still schedules the normal transition without an ad service', () => {
    const { game } = setup();
    game.state = 'PLAYING';
    game.gameStats = { levelsCompleted: 0, perfectLevels: 0, levelDamageTaken: 0 };
    const sounds = [];
    game.audioManager.playSound = (...args) => sounds.push(args);
    game.completeLevel();
    assert.equal(game.state, 'LEVEL_COMPLETE');
    assert.equal(game._levelCompleteWait, 2);
    assert.equal(game.gameStats.levelsCompleted, 1);
    assert.equal(game.gameStats.perfectLevels, 1);
    assert.deepEqual(sounds, [['level_complete', 0.8]]);
    game.gameMode = 'survival';
    game.state = 'PLAYING';
    game.completeLevel();
    assert.equal(game.state, 'PLAYING');
    assert.equal(game.gameStats.levelsCompleted, 1);
    assert.deepEqual(sounds, [['level_complete', 0.8]]);
});

test('final stage keeps its separate victory cue', () => {
    const { game, context } = setup();
    context.LEVEL_CONFIGS = [{}, {}];
    const calls = [];
    Object.assign(game, {
        state: 'PLAYING', currentLevelIndex: 1,
        gameStats: { levelsCompleted: 0, perfectLevels: 0, levelDamageTaken: 0 },
        audioManager: {
            playSound: (...args) => calls.push(['sound', ...args]),
            stopMusic: (...args) => calls.push(['stop', ...args])
        }
    });
    game.completeLevel();
    assert.deepEqual(calls, [['stop', 600]]);
    assert.equal(game._levelCompleteWait, 2.8);
});

test('survival wave completion keeps its original short cue', () => {
    const { game, context } = setup();
    context.ScreenFlash = class {};
    const sounds = [];
    Object.assign(game, {
        gameMode: 'survival', survivalWave: 1, survivalWaveKillsAtStart: 0,
        survivalWaveKillTarget: 1, survivalWaveDamageAtStart: 0, score: 0,
        gameStats: { levelDamageTaken: 0 },
        enemyManager: { enemiesDefeated: 1 },
        audioManager: { playSound: (...args) => sounds.push(args) },
        _spawnFloatingText() {}
    });
    game._updateSurvivalWave(0.016);
    assert.deepEqual(sounds, [['wave_complete', 0.5]]);
});

test('browser and packaged runtime contain no ad manager, ad APIs, or ad revive hooks', () => {
    for (const base of [root, path.join(root, 'www')]) {
        assert.equal(fs.existsSync(path.join(base, 'js', 'adManager.js')), false);
        const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
        assert.doesNotMatch(html, /adManager|adsbygoogle|--ad-width/);
        for (const file of fs.readdirSync(path.join(base, 'js')).filter(name => name.endsWith('.js'))) {
            assert.doesNotMatch(
                fs.readFileSync(path.join(base, 'js', file), 'utf8'),
                /AdManager|AdMob|adsbygoogle|reviveFromAd|gameAdShow|gameAdHide|trackAdRevive|trackAdImpression|remove_ads|chipsavage\.adFree/,
                file
            );
        }
        assert.doesNotMatch(fs.readFileSync(path.join(base, 'js', 'itemManager.js'), 'utf8'), /PurchaseManager/);
    }
});
