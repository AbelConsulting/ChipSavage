const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const sharp = require('sharp');

const root = path.join(__dirname, '..');

function setup(mode = 'low', failResize = false, seamless = false) {
    let preference = mode;
    const resized = [];
    const drawn = [];
    const drawCalls = [];
    const warnings = [];
    let canvasCount = 0;
    const context = vm.createContext({
        console: { warn: (...args) => warnings.push(args) },
        localStorage: { getItem: () => preference },
        document: { createElement: () => {
            const fail = failResize && canvasCount++ === 0;
            const canvas = {
                getContext: () => fail ? null : ({
                    drawImage: (...args) => resized.push({ canvas, args }),
                    createLinearGradient: () => ({ addColorStop() {} }),
                    getImageData: () => {
                        const data = new Uint8ClampedArray(canvas.height * 8);
                        if (!seamless) {
                            for (let i = 4; i < data.length; i += 8) data[i] = 255;
                        }
                        return { data };
                    },
                    fillRect() {}
                })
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
        drawImage: (...args) => { drawn.push(args[0]); drawCalls.push(args); },
        createLinearGradient: () => ({ addColorStop() {} })
    }, {
        get: (target, key) => key in target ? target[key] : () => {},
        set: (target, key, value) => { target[key] = value; return true; }
    });
    return { ...context, ctx, resized, drawn, drawCalls, warnings, setMode: value => { preference = value; } };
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

test('the first three panoramas have matching loop edges in both asset copies', async () => {
    for (const name of ['bg_1', 'bg_2', 'bg_3']) {
        const relative = path.join('assets', 'sprites', 'backgrounds', `${name}.png`);
        const source = fs.readFileSync(path.join(root, relative));
        assert.deepEqual(fs.readFileSync(path.join(root, 'www', relative)), source);
        const { data, info } = await sharp(source).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        assert.equal(info.width, 1920, name);
        assert.equal(info.height, 1080, name);
        for (let y = 0; y < info.height; y++) {
            for (let channel = 0; channel < info.channels; channel++) {
                assert.equal(data[y * info.width * info.channels + channel],
                    data[(y * info.width + info.width - 1) * info.channels + channel], `${name} row ${y}`);
            }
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
    assert.equal(resized.length, 6);
    const scaled = resized[0].canvas;
    assert.equal(scaled.width, 960);
    assert.equal(scaled.height, 540);
    const tile = resized[3].canvas;
    assert.equal(tile.width, 864);
    assert.equal(tile.height, 540);
    assert.ok(drawn.includes(tile));
    assert.equal(resized[0].args[0], image);

    level.draw(ctx, 0, 0, 1280, 720);
    assert.equal(resized.length, 6);
    drawn.length = 0;
    setMode('high');
    level.draw(ctx, 0, 0, 1280, 720);
    assert.equal(level._seamlessBackground.source, image);
    assert.ok(drawn.includes(level._seamlessBackground.canvas));
    drawn.length = 0;
    setMode('low');
    level.useMobileOptimizations = false;
    level.draw(ctx, 0, 0, 1280, 720);
    assert.equal(level._seamlessBackground.source, image);
    assert.ok(drawn.includes(level._seamlessBackground.canvas));
});

test('a failed resize reports the error and still draws the original panorama', () => {
    const { level, ctx, drawn, warnings } = setup('low', true);
    const image = { width: 1920, height: 1080 };
    level.useMobileOptimizations = true;
    level.cachedSprites[level.backgroundName] = image;
    level.draw(ctx, 0, 0, 1280, 720);
    level.draw(ctx, 0, 0, 1280, 720);
    assert.equal(level._seamlessBackground.source, image);
    assert.ok(drawn.includes(level._seamlessBackground.canvas));
    assert.equal(warnings.length, 1);
});

test('seamless tiles cover the viewport at positive and negative camera offsets', () => {
    const { level, ctx, drawCalls, resized } = setup('high');
    const image = { width: 1920, height: 1080 };
    level.cachedSprites[level.backgroundName] = image;
    level.backgroundParallax = 1;
    for (const cameraX of [0, 512, 2048, -1]) {
        drawCalls.length = 0;
        level.draw(ctx, cameraX, 0, 1280, 720);
        const tile = level._seamlessBackground.canvas;
        const tiles = drawCalls.filter(args => args[0] === tile);
        assert.equal(tile.width, 1728);
        assert.ok(tiles[0][5] <= 0);
        assert.ok(tiles[tiles.length - 1][5] + tiles[tiles.length - 1][7] >= 1280);
        for (let i = 1; i < tiles.length; i++) {
            assert.equal(tiles[i][5], tiles[i - 1][5] + tiles[i - 1][7]);
        }
    }
    assert.equal(resized.length, 5);
});

test('already seamless backgrounds are preserved and reused', () => {
    const { level, ctx, resized, drawn } = setup('high', false, true);
    const image = { width: 1920, height: 1080 };
    level.cachedSprites[level.backgroundName] = image;
    level.draw(ctx, 0, 0, 1280, 720);
    level.draw(ctx, 100, 0, 1280, 720);
    assert.equal(level._seamlessBackground.canvas, image);
    assert.ok(drawn.includes(image));
    assert.equal(resized.length, 2);
});

test('a failed seamless conversion warns once and keeps the original panorama', () => {
    const { level, ctx, document, drawn, warnings } = setup('high');
    const image = { width: 1920, height: 1080 };
    document.createElement = () => ({ getContext: () => null });
    level.cachedSprites[level.backgroundName] = image;
    level.draw(ctx, 0, 0, 1280, 720);
    level.draw(ctx, 100, 0, 1280, 720);
    assert.ok(drawn.includes(image));
    assert.equal(warnings.length, 1);
});
