const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.join(__dirname, '..');

function setup(values = {}) {
    const storage = new Map(Object.entries(values));
    const context = vm.createContext({
        console,
        localStorage: {
            getItem: key => storage.has(key) ? storage.get(key) : null,
            setItem: (key, value) => storage.set(key, String(value))
        },
        getComputedStyle: () => ({ getPropertyValue: () => '0' }),
        document: { documentElement: {} },
        spriteLoader: { getSprite: () => null },
        Utils: { drawGoldenIdol() {} },
        __err: (source, error) => { throw error; }
    });
    for (const file of ['levelData', 'visualEffects', 'ui', 'game']) {
        vm.runInContext(fs.readFileSync(path.join(root, 'js', `${file}.js`), 'utf8'), context);
    }
    vm.runInContext(`
        globalThis.levels = LEVEL_CONFIGS;
        globalThis.UIClass = UI;
        globalThis.ui = new UI(1280, 720);
        globalThis.game = Object.create(Game.prototype);
    `, context);
    return { context, storage };
}

function canvas() {
    const text = [];
    const gradient = { addColorStop() {} };
    const ctx = new Proxy({
        fillText: value => text.push(value),
        measureText: value => ({ width: String(value).length * 8 }),
        createLinearGradient: () => gradient,
        createRadialGradient: () => gradient
    }, {
        get: (target, key) => key in target ? target[key] : () => {},
        set: (target, key, value) => { target[key] = value; return true; }
    });
    return { ctx, text };
}

test('campaign story is configured for each course and champion', () => {
    const { context } = setup();
    assert.equal(context.levels.length, 20);
    for (let i = 0; i < context.levels.length; i += 2) {
        const course = context.levels[i];
        const playoff = context.levels[i + 1];
        assert.equal(course.storyIntro.length, 2, course.name);
        assert.ok(playoff.boss.taunt, playoff.name);
        assert.ok(playoff.boss.defeatLine, playoff.name);
    }
});

test('the first course opens its exit and the playoff waits for its boss', () => {
    const { context } = setup();
    const { game, levels } = context;
    game.level = { loadLevel(config) { this.platforms = config.platforms; } };
    game.gameStats = {};
    game.loadLevel(0, { skipMusic: true });
    assert.equal(levels[0].boss, undefined);
    assert.equal(game.exitPortal.x, levels[0].completion.exitX);
    assert.equal(game.exitPortal.y, 620);
    assert.equal(game.exitPortal.overlaps(levels[0].completion.exitX - 32, 606, 64, 64), true);
    game.loadLevel(1, { skipMusic: true });
    assert.equal(levels[1].boss.bossName, 'THE GOPHER');
    assert.equal(game.exitPortal, null);
});

test('course and boss cues render story and clear it for stages without story', () => {
    const { context } = setup();
    const { ui, game, levels } = context;
    game.level = { loadLevel() {} };
    game.gameStats = {};
    game.ui = ui;
    game.loadLevel(0, { skipMusic: true });

    let drawing = canvas();
    ui.drawHUD(drawing.ctx, { health: 100, maxHealth: 100 }, 0, 0, 0);
    assert.ok(drawing.text.includes(levels[0].storyIntro[0]));
    assert.ok(drawing.text.includes(levels[0].storyIntro[1]));

    ui.showLevelTitle('Playoff', 2);
    ui.showBossWarning('THE GOPHER', 'Caddie of Pine Valley', levels[1].boss.taunt);
    drawing = canvas();
    ui.drawHUD(drawing.ctx, { health: 100, maxHealth: 100 }, 0, 0, 0);
    assert.ok(drawing.text.includes(`"${levels[1].boss.taunt}"`));
    assert.ok(!drawing.text.includes(levels[0].storyIntro[0]));
});

