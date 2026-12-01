const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { test } = require('node:test');
const sharp = require('sharp');

const root = path.resolve(__dirname, '..');
const storeIcon = path.join(root, 'assets', 'icons', 'chip-play-store-512.png');

async function assertMatchesStoreIcon(icon, region) {
    const actual = await sharp(icon).extract(region).removeAlpha().raw().toBuffer();
    const expected = await sharp(storeIcon).resize(region.width, region.height).removeAlpha().raw().toBuffer();
    let difference = 0;
    for (let i = 0; i < actual.length; i++) difference += Math.abs(actual[i] - expected[i]);
    assert.ok(difference / actual.length < 12, `${icon} should contain the framed store logo`);
}

test('web home-screen icon uses the store logo within the maskable safe area', async () => {
    const icon = path.join(root, 'assets', 'icons', 'chip-maskable-1024.png');
    await assertMatchesStoreIcon(icon, { left: 232, top: 232, width: 560, height: 560 });
    const { data, info } = await sharp(icon).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const background = data.subarray(0, 3);
    for (let y = 0; y < info.height; y++) {
        for (let x = 0; x < info.width; x++) {
            if (Math.hypot(x + 0.5 - info.width / 2, y + 0.5 - info.height / 2) > info.width * 0.4) {
                const offset = (y * info.width + x) * 3;
                assert.deepEqual(data.subarray(offset, offset + 3), background);
            }
        }
    }
    for (const size of [192, 512, 1024]) {
        const name = `chip-maskable-${size}.png`;
        assert.deepEqual(
            await fs.readFile(path.join(root, 'www', 'assets', 'icons', name)),
            await fs.readFile(path.join(root, 'assets', 'icons', name))
        );
    }
});

test('Android adaptive foreground uses the store logo within the safe area', async () => {
    const icon = path.join(root, 'android', 'app', 'src', 'main', 'res', 'mipmap-xxxhdpi', 'ic_launcher_foreground.png');
    await assertMatchesStoreIcon(icon, { left: 128, top: 128, width: 176, height: 176 });
    const { data, info } = await sharp(icon).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < info.height; y++) {
        for (let x = 0; x < info.width; x++) {
            if (data[(y * info.width + x) * 4 + 3] !== 0) {
                assert.ok(Math.hypot(x + 0.5 - info.width / 2, y + 0.5 - info.height / 2) <= info.width * 33 / 108);
            }
        }
    }
});
