const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const KEY = 'chipsavage_local_save_v1';
const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'localSave.js'), 'utf8');
const gameSource = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');

function load(values = {}) {
    const storage = new Map(Object.entries(values));
    const context = vm.createContext({
        console: { warn() {} },
        localStorage: {
            getItem: key => storage.has(key) ? storage.get(key) : null,
            setItem: (key, value) => storage.set(key, String(value)),
            removeItem: key => storage.delete(key)
        }
    });
    context.window = context;
    context.safeStorage = {
        get: (key, fallback) => storage.has(key) ? storage.get(key) : fallback,
        set: (key, value) => { storage.set(key, String(value)); return true; },
        remove: key => storage.delete(key),
        getJSON: (key, fallback) => {
            try { return storage.has(key) ? JSON.parse(storage.get(key)) : fallback; }
            catch { return fallback; }
        },
        setJSON: (key, value) => { storage.set(key, JSON.stringify(value)); return true; }
    };
    vm.runInContext(source, context);
    return {
        save: context.LocalSave,
        storage,
        raw: () => JSON.parse(storage.get(KEY) || 'null')
    };
}

test('local save migrates existing settings and writes a versioned campaign checkpoint', () => {
    const { save, storage, raw } = load({
        sfxVolume: '42',
        musicVolume: '31',
        'chipsavage.storyEnabled': '0',
        mobilePerfMode: 'low',
        mobilePerfModeVersion: '1',
        vrControllers: '1'
    });
    const levels = [{ id: 'pine' }, { id: 'desert' }, { id: 'summit' }];

    assert.deepEqual(JSON.parse(JSON.stringify(save.load().settings)), {
        sfxVolume: 42,
        musicVolume: 31,
        storyEnabled: false,
        vrControllers: true
    });
    assert.equal(save.recordLevelCompletion('pine', 0, levels), true);
    assert.equal(save.getContinueLevelIndex(levels), 1);
    assert.deepEqual(JSON.parse(JSON.stringify(raw().campaign.completedLevelIds)), ['pine']);
    assert.equal(raw().version, 1);
    assert.equal(storage.get('mobilePerfMode'), 'low');
});

test('local campaign progress advances monotonically and ends after the final course', () => {
    const { save } = load();
    const levels = [{ id: 'pine' }, { id: 'desert' }, { id: 'summit' }];

    save.recordLevelCompletion('pine', 0, levels);
    save.recordLevelCompletion('desert', 1, levels);
    save.recordLevelCompletion('pine', 0, levels);
    assert.equal(save.getContinueLevelIndex(levels), 2);

    save.recordLevelCompletion('summit', 2, levels);
    assert.equal(save.load().campaign.complete, true);
    assert.equal(save.getContinueLevelIndex(levels), null);
});

test('setting changes persist in the versioned save and restore legacy preferences', () => {
    const first = load();
    assert.equal(first.save.updateSettings({ musicVolume: 84, storyEnabled: false }), true);
    const reopened = load(Object.fromEntries(first.storage));

    assert.equal(reopened.save.load().settings.musicVolume, 84);
    assert.equal(reopened.save.load().settings.storyEnabled, false);
    assert.equal(reopened.storage.get('musicVolume'), '84');
    assert.equal(reopened.storage.get('chipsavage.storyEnabled'), '0');
});

test('local save preserves records created by a newer version', () => {
    const newerSave = JSON.stringify({ version: 2, marker: 'keep' });
    const { save, storage } = load({ [KEY]: newerSave });

    assert.equal(save.updateSettings({ musicVolume: 20 }), false);
    assert.equal(storage.get(KEY), newerSave);
});

test('completed arcade levels are handed to the local save checkpoint', () => {
    const levels = [{ id: 'pine' }, { id: 'desert' }];
    const completions = [];
    const context = vm.createContext({
        console: { log() {}, warn() {} },
        LEVEL_CONFIGS: levels,
        LocalSave: {
            recordLevelCompletion: (...args) => {
                completions.push(args);
                return true;
            }
        },
        __err(sourceName, error) { throw error; }
    });
    context.window = context;
    vm.runInContext(gameSource, context);
    const game = vm.runInContext('Object.create(Game.prototype)', context);
    Object.assign(game, {
        state: 'PLAYING',
        gameMode: 'arcade',
        currentLevelIndex: 0,
        gameStats: { levelsCompleted: 0, perfectLevels: 0, levelDamageTaken: 0, levelDeaths: 0 },
        audioManager: { playSound() {} },
        dispatchGameStateChange() {}
    });

    game.completeLevel();
    assert.deepEqual(JSON.parse(JSON.stringify(completions)), [['pine', 0, levels]]);
});
