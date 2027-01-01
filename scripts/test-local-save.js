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

test('unlocked holes follow the saved next level and remain available after completion', () => {
    const { save, storage } = load();
    const levels = [{ id: 'pine' }, { id: 'desert' }, { id: 'summit' }];
    assert.equal(save.getUnlockedLevelIndex([]), -1);
    assert.equal(save.getUnlockedLevelIndex(levels), 0);

    save.recordLevelCompletion('pine', 0, levels);
    assert.equal(save.getUnlockedLevelIndex(levels), 1);
    assert.equal(save.getUnlockedLevelIndex([levels[0], levels[2], levels[1]]), 2);
    save.recordLevelCompletion('desert', 1, levels);
    save.recordLevelCompletion('summit', 2, levels);
    save.recordLevelCompletion('pine', 0, levels);

    const reopened = load(Object.fromEntries(storage));
    assert.equal(reopened.save.getUnlockedLevelIndex(levels), 2);
    assert.equal(reopened.save.getContinueLevelIndex(levels), null);
});

test('replaying a hole preserves the saved next hole after courses are reordered', () => {
    const { save, storage } = load();
    const levels = ['pine', 'desert', 'summit', 'coast'].map(id => ({ id }));
    save.recordLevelCompletion('pine', 0, levels);
    const reordered = [levels[0], levels[2], levels[1], levels[3]];

    assert.equal(save.getContinueLevelIndex(reordered), 2);
    assert.equal(save.recordLevelCompletion('pine', 0, reordered), true);
    const reopened = load(Object.fromEntries(storage));
    assert.equal(reopened.save.load().campaign.unlockedLevelId, 'desert');
    assert.equal(reopened.save.getContinueLevelIndex(reordered), 2);
});

test('replaying a completed hole beyond the reordered checkpoint does not skip it', () => {
    const { save } = load();
    const levels = ['pine', 'desert', 'summit', 'coast'].map(id => ({ id }));
    save.recordLevelCompletion('pine', 0, levels);
    save.recordLevelCompletion('desert', 1, levels);
    const reordered = [levels[0], levels[2], levels[1], levels[3]];

    assert.equal(save.getContinueLevelIndex(reordered), 1);
    save.recordLevelCompletion('desert', 2, reordered);
    assert.equal(save.getContinueLevelIndex(reordered), 1);
    assert.equal(save.load().campaign.complete, false);
    save.recordLevelCompletion('summit', 1, reordered);
    assert.equal(save.getContinueLevelIndex(reordered), 3);
    assert.equal(save.load().campaign.unlockedLevelId, 'coast');
});

test('a saved next hole moved to the first position remains the continue target', () => {
    const { save } = load();
    const levels = [{ id: 'pine' }, { id: 'desert' }, { id: 'summit' }];
    save.recordLevelCompletion('pine', 0, levels);
    const reordered = [levels[1], levels[0], levels[2]];

    assert.equal(save.getContinueLevelIndex(reordered), 0);
    save.recordLevelCompletion('pine', 1, reordered);
    assert.equal(save.getContinueLevelIndex(reordered), 0);
});

test('a removed saved hole falls back to the saved index on replay', () => {
    const saved = JSON.stringify({
        version: 1,
        campaign: {
            completedLevelIds: ['pine'],
            unlockedLevelIndex: 2,
            unlockedLevelId: 'removed',
            complete: false
        }
    });
    const { save, storage } = load({ [KEY]: saved });
    const levels = ['pine', 'desert', 'summit', 'coast'].map(id => ({ id }));

    assert.equal(save.recordLevelCompletion('pine', 0, levels), true);
    const reopened = load(Object.fromEntries(storage));
    assert.equal(reopened.save.getContinueLevelIndex(levels), 2);
    assert.equal(reopened.save.load().campaign.unlockedLevelId, 'summit');
});

