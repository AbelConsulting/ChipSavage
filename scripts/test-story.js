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
    drawing = canvas();
    ui.drawHUD(drawing.ctx, { health: 100, maxHealth: 100 }, 0, 0, 0);
    assert.ok(drawing.text.includes('THE TOUR IS FREE'));
    assert.ok(drawing.text.includes('The championship belongs to the players again.'));
    UIClass.setStoryEnabled(false);
    ui.showBossWarning('THE DIVOT KING', '', boss.taunt, boss.reply);
    drawing = canvas();
    ui.drawHUD(drawing.ctx, { health: 100, maxHealth: 100 }, 0, 0, 0);
    assert.ok(drawing.text.includes('FINAL SHOWDOWN'));
    assert.ok(!drawing.text.includes(`CHIP: "${boss.reply}"`));
    assert.ok(!drawing.text.includes('The championship belongs to the players again.'));
});