test('story setting persists and hides story while preserving the original cues', () => {
    const { context, storage } = setup();
    const { UIClass, ui, levels } = context;
    assert.equal(UIClass.isStoryEnabled(), true);
    assert.equal(UIClass.setStoryEnabled(false), true);
    assert.equal(storage.get('chipsavage.storyEnabled'), '0');
    ui.showLevelTitle(levels[0].name, 1, levels[0].storyIntro);
    ui.showBossWarning('THE GOPHER', 'Caddie of Pine Valley', levels[1].boss.taunt);
    const drawing = canvas();
    ui.drawHUD(drawing.ctx, { health: 100, maxHealth: 100 }, 0, 0, 0);
    assert.ok(drawing.text.includes('HOLE 1'));
    assert.ok(drawing.text.includes('THE GOPHER'));
    assert.ok(!drawing.text.includes(levels[0].storyIntro[0]));
    assert.ok(!drawing.text.includes(`"${levels[1].boss.taunt}"`));
    assert.equal(setup(Object.fromEntries(storage)).context.UIClass.isStoryEnabled(), false);
});

test('a failed preference save leaves the story setting unchanged', () => {
    const { context } = setup();
    assert.equal(context.UIClass.isStoryEnabled(), true);
    context.console = { warn() {} };
    context.localStorage.setItem = () => { throw new Error('storage unavailable'); };
    assert.equal(context.UIClass.setStoryEnabled(false), false);
    assert.equal(context.UIClass.isStoryEnabled(), true);
});

test('victory narrative reflects optional cup sets and honors the story setting', () => {
    const { context } = setup();
    let drawing = canvas();
    context.ui.drawVictory(drawing.ctx, 100, { idolSetsCompleted: 0 });
    assert.ok(drawing.text.includes('The King is down. The tour belongs to the players again.'));
    drawing = canvas();
    context.ui.drawVictory(drawing.ctx, 100, { idolSetsCompleted: 10 });
    assert.ok(drawing.text.includes('Every Golden Cup is home. The tour belongs to the players again.'));
    context.UIClass.setStoryEnabled(false);
    drawing = canvas();
    context.ui.drawVictory(drawing.ctx, 100, { idolSetsCompleted: 10 });
    assert.ok(!drawing.text.includes('Every Golden Cup is home. The tour belongs to the players again.'));
});

test('victory scorecard reserves tour records and ranks for full tours', () => {
    const { context } = setup();
    const stats = { completionTime: 120, damageTaken: 0, levelsCompleted: 1 };
    let drawing = canvas();
    context.ui.drawVictory(drawing.ctx, 100, stats);
    assert.ok(drawing.text.includes('Run Time: 2:00'));
    for (const text of ['🥷 FLAWLESS VICTORY', '⚡ SPEEDRUN MASTER', '⭐ NEW BEST TIME! ⭐', 'S']) {
        assert.ok(!drawing.text.includes(text), text);
    }
    assert.ok(!drawing.text.includes('A legendary scorecard. Welcome to the Hall of Fame!'));

    drawing = canvas();
    context.ui.drawVictory(drawing.ctx, 100, { ...stats, gameCompleted: true, newFastestCompletion: true });
    for (const text of ['Completion Time: 2:00', '🥷 FLAWLESS VICTORY', '⚡ SPEEDRUN MASTER', '⭐ NEW BEST TIME! ⭐', 'S']) {
        assert.ok(drawing.text.includes(text), text);
    }
    drawing = canvas();
    context.ui.drawVictory(drawing.ctx, 100, { ...stats, gameCompleted: true, newFastestCompletion: false });
    assert.ok(!drawing.text.includes('⭐ NEW BEST TIME! ⭐'));
});

test('campaign ending resolves the story, shows credits, and advances in order', () => {
    const { context } = setup();
    const drawing = canvas();
    context.ui.drawVictory(drawing.ctx, 100, {}, 'epilogue');
    assert.ok(drawing.text.includes('THE TOUR IS OURS AGAIN'));
    assert.ok(drawing.text.includes("The Divot King's rigged tour is over."));
    assert.ok(drawing.text.includes('CHIP SAVAGE IS THE TOUR CHAMPION!'));
    context.ui.drawVictory(drawing.ctx, 100, {}, 'credits');
    assert.ok(drawing.text.includes('Created by Mephitideus Interactive'));
    assert.ok(drawing.text.includes('THANK YOU FOR PLAYING'));

    const { game } = context;
    game.state = 'VICTORY';
    game._victoryPage = 'epilogue';
    game._victoryReturning = false;
    game._victoryPromptOpen = false;
    game.audioManager = { playSound() {} };
    let finished = 0;
    game._finishVictoryEnding = () => { finished++; };
    game._advanceVictoryEnding();
    assert.equal(game._victoryPage, 'scorecard');
    game._advanceVictoryEnding();
    assert.equal(game._victoryPage, 'credits');
    assert.equal(finished, 0);
    game._advanceVictoryEnding();
    assert.equal(finished, 1);
});

