const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const variants = [
    'sapphire',
    'amethyst',
    'steel',
    'neon-ace',
    'rose-goldentee',
    'euro-golfer',
    'tokyo-tempo',
    'kingston-drive',
    'shanghai-swing',
    'mumbai-maestro'
];

function createContext(values = {}, platform = 'web') {
    const storage = new Map(Object.entries(values));
    const context = vm.createContext({
        PLATFORM: platform,
        console: { warn() {} },
        document: { readyState: 'loading', addEventListener() {} },
        localStorage: {
            getItem: key => storage.has(key) ? storage.get(key) : null,
            setItem: (key, value) => storage.set(key, String(value)),
            removeItem: key => storage.delete(key)
        }
    });
    context.window = context;
    return context;
}

function loadSkinManager(context) {
    const source = fs.readFileSync(path.join(root, 'js', 'skinManager.js'), 'utf8');
    vm.runInContext(source, context);
}

test('all cosmetic characters are unlocked on every platform and regardless of legacy ownership', () => {
    for (const platform of ['web', 'android', 'steam']) {
        for (const owned of ['0', '1']) {
            const context = createContext({
                'chipsavage.skinPackOwned': owned,
                'chipsavage.founderPassOwned': '0'
            }, platform);
            loadSkinManager(context);
            const manager = context.SkinManager;

            assert.equal(manager.hasAnyUnlockedSkin(), true);
            assert.deepEqual(Array.from(manager.getUnlockedSkinVariants()), variants);
            for (const variant of variants) {
                assert.equal(manager.isSkinUnlocked(variant), true, variant);
                assert.equal(manager.setSkinVariant(variant), true, variant);
            }
            assert.equal(manager.isSkinUnlocked('not-a-skin'), false);
        }
    }
});

test('legacy Green Jacket selection migrates and equipped skin preference persists', () => {
    const context = createContext({
        'chipsavage.useGoldSkin': '1',
        'chipsavage.skinVariant': 'green-jacket'
    });
    loadSkinManager(context);
    assert.equal(context.SkinManager.getSkinVariant(), 'euro-golfer');
    assert.equal(context.SkinManager.isGoldSkinEnabled(), true);
    assert.equal(context.localStorage.getItem('chipsavage.skinVariant'), 'euro-golfer');

    context.SkinManager.setSkinVariant('tokyo-tempo');
    const reloaded = createContext({
        'chipsavage.useGoldSkin': context.localStorage.getItem('chipsavage.useGoldSkin'),
        'chipsavage.skinVariant': context.localStorage.getItem('chipsavage.skinVariant')
    });
    loadSkinManager(reloaded);
    assert.equal(reloaded.SkinManager.getSkinVariant(), 'tokyo-tempo');
    assert.equal(reloaded.SkinManager.isGoldSkinEnabled(), true);
});

test('Clubhouse shows and equips every included character without purchase UI', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const start = html.indexOf("            const chipSavageToggle = document.getElementById('chip-savage-toggle');");
    const end = html.indexOf('            if (playBtn)', start);
    assert.ok(start !== -1 && end !== -1);
    assert.doesNotMatch(html, /purchaseManager\.js|firebase\.js|skin-pack-purchase|skin-pack-restore|Unlock Skin Pack|Restore Purchase/);
    assert.doesNotMatch(fs.readFileSync(path.join(root, 'privacy.html'), 'utf8'), /Google Play Billing|in-app purchases unlock/i);

    const ids = [
        'chip-savage-toggle',
        'euro-golfer-toggle',
        'neon-ace-toggle',
        'rose-goldentee-toggle',
        'tokyo-tempo-toggle',
        'kingston-drive-toggle',
        'shanghai-swing-toggle',
        'mumbai-maestro-toggle',
        'character-selection-status'
    ];
    const context = createContext();
    loadSkinManager(context);
    const elements = {};
    for (const id of ids) {
        const tag = html.match(new RegExp(`<[^>]+id="${id}"[^>]*>`));
        assert.ok(tag, `missing ${id}`);
        const label = { textContent: '' };
        elements[id] = {
            hidden: /\shidden(?:\s|>)/.test(tag[0]),
            attributes: {},
            addEventListener(type, handler) { this[type] = handler; },
            querySelector() { return label; },
            setAttribute(name, value) { this.attributes[name] = value; },
            textContent: '',
            get label() { return label; }
        };
    }
    context.document.getElementById = id => elements[id] || null;
    vm.runInContext(html.slice(start, end), context);

    const chip = elements['chip-savage-toggle'];
    assert.equal(chip.attributes['aria-pressed'], 'true');
    for (const id of ids.slice(1, -1)) {
        const button = elements[id];
        assert.equal(button.hidden, false, `${id} must be visible`);
        button.click();
        assert.equal(context.SkinManager.isGoldSkinEnabled(), true);
        assert.equal(button.attributes['aria-pressed'], 'true');
        chip.click();
        assert.equal(context.SkinManager.isGoldSkinEnabled(), false);
        assert.equal(chip.attributes['aria-pressed'], 'true');
    }

    assert.equal(elements['character-selection-status'].textContent, 'Chip Savage equipped.');
    assert.doesNotMatch(fs.readFileSync(path.join(root, 'js', 'main.js'), 'utf8'), /PurchaseManager/);
    assert.doesNotMatch(fs.readFileSync(path.join(root, 'js', 'skinManager.js'), 'utf8'), /PurchaseManager|skinPackOwned|isTestUnlock/);
    assert.doesNotMatch(fs.readFileSync(path.join(root, 'js', 'analytics.js'), 'utf8'), /trackPurchase|purchase_modal|purchase_failed/);
    assert.doesNotMatch(fs.readFileSync(path.join(root, 'js', 'firebase.js'), 'utf8'), /getEntitlements|setEntitlement/);
});
