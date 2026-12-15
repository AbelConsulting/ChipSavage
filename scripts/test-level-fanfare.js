const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.join(__dirname, '..');

test('the completion fanfare is audible, ends within the transition, and is packaged in both formats', () => {
    const directory = path.join('assets', 'audio', 'sfx');
    for (const extension of ['wav', 'ogg']) {
        const file = `level_complete_fanfare.${extension}`;
        const source = fs.readFileSync(path.join(root, directory, file));
        const packaged = fs.readFileSync(path.join(root, 'www', directory, file));
        assert.deepEqual(packaged, source);
        assert.equal(source.toString('ascii', 0, 4), extension === 'wav' ? 'RIFF' : 'OggS');
    }

    const wav = fs.readFileSync(path.join(root, directory, 'level_complete_fanfare.wav'));
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
    assert.equal(wav.readUInt16LE(20), 1);
    assert.equal(wav.readUInt16LE(22), 1);
    assert.equal(wav.readUInt16LE(34), 16);
    const rate = wav.readUInt32LE(24);
    const count = wav.readUInt32LE(40) / 2;
    assert.ok(count / rate > 1 && count / rate < 2, 'fanfare must finish before the next level');
    let peak = 0;
    for (let i = 0; i < count; i++) peak = Math.max(peak, Math.abs(wav.readInt16LE(44 + i * 2)));
    assert.ok(peak > 10000 && peak < 32767, 'fanfare must be audible without clipping');
    assert.ok(Math.abs(wav.readInt16LE(44 + (count - 1) * 2)) < 100, 'fanfare should end without a click');
});

test('campaign and survival resolve to their respective sounds in both builds', () => {
    for (const base of [root, path.join(root, 'www')]) {
        const main = fs.readFileSync(path.join(base, 'js', 'main.js'), 'utf8');
        assert.match(main, /\['level_complete', 'assets\/audio\/sfx\/level_complete_fanfare\.wav'\]/);
        assert.match(main, /\['wave_complete', 'assets\/audio\/sfx\/level_complete\.wav'\]/);
    }
});
