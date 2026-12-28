const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const sharp = require('sharp');

const root = path.resolve(__dirname, '..');
const spriteRoot = path.join(root, 'assets', 'sprites', 'characters');
const characters = {
    'neon-ace': 'neon_ace',
    'rose-goldentee': 'rose_goldentee',
    'euro-golfer': 'euro_golfer',
    'tokyo-tempo': 'tokyo_tempo',
    'kingston-drive': 'kingston_drive',
    'shanghai-swing': 'shanghai_swing',
    'mumbai-maestro': 'mumbai_maestro'
};
const sheets = {
    idle: 4, walk: 4, jump: 4, climb: 4, swing: 4, kick: 4, hurt: 2, death: 4
};

test('Premium character sheets contain transparent, visible frames for every action', async () => {
    for (const character of Object.keys(characters)) {
        for (const [name, count] of Object.entries(sheets)) {
            const { data, info } = await sharp(path.join(spriteRoot, character, `${name}.png`))
                .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
            assert.equal(info.width, 64 * count, name);
            assert.equal(info.height, 64, name);
            for (let frame = 0; frame < count; frame++) {
                let visible = 0;
                let transparent = 0;
                for (let y = 0; y < 64; y++) {
                    for (let x = frame * 64; x < (frame + 1) * 64; x++) {
                        const i = (y * info.width + x) * 4;
                        if (data[i + 3] === 0) transparent++;
                        else {
                            visible++;
                            if (character === 'neon-ace' || character === 'rose-goldentee') {
                                assert.ok(!(data[i + 1] > 120 && data[i + 1] > data[i] * 1.35 &&
                                    data[i + 1] > data[i + 2] * 1.35), `${character} ${name} frame ${frame} has green-screen pixels`);
                            }
                        }
                    }
                }
                assert.ok(visible > 100 && transparent > 100, `${character} ${name} frame ${frame} must have artwork and transparency`);
            }
        }
    }
});

test('Kingston Drive retains the green fabric from its transparent source', async () => {
    const { data } = await sharp(path.join(spriteRoot, 'kingston-drive', 'idle.png'))
        .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let greenPixels = 0;
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] && data[i + 1] > 80 &&
            data[i + 1] > data[i] * 1.35 && data[i + 1] > data[i + 2] * 1.35) greenPixels++;
    }
    assert.ok(greenPixels > 20, `green clothing should remain visible: ${greenPixels} pixels`);
});

test('Premium character animations follow player states without changing gameplay animation', () => {
    const context = vm.createContext({ console });
    for (const file of ['spriteLoader.js', 'player.js']) {
        vm.runInContext(fs.readFileSync(path.join(root, 'js', file), 'utf8'), context);
    }
    vm.runInContext(`
        globalThis.loader = spriteLoader;
        globalThis.player = Object.create(Player.prototype);
    `, context);

    const states = {
        idle: 'idle', walk: 'walk', jump: 'jump', climb: 'climb', attack: 'swing',
        golf_shot: 'swing', kick: 'kick', hurt: 'hurt', death: 'death'
    };
    for (const [state, sheet] of Object.entries(states)) {
        context.loader.sprites[`chip_${state}`] = { width: state === 'hurt' ? 128 : 256, height: 64 };
        for (const prefix of Object.values(characters)) {
            context.loader.sprites[`${prefix}_${sheet}`] = { width: sheets[sheet] * 64, height: 64 };
        }
    }
    context.player.loadSprites();
    for (const [variant, prefix] of Object.entries(characters)) {
        for (const [state, sheet] of Object.entries(states)) {
            const original = context.player.animations[state];
            context.player.animationState = state;
            context.player.currentAnimation = original;
            original.currentFrame = original.frameCount - 1;
            const animation = context.player.getCharacterAnimation(variant);
            assert.equal(animation.spriteSheet, context.loader.sprites[`${prefix}_${sheet}`]);
            assert.equal(animation.currentFrame, original.currentFrame);
            assert.equal(context.player.currentAnimation, original);
        }
    }

    const savedAnimation = context.player.currentAnimation;
    delete context.loader.sprites.neon_ace_walk;
    context.player.loadCharacterSprites('neon-ace', 'neon_ace');
    assert.equal(context.player.characterAnimations['neon-ace'].walk, undefined);
    context.loader.sprites.neon_ace_walk = { width: 256, height: 64 };
    context.loader._ready = true;
    for (const callback of context.loader._readyCallbacks.splice(0)) callback();
    assert.ok(context.player.characterAnimations['neon-ace'].walk);
    assert.equal(context.player.currentAnimation, savedAnimation);
});
