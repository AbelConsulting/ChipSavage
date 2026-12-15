const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const sharp = require('sharp');

function createSkinContext() {
    let sourcePixels;
    const document = {
        createElement() {
            const canvas = {
                getContext() {
                    return {
                        drawImage(image) { sourcePixels = image.pixels; },
                        getImageData() { return { data: new Uint8ClampedArray(sourcePixels) }; },
                        putImageData(imageData) { canvas.pixels = imageData.data; }
                    };
                }
            };
            return canvas;
        }
    };
    const context = vm.createContext({ document });
    context.window = context;
    const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'goldenSkin.js'), 'utf8');
    vm.runInContext(source, context);
    return context.GoldenSkin;
}

test('Neon Ace tints sprite pixels and preserves transparent pixels', () => {
    const skin = createSkinContext();
    const sprite = {
        width: 2,
        height: 1,
        pixels: new Uint8ClampedArray([120, 120, 120, 255, 140, 140, 140, 0])
    };

    const tinted = skin.getTintedFor(sprite, 'neon-ace');

    assert.ok(tinted.pixels[2] > tinted.pixels[0], 'Neon Ace should shift the sprite toward cyan');
    assert.ok(tinted.pixels[1] > tinted.pixels[0], 'Neon Ace should retain a bright cyan channel');
    assert.equal(tinted.pixels[3], 255);
    assert.deepEqual(Array.from(tinted.pixels.slice(4)), [140, 140, 140, 0]);
    assert.equal(skin.getAuraColor('neon-ace'), '#00E5FF');
});

test('Green Jacket tailors each Chip animation without changing the silhouette', async () => {
    const skin = createSkinContext();
    for (const state of ['idle', 'walk', 'jump', 'climb', 'attack', 'golf_shot', 'kick', 'hurt']) {
        const { data, info } = await sharp(path.join(__dirname, '..', 'assets', 'sprites', 'characters', `chip_${state}.png`))
            .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        const sprite = { width: info.width, height: info.height, pixels: data };
        const tinted = skin.getTintedFor(sprite, 'green-jacket', state);
        const frames = state === 'hurt' ? 2 : 4;
        const changed = Array(frames).fill(0);
        for (let i = 0; i < data.length; i += 4) {
            assert.equal(tinted.pixels[i + 3], data[i + 3], `${state} alpha`);
            if (tinted.pixels[i] !== data[i] || tinted.pixels[i + 1] !== data[i + 1] || tinted.pixels[i + 2] !== data[i + 2]) {
                const x = (i / 4) % info.width;
                changed[Math.min(frames - 1, Math.floor(x * frames / info.width))]++;
            }
        }
        assert.ok(changed.every(count => count > 10), `${state} needs jacket changes in every frame: ${changed}`);
        assert.equal(skin.getTintedFor(sprite, 'green-jacket', state), tinted);
        assert.equal(skin.getTintedFor(sprite, 'green-jacket', 'death'), sprite);
    }
});

test('Green Jacket keeps Chip’s face and trousers while adding jacket details', async () => {
    const skin = createSkinContext();
    const { data, info } = await sharp(path.join(__dirname, '..', 'assets', 'sprites', 'characters', 'chip_idle.png'))
        .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const sprite = { width: info.width, height: info.height, pixels: data };
    const tinted = skin.getTintedFor(sprite, 'green-jacket', 'idle');
    const pixel = (buffer, x, y) => Array.from(buffer.slice((y * info.width + x) * 4, (y * info.width + x) * 4 + 4));
    assert.deepEqual(pixel(tinted.pixels, 24, 10), pixel(data, 24, 10));
    assert.deepEqual(pixel(tinted.pixels, 24, 42), pixel(data, 24, 42));
    assert.notDeepEqual(pixel(tinted.pixels, 35, 29), pixel(data, 35, 29));
    assert.deepEqual(pixel(tinted.pixels, 26, 17).slice(0, 3), [220, 225, 205]);
    assert.deepEqual(pixel(tinted.pixels, 25, 24).slice(0, 3), [210, 174, 78]);
    const animation = { spriteSheet: sprite, draw() { assert.equal(this.spriteSheet, tinted); } };
    skin.drawAnimation(animation, {}, 0, 0, 64, 64, false, 'green-jacket', 'idle');
    assert.equal(animation.spriteSheet, sprite);
});