test('Tour Map and reset confirmations update saved progression correctly', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    const start = html.indexOf('        try {', html.indexOf('// ── START MENU WIRING'));
    const end = html.indexOf("        } catch(e) { console.warn('Start menu wiring failed', e); }", start);
    assert.ok(start !== -1 && end !== -1);
    const { save } = load();
    const levels = [
        { id: 'pine', name: 'Pine Valley' },
        { id: 'desert', name: 'Desert Links' },
        { id: 'summit', name: 'Summit' }
    ];
    const launches = [];
    function element() {
        return {
            style: {}, children: [], listeners: {}, textContent: '', disabled: false,
            classList: {
                classes: new Set(),
                add(name) { this.classes.add(name); },
                remove(name) { this.classes.delete(name); },
                contains(name) { return this.classes.has(name); }
            },
            addEventListener(type, fn) { this.listeners[type] = fn; },
            click() { if (!this.disabled && this.listeners.click) this.listeners.click({ preventDefault() {} }); },
            append(...items) { this.children.push(...items); },
            appendChild(item) { this.children.push(item); },
            replaceChildren() { this.children = []; },
            focus() { this.focused = true; },
            showModal() { this.open = true; },
            close() { this.open = false; },
            querySelector() { return null; }
        };
    }
    const elements = Object.fromEntries([
        'start-menu-overlay', 'menu-tour-overlay', 'menu-tour-btn',
        'menu-tour-back', 'menu-tour-list', 'menu-tour-summary',
        'menu-scores-overlay', 'menu-scores-back', 'game-over-leaderboard-btn',
        'menu-continue-btn', 'reset-confirm-dialog', 'reset-confirm-description',
        'reset-confirm-cancel', 'reset-confirm-accept', 'reset-progress-status',
        'reset-achievements-btn', 'reset-campaign-btn'
    ].map(id => [id, element()]));
    let achievementResets = 0;
    const context = vm.createContext({
        console,
        document: {
            getElementById: id => elements[id] || null,
            createElement: () => element()
        },
        LocalSave: save,
        Highscores: { resetAchievements: () => { achievementResets++; return true; } },
        LEVEL_CONFIGS: levels,
        gameReady: true,
        game: { startGame: index => launches.push(index) },
        addEventListener() {}
    });
    context.window = context;
    vm.runInContext(`(() => { ${html.slice(start, end)} } catch(e) { throw e; } })()`, context);

    elements['menu-tour-btn'].click();
    let holes = elements['menu-tour-list'].children;
    assert.equal(elements['menu-tour-overlay'].style.display, 'flex');
    assert.equal(holes.length, 3);
    assert.equal(holes[0].disabled, false);
    assert.equal(holes[1].disabled, true);
    holes[1].click();
    assert.deepEqual(launches, []);
    elements['menu-tour-back'].click();
    assert.equal(elements['menu-tour-overlay'].style.display, 'none');
    assert.equal(elements['menu-tour-btn'].focused, true);

    save.recordLevelCompletion('pine', 0, levels);
    elements['menu-tour-btn'].click();
    holes = elements['menu-tour-list'].children;
    assert.equal(holes[0].children[1].textContent, 'Completed · Replay');
    assert.equal(holes[1].children[1].textContent, 'Next up · Play');
    assert.equal(holes[2].disabled, true);
    holes[0].click();
    assert.deepEqual(launches, [0]);
    assert.equal(elements['menu-tour-overlay'].style.display, 'none');
    assert.equal(save.getContinueLevelIndex(levels), 1);

    save.recordLevelCompletion('desert', 1, levels);
    [levels[1], levels[2]] = [levels[2], levels[1]];
    elements['menu-tour-btn'].click();
    holes = elements['menu-tour-list'].children;
    assert.equal(holes[1].children[1].textContent, 'Next up · Play');
    assert.equal(holes[2].disabled, false);
    assert.equal(holes[2].children[1].textContent, 'Completed · Replay');
    holes[2].click();
    assert.deepEqual(launches, [0, 2]);
    save.recordLevelCompletion('desert', 2, levels);
    assert.equal(save.getContinueLevelIndex(levels), 1);
    [levels[1], levels[2]] = [levels[2], levels[1]];
    save.recordLevelCompletion('summit', 2, levels);
    elements['menu-tour-btn'].click();
    holes = elements['menu-tour-list'].children;
    assert.equal(elements['menu-tour-summary'].textContent, 'Tour complete! Revisit any hole.');
    assert.ok(holes.every(hole => !hole.disabled));
    holes[2].click();
    assert.deepEqual(launches, [0, 2, 2]);
    assert.equal(save.getContinueLevelIndex(levels), null);

    context.game.state = 'GAME_OVER';
    elements['menu-scores-overlay'].style.display = 'flex';
    elements['menu-scores-back'].click();
    assert.equal(elements['menu-scores-overlay'].style.display, 'none');
    assert.equal(elements['game-over-leaderboard-btn'].focused, true);

    save.resetCampaign();
    save.recordLevelCompletion('pine', 0, levels);
    elements['reset-campaign-btn'].click();
    assert.equal(elements['reset-confirm-dialog'].open, true);
    assert.match(elements['reset-confirm-description'].textContent, /saved tour progress/i);
    elements['reset-confirm-cancel'].click();
    assert.equal(save.getContinueLevelIndex(levels), 1);
    elements['reset-campaign-btn'].click();
    elements['reset-confirm-accept'].click();
    assert.equal(save.getContinueLevelIndex(levels), null);
    assert.equal(elements['menu-continue-btn'].hidden, true);
    assert.equal(elements['reset-progress-status'].textContent, 'Progress reset.');

    elements['reset-achievements-btn'].click();
    assert.match(elements['reset-confirm-description'].textContent, /local achievements/i);
    elements['reset-confirm-cancel'].click();
    assert.equal(achievementResets, 0);
    elements['reset-achievements-btn'].click();
    elements['reset-confirm-accept'].click();
    assert.equal(achievementResets, 1);
    context.Highscores.resetAchievements = () => false;
    elements['reset-achievements-btn'].click();
    elements['reset-confirm-accept'].click();
    assert.match(elements['reset-progress-status'].textContent, /could not fully reset/i);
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

test('resetting the campaign persists a fresh tour while retaining settings', () => {
    const { save, storage } = load();
    const levels = [{ id: 'pine' }, { id: 'desert' }];
    save.updateSettings({ musicVolume: 84 });
    save.recordLevelCompletion('pine', 0, levels);
    assert.equal(save.resetCampaign(), true);
    assert.equal(save.getContinueLevelIndex(levels), null);
    assert.equal(save.getUnlockedLevelIndex(levels), 0);
    const reopened = load(Object.fromEntries(storage));
    assert.equal(reopened.save.getContinueLevelIndex(levels), null);
    assert.equal(reopened.save.load().settings.musicVolume, 84);
});

test('local save preserves records created by a newer version', () => {
    const newerSave = JSON.stringify({ version: 2, marker: 'keep' });
    const { save, storage } = load({ [KEY]: newerSave });

    assert.equal(save.updateSettings({ musicVolume: 20 }), false);
    assert.equal(save.resetCampaign(), false);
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
