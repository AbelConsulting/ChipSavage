const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const sharp = require('sharp');

const root = path.join(__dirname, '..');

function setup(mode = 'low', failResize = false) {
    let preference = mode;
    const resized = [];
    const drawn = [];
    const warnings = [];
    const context = vm.createContext({
        console: { warn: (...args) => warnings.push(args) },
        localStorage: { getItem: () => preference },
        document: { createElement: () => {
            const canvas = {
                getContext: () => failResize ? null : ({ drawImage: (...args) => resized.push({ canvas, args }) })
            };
            return canvas;
        } },
        __err: (source, error) => { throw error; }
    });
    for (const file of ['levelData', 'level']) {
        vm.runInContext(fs.readFileSync(path.join(root, 'js', `${file}.js`), 'utf8'), context);
    }
    vm.runInContext('globalThis.levels = LEVEL_CONFIGS; globalThis.level = new Level(1280, 720);', context);
    const ctx = new Proxy({
        canvas: { width: 1280, height: 720 },
        drawImage: image => drawn.push(image),
        createLinearGradient: () => ({ addColorStop() {} })
    }, {
        get: (target, key) => key in target ? target[key] : () => {},
        set: (target, key, value) => { target[key] = value; return true; }
    });
    return { ...context, ctx, resized, drawn, warnings, setMode: value => { preference = value; } };
}

test('all configured campaign backgrounds resolve to decodable packaged artwork', async () => {
    const { levels } = setup();
    const names = new Set(levels.map(level => level.background));
    for (const name of names) {
        const base = /^bg_\d+$/.test(name) ? name : `${name.replace(/^bg_/, '')}_bg`;
        for (const dir of ['', 'www']) {
            const file = path.join(root, dir, 'assets', 'sprites', 'backgrounds', `${base}.png`);
            const metadata = await sharp(file).metadata();
            assert.ok(metadata.width > 0 && metadata.height > 0, file);
        }
    }
});

test('low mobile mode displays and reuses a resized panorama without changing other modes', () => {
    const { level, ctx, resized, drawn, setMode } = setup();
    const image = { width: 1920, height: 1080 };
    level.backgroundName = 'bg_1';
    level.cachedSprites.bg_1 = image;
    level.useMobileOptimizations = true;
    level.draw(ctx, 0, 0, 1280, 720);
    assert.equal(resized.length, 1);
    const scaled = resized[0].canvas;
    assert.equal(scaled.width, 960);
    assert.equal(scaled.height, 540);
    assert.ok(drawn.includes(scaled));
    assert.equal(resized[0].args[0], image);

    level.draw(ctx, 0, 0, 1280, 720);
    assert.equal(resized.length, 1);
    drawn.length = 0;
    setMode('high');
    level.draw(ctx, 0, 0, 1280, 720);
    assert.ok(drawn.includes(image));
    drawn.length = 0;
    setMode('low');
    level.useMobileOptimizations = false;
    level.draw(ctx, 0, 0, 1280, 720);
    assert.ok(drawn.includes(image));
});

test('a failed resize reports the error and still draws the original panorama', () => {
    const { level, ctx, drawn, warnings } = setup('low', true);
    const image = { width: 1920, height: 1080 };
    level.useMobileOptimizations = true;
    level.cachedSprites[level.backgroundName] = image;
    level.draw(ctx, 0, 0, 1280, 720);
    level.draw(ctx, 0, 0, 1280, 720);
    assert.ok(drawn.includes(image));
    assert.equal(warnings.length, 1);
});