test('final showdown and restored tour respect the story setting', () => {
    const { context } = setup();
    const { ui, levels, UIClass } = context;
    const boss = levels[levels.length - 1].boss;
    ui.showBossWarning('THE DIVOT KING', 'Terror of the Championship Green', boss.taunt, boss.reply);
    let drawing = canvas();
    ui.drawHUD(drawing.ctx, { health: 100, maxHealth: 100 }, 0, 0, 0);
    assert.ok(drawing.text.includes('FINAL SHOWDOWN'));
    assert.ok(drawing.text.includes(`CHIP: "${boss.reply}"`));
    ui.bossWarningTime = 0;
    ui._bossDefeatedUntil = Date.now() + 3000;
    ui._bossDefeatedName = 'THE DIVOT KING';
    ui._bossDefeatedFinal = true;
    ui._bossDefeatedLine = boss.defeatLine;
    drawing = canvas();
    ui.drawHUD(drawing.ctx, { health: 100, maxHealth: 100 }, 0, 0, 0);
    assert.ok(drawing.text.includes('THE TOUR IS FREE'));
    assert.ok(drawing.text.includes('The championship belongs to the players again.'));
    assert.ok(drawing.text.includes(`"${boss.defeatLine}"`));
    UIClass.setStoryEnabled(false);
    ui.showBossWarning('THE DIVOT KING', '', boss.taunt, boss.reply);
    drawing = canvas();
    ui.drawHUD(drawing.ctx, { health: 100, maxHealth: 100 }, 0, 0, 0);
    assert.ok(drawing.text.includes('FINAL SHOWDOWN'));
    assert.ok(!drawing.text.includes(`CHIP: "${boss.reply}"`));
    assert.ok(!drawing.text.includes('The championship belongs to the players again.'));
    assert.ok(!drawing.text.includes(`"${boss.defeatLine}"`));
});

test('champion celebrations identify the cleared course', () => {
    const { context } = setup();
    const { ui, levels, UIClass } = context;
    ui._bossDefeatedUntil = Date.now() + 3000;
    ui._bossDefeatedName = 'THE BIG IRON';
    ui._bossDefeatedCourse = levels[3].name;
    ui._bossDefeatedLine = levels[3].boss.defeatLine;
    ui._bossDefeatedColor = '#FFBD62';
    let drawing = canvas();
    ui.drawHUD(drawing.ctx, { health: 100, maxHealth: 100 }, 0, 0, 0);
    assert.ok(drawing.text.includes('CHAMPION DEFEATED'));
    assert.ok(drawing.text.includes('THE BIG IRON CONCEDES'));
    assert.ok(drawing.text.includes(`${levels[3].name.toUpperCase()} CLEARED`));
    assert.ok(drawing.text.includes(`"${levels[3].boss.defeatLine}"`));
    UIClass.setStoryEnabled(false);
    drawing = canvas();
    ui.drawHUD(drawing.ctx, { health: 100, maxHealth: 100 }, 0, 0, 0);
    assert.ok(!drawing.text.includes(`"${levels[3].boss.defeatLine}"`));
});

