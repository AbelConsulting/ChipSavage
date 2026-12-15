import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const iconDir = path.join(root, 'assets', 'icons');
const resourceDir = path.join(root, 'android', 'app', 'src', 'main', 'res');
const background = '#176B49';
const size = 1024;
const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

await fs.mkdir(iconDir, { recursive: true });
const artwork = await fs.readFile(path.join(iconDir, 'chip-savage-art.png'));
const artBackground = await sharp(artwork)
    .resize(size, size)
    .blur(28)
    .modulate({ brightness: 0.48, saturation: 0.7 })
    .png()
    .toBuffer();
const hero = await sharp(artwork)
    .resize(760, 760)
    .png()
    .toBuffer();

const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <defs>
        <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#FFF5C4"/><stop offset=".48" stop-color="#F6D46E"/><stop offset="1" stop-color="#D28B2F"/></linearGradient>
        <linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#071E27" stop-opacity=".92"/><stop offset="1" stop-color="#071E27" stop-opacity="0"/></linearGradient>
        <linearGradient id="bottomFade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#071E27" stop-opacity="0"/><stop offset="1" stop-color="#071E27" stop-opacity=".94"/></linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feOffset dy="6"/><feComponentTransfer><feFuncA type="linear" slope=".8"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <image width="1024" height="1024" href="data:image/png;base64,${artBackground.toString('base64')}"/>
    <image x="132" y="132" width="760" height="760" href="data:image/png;base64,${hero.toString('base64')}"/>
    <rect width="1024" height="230" fill="url(#topFade)"/>
    <rect y="790" width="1024" height="234" fill="url(#bottomFade)"/>
    <text x="512" y="150" text-anchor="middle" textLength="500" lengthAdjust="spacingAndGlyphs" fill="#FFF9E8" stroke="#10352D" stroke-width="16" paint-order="stroke" font-family="Arial Black, Impact, sans-serif" font-size="140" font-weight="900" letter-spacing="10" filter="url(#shadow)">CHIP</text>
    <text x="512" y="974" text-anchor="middle" textLength="760" lengthAdjust="spacingAndGlyphs" fill="url(#gold)" stroke="#10352D" stroke-width="18" paint-order="stroke" font-family="Arial Black, Impact, sans-serif" font-size="126" font-weight="900" letter-spacing="8" filter="url(#shadow)">SAVAGE</text>
    <path d="M226 182H798" stroke="#F6D46E" stroke-opacity=".8" stroke-width="3" stroke-linecap="round"/>
</svg>`;
const logoSvgPath = path.join(iconDir, 'chip-savage-logo.svg');
await fs.writeFile(logoSvgPath, logoSvg, 'utf8');
const logo = await sharp(Buffer.from(logoSvg)).png().toBuffer();

async function foreground(subjectSize) {
    const subject = await sharp(logo)
        .resize(subjectSize, subjectSize)
        .png().toBuffer();
    return sharp({ create: { width: size, height: size, channels: 4, background: transparent } })
        .composite([{ input: subject, left: (size - subjectSize) / 2, top: (size - subjectSize) / 2 }])
        .png().toBuffer();
}

const adaptiveForeground = await foreground(420);
const maskableForeground = await foreground(560);
const { data, info } = await sharp(adaptiveForeground).raw().toBuffer({ resolveWithObject: true });
let opaquePixels = 0;
for (let row = 0; row < info.height; row++) {
    for (let column = 0; column < info.width; column++) {
        if (data[(row * info.width + column) * 4 + 3] === 0) continue;
        opaquePixels++;
        assert.ok(Math.hypot(column + 0.5 - size / 2, row + 0.5 - size / 2) <= size * 33 / 108,
            'Logo must remain inside the adaptive icon safe circle');
    }
}
assert.ok(opaquePixels > 10000, 'Foreground must contain visible logo artwork');

const maskable = await sharp({ create: { width: size, height: size, channels: 3, background } })
    .composite([{ input: maskableForeground }]).png().toBuffer();
await sharp(maskable).toFile(path.join(iconDir, 'chip-maskable-1024.png'));
await sharp(logo).resize(512, 512, { kernel: 'nearest' }).flatten({ background }).removeAlpha()
    .png().toFile(path.join(iconDir, 'chip-play-store-512.png'));
await sharp(maskable).resize(512, 512, { kernel: 'nearest' }).png().toFile(path.join(iconDir, 'chip-maskable-512.png'));
await sharp(maskable).resize(192, 192).png().toFile(path.join(iconDir, 'chip-maskable-192.png'));

for (const [density, launcherSize, foregroundSize] of [
    ['mdpi', 48, 108], ['hdpi', 72, 162], ['xhdpi', 96, 216],
    ['xxhdpi', 144, 324], ['xxxhdpi', 192, 432]
]) {
    const directory = path.join(resourceDir, `mipmap-${density}`);
    await fs.mkdir(directory, { recursive: true });
    await sharp(adaptiveForeground).resize(foregroundSize, foregroundSize)
        .png().toFile(path.join(directory, 'ic_launcher_foreground.png'));
    await sharp(maskable).resize(launcherSize, launcherSize)
        .png().toFile(path.join(directory, 'ic_launcher.png'));
    const circle = Buffer.from(`<svg width="${launcherSize}" height="${launcherSize}"><circle cx="${launcherSize / 2}" cy="${launcherSize / 2}" r="${launcherSize / 2}" fill="white"/></svg>`);
    await sharp(maskable).resize(launcherSize, launcherSize)
        .composite([{ input: circle, blend: 'dest-in' }])
        .png().toFile(path.join(directory, 'ic_launcher_round.png'));
}

console.log('Generated Chip launcher and store icons; adaptive foreground safe-circle check passed.');