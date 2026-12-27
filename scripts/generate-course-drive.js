const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const sampleRate = 44100;
const duration = 1.1;
const samples = new Float64Array(Math.round(sampleRate * duration));
const output = path.join(__dirname, '..', 'assets', 'audio', 'sfx', 'course_drive');
let phase = 0;
let noise = 0;
let random = 123456789;

for (let i = 0; i < samples.length; i++) {
    const time = i / sampleRate;
    const acceleration = Math.min(1, time / 0.78);
    const ease = acceleration * acceleration * (3 - 2 * acceleration);
    const release = Math.max(0, (time - 0.78) / 0.32);
    const frequency = 55 + 85 * ease - 40 * release;
    phase += 2 * Math.PI * frequency / sampleRate;
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    noise += ((random / 0x80000000 - 1) - noise) * 0.12;
    const engine = Math.sin(phase) + 0.55 * Math.sin(2 * phase) +
        0.3 * Math.sin(3 * phase) + 0.16 * Math.sin(4 * phase);
    const envelope = Math.min(1, time / 0.06) * Math.min(1, (duration - time) / 0.22);
    samples[i] = envelope * (engine * 0.45 + noise * 0.12);
}

let peak = 0;
for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
const wav = Buffer.alloc(44 + samples.length * 2);
wav.write('RIFF', 0);
wav.writeUInt32LE(wav.length - 8, 4);
wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(sampleRate, 24);
wav.writeUInt32LE(sampleRate * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(samples.length * 2, 40);
samples.forEach((sample, index) => wav.writeInt16LE(Math.round(sample * 0.72 / peak * 32767), 44 + index * 2));
fs.writeFileSync(`${output}.wav`, wav);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${output}.wav`, '-c:a', 'libvorbis', '-q:a', '5', `${output}.ogg`], { stdio: 'inherit' });
console.log(`Generated ${output}.wav and .ogg`);
