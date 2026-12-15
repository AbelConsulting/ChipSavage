const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const sampleRate = 44100;
const duration = 1.85;
const samples = new Float64Array(Math.round(sampleRate * duration));
const output = path.join(__dirname, '..', 'assets', 'audio', 'sfx', 'level_complete_fanfare');

function horn(frequency, start, length, volume) {
    const first = Math.round(start * sampleRate);
    const count = Math.round(length * sampleRate);
    for (let i = 0; i < count && first + i < samples.length; i++) {
        const time = i / sampleRate;
        const attack = Math.min(1, time / 0.035);
        const release = Math.min(1, (length - time) / 0.16);
        const envelope = attack * Math.max(0, release) * (0.8 + 0.2 * Math.exp(-time * 3));
        const phase = 2 * Math.PI * frequency * time;
        const tone = Math.sin(phase) + 0.38 * Math.sin(2 * phase) +
            0.18 * Math.sin(3 * phase) + 0.07 * Math.sin(4 * phase);
        samples[first + i] += volume * envelope * tone;
    }
}

// Ascending brass calls resolve into a held C-major chord.
for (const [frequency, start] of [[523.25, 0], [659.25, 0.19], [783.99, 0.38]]) {
    horn(frequency, start, 0.23, 0.34);
    horn(frequency / 2, start, 0.23, 0.12);
}
for (const [frequency, volume] of [[523.25, 0.18], [659.25, 0.16], [783.99, 0.18], [1046.5, 0.26]]) {
    horn(frequency, 0.60, 1.05, volume);
}

// A soft drum accent and a short echo give the final chord weight.
let random = 123456789;
for (let i = 0; i < sampleRate * 0.3; i++) {
    const time = i / sampleRate;
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    const noise = random / 0x80000000 - 1;
    const drum = Math.sin(2 * Math.PI * (82 * time - 60 * time * time)) * Math.exp(-time * 20);
    const index = Math.round(0.60 * sampleRate) + i;
    samples[index] += 0.18 * drum + 0.025 * noise * Math.exp(-time * 15);
}
const delay = Math.round(0.085 * sampleRate);
for (let i = delay; i < samples.length; i++) samples[i] += samples[i - delay] * 0.16;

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
