/*!
 * goldenSkin.js — Procedural cosmetic skins for the Chip Savage.
 *
 * Generates cosmetic copies of Chip's existing sprite sheets at runtime.
 * Gradient palettes tint the whole sprite; Green Jacket recolors only clothing.
 * Alpha is preserved so silhouettes and animation timing remain unchanged.
 *
 * Public API:
 *   GoldenSkin.getPalettes()                       → [{id,label,aura}, …]
 *   GoldenSkin.hasPalette(id)                      → boolean
 *   GoldenSkin.getAuraColor(id)                    → '#RRGGBB'
 *   GoldenSkin.getTintedFor(image, paletteId?, animationState?) → canvas | image
 *   GoldenSkin.drawAnimation(anim, ctx, x, y, w, h, flip, paletteId?, animationState?)
 *
 * Caching: each palette (and Green Jacket animation state) has a WeakMap keyed
 * by source image, so a sheet is processed only once per variant and state.
 */

const GoldenSkin = (() => {
    'use strict';

    // Gradient palette stops are sorted by luminance from 0 to 1.
    const PALETTES = Object.freeze({
        gold: {
            id: 'gold',
            label: 'Gold',
            aura: '#FFC857',
            stops: [
                { l: 0.00, r: 0x3a, g: 0x22, b: 0x06 },
                { l: 0.08, r: 0x6a, g: 0x42, b: 0x0a },
                { l: 0.20, r: 0xa8, g: 0x70, b: 0x14 },
                { l: 0.40, r: 0xe0, g: 0xa8, b: 0x28 },
                { l: 0.65, r: 0xff, g: 0xd8, b: 0x60 },
                { l: 0.85, r: 0xff, g: 0xee, b: 0xa8 },
                { l: 1.00, r: 0xff, g: 0xfa, b: 0xe0 }
            ]
        },
        sapphire: {
            id: 'sapphire',
            label: 'Sapphire',
            aura: '#5AB8FF',
            stops: [
                { l: 0.00, r: 0x06, g: 0x10, b: 0x30 },
                { l: 0.08, r: 0x0c, g: 0x22, b: 0x55 },
                { l: 0.20, r: 0x14, g: 0x3e, b: 0x90 },
                { l: 0.40, r: 0x28, g: 0x70, b: 0xd0 },
                { l: 0.65, r: 0x60, g: 0xb8, b: 0xff },
                { l: 0.85, r: 0xb8, g: 0xe2, b: 0xff },
                { l: 1.00, r: 0xe8, g: 0xf6, b: 0xff }
            ]
        },
        amethyst: {
            id: 'amethyst',
            label: 'Amethyst',
            aura: '#C66BFF',
            stops: [
                { l: 0.00, r: 0x18, g: 0x06, b: 0x2c },
                { l: 0.08, r: 0x32, g: 0x12, b: 0x55 },
                { l: 0.20, r: 0x5e, g: 0x26, b: 0x95 },
                { l: 0.40, r: 0x8c, g: 0x46, b: 0xc8 },
                { l: 0.65, r: 0xc8, g: 0x80, b: 0xff },
                { l: 0.85, r: 0xe2, g: 0xc0, b: 0xff },
                { l: 1.00, r: 0xf6, g: 0xe8, b: 0xff }
            ]
        },
        steel: {
            id: 'steel',
            label: 'Steel',
            aura: '#C8D4E2',
            stops: [
                { l: 0.00, r: 0x12, g: 0x16, b: 0x1c },
                { l: 0.08, r: 0x28, g: 0x2e, b: 0x38 },
                { l: 0.20, r: 0x4a, g: 0x52, b: 0x60 },
                { l: 0.40, r: 0x76, g: 0x82, b: 0x94 },
                { l: 0.65, r: 0xb0, g: 0xbc, b: 0xcc },
                { l: 0.85, r: 0xdc, g: 0xe4, b: 0xee },
                { l: 1.00, r: 0xf4, g: 0xf8, b: 0xfd }
            ]
        },
        'neon-ace': {
            id: 'neon-ace',
            label: 'Neon Ace',
            aura: '#00E5FF',
            stops: [
                { l: 0.00, r: 0x05, g: 0x08, b: 0x1a },
                { l: 0.08, r: 0x0a, g: 0x12, b: 0x38 },
                { l: 0.20, r: 0x1b, g: 0x27, b: 0x73 },
                { l: 0.40, r: 0x41, g: 0x25, b: 0xb1 },
                { l: 0.65, r: 0x00, g: 0xc4, b: 0xff },
                { l: 0.85, r: 0x74, g: 0xff, b: 0xff },
                { l: 1.00, r: 0xf3, g: 0xff, b: 0xff }
            ]
        },
        'rose-goldentee': {
            id: 'rose-goldentee',
            label: 'Rose Goldentee',
            aura: '#FF83B9',
            stops: [
                { l: 0.00, r: 0x30, g: 0x08, b: 0x20 },
                { l: 0.20, r: 0x83, g: 0x1b, b: 0x4d },
                { l: 0.40, r: 0xd9, g: 0x38, b: 0x7d },
                { l: 0.65, r: 0xff, g: 0x85, b: 0xb9 },
                { l: 0.85, r: 0xff, g: 0xcd, b: 0x89 },
                { l: 1.00, r: 0xff, g: 0xf7, b: 0xdf }
            ]
        },
        'green-jacket': {
            id: 'green-jacket',
            label: 'Green Jacket Chip',
            aura: '#48A860'
        }
    });

    // Sleeve areas are in source-sheet coordinates; skin outside them is untouched.
    const JACKET_SLEEVES = {
        idle: [[13, 23, 19, 28], [33, 24, 38, 33], [68, 23, 74, 28], [88, 24, 94, 33],
            [131, 23, 137, 28], [151, 24, 157, 33], [195, 23, 201, 28], [215, 24, 221, 33]],
        walk: [[17, 16, 21, 26], [79, 17, 83, 27], [147, 21, 157, 25], [208, 20, 216, 28]],
        attack: [[14, 22, 18, 26], [29, 23, 35, 27], [91, 23, 96, 27],
            [151, 22, 162, 25], [202, 22, 214, 25]],
        golf_shot: [[16, 23, 21, 29], [27, 23, 31, 29], [75, 25, 81, 31],
            [84, 19, 88, 28], [149, 10, 155, 16], [221, 10, 227, 16]],
        jump: [[27, 19, 33, 23], [82, 45, 88, 51], [135, 37, 143, 42], [220, 14, 226, 20]],
        climb: [[27, 19, 33, 23], [89, 17, 95, 22], [148, 10, 154, 16], [220, 14, 226, 20]],
        kick: [[19, 20, 25, 24], [71, 25, 80, 29], [86, 23, 90, 28],
            [132, 22, 141, 27], [208, 16, 215, 21]],
        hurt: [[15, 20, 20, 27], [30, 21, 37, 25], [79, 20, 84, 27], [94, 21, 101, 25]]
    };
    const JACKET_BODIES = {
        idle: [[16, 14, 37, 32], [71, 14, 93, 32], [134, 13, 157, 31], [198, 13, 221, 31]],
        walk: [[20, 10, 37, 30], [82, 10, 99, 31], [146, 12, 163, 31], [210, 10, 227, 30]],
        attack: [[16, 16, 36, 33], [74, 19, 97, 36], [137, 18, 153, 36], [190, 18, 207, 36]],
        golf_shot: [[15, 13, 32, 31], [68, 12, 86, 30], [137, 11, 153, 30], [210, 11, 226, 30]],
        jump: [[16, 17, 29, 32], [75, 35, 94, 49], [143, 29, 157, 48], [210, 14, 224, 31]],
        climb: [[16, 16, 29, 33], [75, 16, 89, 34], [139, 13, 155, 30], [210, 14, 225, 32]],
        kick: [[24, 16, 40, 33], [69, 15, 85, 32], [124, 15, 141, 29], [197, 12, 213, 30]],
        hurt: [[17, 13, 40, 33], [81, 13, 104, 33]]
    };
    const JACKET_LAPELS = {
        idle: [[25, 17], [80, 17], [143, 16], [206, 16]],
        attack: [[22, 20], [84, 23]],
        golf_shot: [[23, 16], [74, 17]],
        kick: [[76, 19]]
    };

    function _insideAreas(x, y, areas) {
        return (areas || []).some(([left, top, right, bottom]) =>
            x >= left && x <= right && y >= top && y <= bottom);
    }

    const DEFAULT_PALETTE = 'gold';

    // Per-palette WeakMap caches: { gold: WeakMap, sapphire: WeakMap, … }.
    const _caches = Object.create(null);
    for (const id of Object.keys(PALETTES)) _caches[id] = new WeakMap();
    const _jacketCaches = Object.create(null);
    for (const state of Object.keys(JACKET_SLEEVES)) _jacketCaches[state] = new WeakMap();

    function _interp(a, b, t) {
        return {
            r: Math.round(a.r + (b.r - a.r) * t),
            g: Math.round(a.g + (b.g - a.g) * t),
            b: Math.round(a.b + (b.b - a.b) * t)
        };
    }

    function _lumToRgb(stops, L) {
        if (L <= stops[0].l) return stops[0];
        const last = stops[stops.length - 1];
        if (L >= last.l) return last;
        for (let i = 1; i < stops.length; i++) {
            const a = stops[i - 1];
            const b = stops[i];
            if (L <= b.l) return _interp(a, b, (L - a.l) / (b.l - a.l));
        }
        return last;
    }

    function _resolvePalette(id) {
        return (id && PALETTES[id]) || PALETTES[DEFAULT_PALETTE];
    }

    function _isUsable(img) {
        if (!img) return false;
        if (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) {
            return img.complete && img.naturalWidth > 0 && img.naturalHeight > 0;
        }
        return !!(img.width && img.height);
    }

    function _buildCanvas(img, palette, animationState) {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return canvas;

        ctx.drawImage(img, 0, 0);
        let imageData;
        try {
            imageData = ctx.getImageData(0, 0, w, h);
        } catch (e) {
            // Cross-origin tainted canvas — give up and return the source-blit.
            try { console.warn('[GoldenSkin] getImageData blocked:', e); } catch (_) {}
            return canvas;
        }

        const data = imageData.data;
        const stops = palette.stops;
        for (let i = 0; i < data.length; i += 4) {
            const a = data[i + 3];
            if (a === 0) continue;
            const r = data[i], g = data[i + 1], b = data[i + 2];
            const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
            let c;
            if (palette.id === 'green-jacket') {
                const pixel = i / 4;
                const x = pixel % w, y = Math.floor(pixel / w);
                const fabric = _insideAreas(x, y, JACKET_BODIES[animationState]) &&
                    ((g > r * 1.1 && g > b * 1.05) || (b > r * 1.15 && b > g * 1.05));
                const skin = _insideAreas(x, y, JACKET_SLEEVES[animationState]) &&
                    r > 65 && r > g * 1.2 && r > b * 1.3;
                if (!fabric && !skin) continue;
                const shade = Math.round(Math.max(18, Math.min(155, L * 210)));
                c = { r: Math.round(shade * 0.35), g: shade, b: Math.round(shade * 0.48) };
                if (fabric) {
                    for (const [center, top] of JACKET_LAPELS[animationState] || []) {
                        const dx = x - center, dy = y - top;
                        if (dy >= 0 && dy <= 3 && Math.abs(dx) <= (dy < 2 ? 1 : 0)) {
                            c = { r: 220, g: 225, b: 205 };
                            break;
                        }
                        if ((dy === 7 || dy === 11) && dx === 0) {
                            c = { r: 210, g: 174, b: 78 };
                            break;
                        }
                    }
                }
            } else {
                c = _lumToRgb(stops, L);
            }
            data[i]     = c.r;
            data[i + 1] = c.g;
            data[i + 2] = c.b;
        }
        ctx.putImageData(imageData, 0, 0);
        return canvas;
    }

    /**
     * Returns a tinted canvas for `image` under the given palette id (default
     * 'gold'). Falls back to the source image if the input isn't ready or if
     * tinting throws.
     */
    function getTintedFor(image, paletteId, animationState) {
        if (!_isUsable(image)) return image || null;
        const palette = _resolvePalette(paletteId);
        if (palette.id === 'green-jacket' && !JACKET_SLEEVES[animationState]) return image;
        const cache = palette.id === 'green-jacket' ? _jacketCaches[animationState] : _caches[palette.id];
        let cached = cache.get(image);
        if (cached) return cached;
        try {
            cached = _buildCanvas(image, palette, animationState);
            cache.set(image, cached);
            return cached;
        } catch (e) {
            try { console.warn('[GoldenSkin] tint failed:', e); } catch (_) {}
            return image;
        }
    }

    /**
     * Convenience helper for the player render path. Temporarily swaps the
     * animation's spriteSheet to the tinted canvas, calls anim.draw(...), then
     * restores the original. Safe if the animation has no spriteSheet or the
     * palette is unknown — falls back to a regular draw.
     */
    function drawAnimation(anim, ctx, x, y, w, h, flip, paletteId, animationState) {
        if (!anim || typeof anim.draw !== 'function') return;
        const original = anim.spriteSheet;
        const tinted = original ? getTintedFor(original, paletteId, animationState) : null;
        if (!tinted || tinted === original) {
            anim.draw(ctx, x, y, w, h, flip);
            return;
        }
        anim.spriteSheet = tinted;
        try {
            anim.draw(ctx, x, y, w, h, flip);
        } finally {
            anim.spriteSheet = original;
        }
    }

    function getPalettes() {
        return Object.values(PALETTES).map(p => ({ id: p.id, label: p.label, aura: p.aura }));
    }
    function hasPalette(id) { return !!(id && PALETTES[id]); }
    function getAuraColor(id) { return _resolvePalette(id).aura; }

    return {
        getPalettes,
        hasPalette,
        getAuraColor,
        getTintedFor,
        drawAnimation,
        // Back-compat alias from the gold-only era.
        getGoldFor: (img) => getTintedFor(img, DEFAULT_PALETTE)
    };
})();

if (typeof window !== 'undefined') {
    window.GoldenSkin = GoldenSkin;
}
