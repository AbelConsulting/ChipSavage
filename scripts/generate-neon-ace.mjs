import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const character = process.argv[2] || 'neon-ace';
const bossPrefixes = {
    'gopher-boss': 'gopher',
    'big-iron': 'big_iron',
    'range-rat': 'range_rat',
    'slice-king': 'slice_king',
    'bogeyman': 'bogeyman',
    'dr-divot': 'dr_divot',
    'caddie-crusher': 'caddie_crusher',
    'sand-trap': 'sand_trap',
    'scratch-king': 'scratch_king',
    'divot-king': 'divot_king'
};
if (!['neon-ace', 'rose-goldentee', 'euro-golfer', 'tokyo-tempo', 'kingston-drive', 'shanghai-swing', 'mumbai-maestro'].includes(character) && !Object.hasOwn(bossPrefixes, character)) {
    throw new Error(`Unknown character: ${character}`);
}
const directory = path.join(root, 'assets', 'sprites', 'characters', character);
const cellSize = 256;
const isBoss = Object.hasOwn(bossPrefixes, character);
const frameSize = isBoss ? 128 : 64;
const outputDirectory = isBoss ? path.join(root, 'assets', 'sprites', 'enemies') : directory;

const sheets = isBoss ? [
    { source: 'source.png', rows: character === 'divot-king'
        ? ['idle', 'attack', 'throw', 'hurt']
        : ['idle', 'walk', 'attack', 'hurt'] }
] : [
    { source: 'source-movement.png', rows: ['idle', 'walk', 'jump', 'swing'] },
    { source: 'source-actions.png', rows: ['climb', 'kick', 'hurt', 'death'] }
];

for (const { source, rows } of sheets) {
    const sourcePath = path.join(directory, source);
    const metadata = await sharp(sourcePath).metadata();
    if (metadata.width !== cellSize * 4 || metadata.height !== cellSize * 4) {
        throw new Error(`${source} must be a 1024x1024 sheet`);
    }

    for (const [row, name] of rows.entries()) {
        const frames = name === 'hurt' && !isBoss
            ? (character === 'euro-golfer' ? [0, 1] : [0, 2])
            : [0, 1, 2, 3];
        const composites = [];
        for (const [index, column] of frames.entries()) {
            const { data, info } = await sharp(sourcePath)
                .extract({ left: column * cellSize, top: row * cellSize, width: cellSize, height: cellSize })
                .ensureAlpha().raw().toBuffer({ resolveWithObject: true });

            if (!['tokyo-tempo', 'kingston-drive', 'shanghai-swing', 'mumbai-maestro'].includes(character)) {
                for (let i = 0; i < data.length; i += 4) {
                    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
                    if (isBoss ? (g > 170 && r < 100 && b < 100) : (g > 80 && g > r * 1.35 && g > b * 1.35)) {
                        data[i + 3] = 0;
                    }
                }
            }

            const frame = await sharp(data, { raw: info })
                .resize(frameSize, frameSize, { kernel: 'nearest' })
                .png().toBuffer();
            composites.push({ input: frame, left: index * frameSize, top: 0 });
        }

        await sharp({
            create: {
                width: frames.length * frameSize,
                height: frameSize,
                channels: 4,
                background: { r: 0, g: 0, b: 0, alpha: 0 }
            }
        }).composite(composites).png().toFile(path.join(outputDirectory, `${isBoss ? bossPrefixes[character] + '_' : ''}${name}.png`));
    }
}

console.log(`Generated ${character} animation sheets.`);
