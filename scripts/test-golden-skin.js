const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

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

test('Euro Golfer uses a full navy, red, and white palette and preserves transparency', () => {
    const skin = createSkinContext();
    const sprite = {
        width: 3,
        height: 1,
        pixels: new Uint8ClampedArray([
            120, 120, 120, 255,
            220, 220, 220, 255,
            140, 140, 140, 0
        ])
    };
    const tinted = skin.getTintedFor(sprite, 'euro-golfer');

    assert.ok(tinted.pixels[0] > tinted.pixels[1], 'midtones should carry the crimson accent');
    assert.ok(tinted.pixels[4] > 220, 'highlights should read as clean whites');
    assert.deepEqual(Array.from(tinted.pixels.slice(8)), [140, 140, 140, 0]);
    assert.equal(skin.getAuraColor('euro-golfer'), '#FFD166');
    assert.equal(skin.getTintedFor(sprite, 'euro-golfer'), tinted);
    const animation = { spriteSheet: sprite, draw() { assert.equal(this.spriteSheet, tinted); } };
    skin.drawAnimation(animation, {}, 0, 0, 64, 64, false, 'euro-golfer');
    assert.equal(animation.spriteSheet, sprite);
});
