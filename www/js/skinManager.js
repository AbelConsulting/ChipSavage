const SkinManager = (() => {
    'use strict';

    const VALID_SKIN_VARIANTS = Object.freeze(['sapphire', 'amethyst', 'steel', 'neon-ace', 'rose-goldentee', 'euro-golfer', 'tokyo-tempo', 'kingston-drive', 'shanghai-swing', 'mumbai-maestro']);
    const STORAGE_KEY_ENABLED = 'chipsavage.useGoldSkin';
    const STORAGE_KEY_VARIANT = 'chipsavage.skinVariant';
    const listeners = new Set();
    let initialized = false;
    let enabled = readPreference(STORAGE_KEY_ENABLED) === '1';
    let variant = readPreference(STORAGE_KEY_VARIANT);
    if (variant === 'green-jacket') {
        variant = 'euro-golfer';
        try { localStorage.setItem(STORAGE_KEY_VARIANT, variant); } catch (error) {}
    }
    if (!VALID_SKIN_VARIANTS.includes(variant)) variant = VALID_SKIN_VARIANTS[0];

    function readPreference(key) {
        try { return localStorage.getItem(key); }
        catch (error) { return null; }
    }

    function notify() {
        for (const listener of listeners) {
            try { listener(hasAnyUnlockedSkin()); } catch (error) {}
        }
    }

    function initialize() {
        if (initialized) return;
        initialized = true;
        if (window.PurchaseManager && typeof PurchaseManager.onChange === 'function') {
            PurchaseManager.onChange(notify);
        }
    }

    function hasAnyUnlockedSkin() {
        if (isTestUnlockEnabled()) return true;
        if (window.PurchaseManager && typeof PurchaseManager.hasSkinPack === 'function') {
            return PurchaseManager.hasSkinPack();
        }
        return window.PLATFORM === 'steam' || readPreference('chipsavage.skinPackOwned') === '1';
    }

    function isTestUnlockEnabled() {
        return typeof Config !== 'undefined' && Config.SKIN_PACK_TEST_UNLOCKED === true;
    }

    function isSkinUnlocked(id) {
        return VALID_SKIN_VARIANTS.includes(id) && hasAnyUnlockedSkin();
    }

    function isGoldSkinEnabled() {
        return enabled && isSkinUnlocked(variant);
    }

    function setGoldSkinEnabled(on) {
        const next = !!on;
        if (enabled === next) return;
        enabled = next;
        try {
            if (next) localStorage.setItem(STORAGE_KEY_ENABLED, '1');
            else localStorage.removeItem(STORAGE_KEY_ENABLED);
        } catch (error) {}
        notify();
    }

    function getSkinVariant() { return variant; }
    function getSkinVariants() { return VALID_SKIN_VARIANTS.slice(); }
    function getUnlockedSkinVariants() { return VALID_SKIN_VARIANTS.filter(isSkinUnlocked); }

    function setSkinVariant(id) {
        if (!isSkinUnlocked(id)) return false;
        if (variant === id) return true;
        variant = id;
        try { localStorage.setItem(STORAGE_KEY_VARIANT, id); } catch (error) {}
        notify();
        return true;
    }

    function onChange(listener) {
        if (typeof listener !== 'function') return () => {};
        listeners.add(listener);
        return () => listeners.delete(listener);
    }

    return {
        initialize, onChange, isGoldSkinEnabled, setGoldSkinEnabled,
        getSkinVariant, getSkinVariants, setSkinVariant, isSkinUnlocked,
        hasAnyUnlockedSkin, getUnlockedSkinVariants, isTestUnlockEnabled
    };
})();

if (typeof window !== 'undefined') window.SkinManager = SkinManager;