test('course map waits for confirmation, animates, and loads the next stage once', () => {
    const { context } = setup();
    const { game, ui, levels } = context;
    game.ui = ui;
    game.state = 'LEVEL_COMPLETE';
    game.currentLevelIndex = 0;
    game._levelCompleteWait = 0.1;
    game.audioManager = { playSound() {} };
    game.dispatchGameStateChange = () => {};
    const loaded = [];
    game.loadLevel = index => loaded.push(index);

    game.update(0.1);
    game.update(1);
    assert.equal(game.state, 'COURSE_MAP');
    assert.deepEqual(loaded, []);
    game.update(1);
    game.update(10);
    assert.equal(game.state, 'COURSE_MAP');
    assert.equal(game._courseMapProgress, null);

    const drawing = canvas();
    ui.drawCourseMap(drawing.ctx, levels, 0, null);
    assert.ok(drawing.text.includes('UP NEXT: HOLE 2  /  PINE VALLEY PLAYOFF'));
    for (let i = 0; i < levels.length; i += 2) {
        assert.ok(drawing.text.includes(levels[i].name.toUpperCase()));
    }

    game.canvas = { getBoundingClientRect: () => ({ left: 100, top: 50, width: 640, height: 360 }) };
    game._handleCourseMapPointer(110, 60);
    assert.equal(game._courseMapProgress, null);
    const button = ui.getCourseMapButton();
    game._handleCourseMapPointer(100 + (button.x + button.width / 2) / 2, 50 + (button.y + button.height / 2) / 2);
    assert.equal(game._courseMapProgress, 0);
    game.update(0.55);
    assert.ok(game._courseMapProgress > 0 && game._courseMapProgress < 1);
    game._advanceCourseMap();
    game.update(0.55);
    assert.equal(game.transitionState, 'FADE_OUT');
    game.update(1);
    assert.deepEqual(loaded, [1]);
    assert.equal(game.state, 'PLAYING');
});

test('the final stage fades directly to victory instead of opening the course map', () => {
    const { context } = setup();
    const { game, levels } = context;
    game.state = 'LEVEL_COMPLETE';
    game.currentLevelIndex = levels.length - 1;
    game._levelCompleteWait = 0.1;
    game.victory = () => { game.state = 'VICTORY'; };
    game.update(0.1);
    game.update(1);
    assert.equal(game.state, 'VICTORY');
});

test('every campaign transition has a renderable map destination', () => {
    const { context } = setup();
    const { ui, levels } = context;
    for (let index = 0; index < levels.length - 1; index++) {
        const drawing = canvas();
        ui.drawCourseMap(drawing.ctx, levels, index, 0.5);
        assert.ok(drawing.text.includes(`UP NEXT: HOLE ${index + 2}  /  ${levels[index + 1].name.toUpperCase()}`));
    }
});

test('map input accepts keyboard and button taps without triggering gameplay', () => {
    const { context } = setup();
    const { game, ui } = context;
    const windowHandlers = {};
    const canvasHandlers = {};
    context.window = { addEventListener: (type, handler) => { windowHandlers[type] = handler; } };
    context.document.addEventListener = () => {};
    game.canvas = {
        addEventListener: (type, handler) => { canvasHandlers[type] = handler; },
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 })
    };
    game.ui = ui;
    game.state = 'COURSE_MAP';
    game._courseMapProgress = null;
    game._touchKeys = new Set();
    game.player = { handleInput() { throw new Error('map input reached gameplay'); } };
    game.audioManager = { playSound() {} };
    game.setupInput();

    windowHandlers.keydown({ code: 'Enter', repeat: true, preventDefault() {} });
    assert.equal(game._courseMapProgress, null);
    windowHandlers.keydown({ code: 'Enter', repeat: false, preventDefault() {} });
    assert.equal(game._courseMapProgress, 0);

    game._courseMapProgress = null;
    const button = ui.getCourseMapButton();
    canvasHandlers.touchstart({
        preventDefault() {},
        changedTouches: [{ clientX: button.x + button.width / 2, clientY: button.y + button.height / 2 }]
    });
    assert.equal(game._courseMapProgress, 0);
    canvasHandlers.touchmove({ preventDefault() {} });
});

test('map movement plays one engine rev per animation', () => {
    const { context } = setup();
    const { game } = context;
    const sounds = [];
    game.state = 'COURSE_MAP';
    game._courseMapProgress = null;
    game.audioManager = { playSound: name => sounds.push(name) };

    game._advanceCourseMap();
    game._advanceCourseMap();
    assert.deepEqual(sounds, ['ui_confirm', 'course_drive']);
    game.update(0.3);
    game.update(0.3);
    game.update(0.1);
    game.update(0.4);
    game.update(0.1);
    assert.deepEqual(sounds, ['ui_confirm', 'course_drive']);
});
