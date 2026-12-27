const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const directory = path.join('assets', 'audio', 'sfx');

test('the course drive cue is packaged and fits the map animation without clipping', () => {
    for (const extension of ['wav', 'ogg']) {
        const file = `course_drive.${extension}`;
        const source = fs.readFileSync(path.join(root, directory, file));
        assert.deepEqual(fs.readFileSync(path.join(root, 'www', directory, file)), source);
        assert.equal(source.toString('ascii', 0, 4), extension === 'wav' ? 'RIFF' : 'OggS');
    }

    const wav = fs.readFileSync(path.join(root, directory, 'course_drive.wav'));
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
    const count = wav.readUInt32LE(40) / 2;
    const duration = count / wav.readUInt32LE(24);
    assert.ok(duration >= 1 && duration <= 1.1);
    let peak = 0;
    for (let i = 0; i < count; i++) peak = Math.max(peak, Math.abs(wav.readInt16LE(44 + i * 2)));
    assert.ok(peak > 10000 && peak < 32767);
    assert.ok(Math.abs(wav.readInt16LE(44)) < 100);
    assert.ok(Math.abs(wav.readInt16LE(44 + (count - 1) * 2)) < 100);
});
