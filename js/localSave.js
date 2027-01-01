/*!
 * Chip Savage
 * Copyright (c) 2026 Mephitideus Interactive. All Rights Reserved.
 * Proprietary and confidential — unauthorized copying, distribution, or use
 * of this file, via any medium, is strictly prohibited. See LICENSE for terms.
 */
(function (window) {
    'use strict';

    const STORAGE_KEY = 'chipsavage_local_save_v1';
    const VERSION = 1;
    const SETTING_KEYS = {
        sfxVolume: 'sfxVolume',
        musicVolume: 'musicVolume',
        storyEnabled: 'chipsavage.storyEnabled',
        mobilePerfMode: 'mobilePerfMode',
        mobileParallax: 'mobileParallax',
        vrControllers: 'vrControllers'
    };
    const PERFORMANCE_MODES = new Set(['low', 'mid', 'high']);
    let writesBlocked = false;
    let writeWarningShown = false;

    function _freshSave(settings = {}) {
        return {
            version: VERSION,
            updatedAt: 0,
            campaign: {
                completedLevelIds: [],
                unlockedLevelIndex: 0,
                unlockedLevelId: null,
                complete: false
            },
            settings
        };
    }

    function _readRaw() {
        if (window.safeStorage) return window.safeStorage.getJSON(STORAGE_KEY, null);
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            console.warn('[LocalSave] Could not read local save', error);
            return null;
        }
    }

    function _writeRaw(save) {
        if (writesBlocked) {
            if (!writeWarningShown) {
                writeWarningShown = true;
                console.warn('[LocalSave] Save was created by a newer version; preserving it without overwriting.');
            }
            return false;
        }
        const payload = { ...save, updatedAt: Date.now() };
        const saved = window.safeStorage
            ? window.safeStorage.setJSON(STORAGE_KEY, payload)
            : (() => {
                try {
                    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
                    return true;
                } catch (error) {
                    console.warn('[LocalSave] Could not write local save', error);
                    return false;
                }
            })();
        if (!saved) {
            console.warn('[LocalSave] Local save was not persisted.');
            return false;
        }
        currentSave = payload;
        return true;
    }

    function _readLegacySettings() {
        const settings = {};
        const read = (key) => {
            try { return window.localStorage.getItem(key); }
            catch (error) {
                console.warn('[LocalSave] Could not read legacy setting', key, error);
                return null;
            }
        };
        for (const key of ['sfxVolume', 'musicVolume']) {
            const value = read(SETTING_KEYS[key]);
            if (value !== null && /^\d+$/.test(value) && Number(value) <= 100) {
                settings[key] = Number(value);
            }
        }
        const story = read(SETTING_KEYS.storyEnabled);
        if (story !== null) settings.storyEnabled = story !== '0';

        const performanceVersion = read('mobilePerfModeVersion');
        const performanceMode = read(SETTING_KEYS.mobilePerfMode);
        if (performanceVersion === '2' && PERFORMANCE_MODES.has(performanceMode)) {
            settings.mobilePerfMode = performanceMode;
        }

        const parallax = read(SETTING_KEYS.mobileParallax);
        if (parallax !== null && Number.isFinite(Number(parallax))) {
            settings.mobileParallax = Number(parallax);
        }
        const vrControllers = read(SETTING_KEYS.vrControllers);
        if (vrControllers !== null) settings.vrControllers = vrControllers === '1';
        return settings;
    }

    function _normalizeSettings(raw) {
        const settings = {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return settings;
        for (const key of ['sfxVolume', 'musicVolume']) {
            if (Number.isInteger(raw[key]) && raw[key] >= 0 && raw[key] <= 100) {
                settings[key] = raw[key];
            }
        }
        for (const key of ['storyEnabled', 'vrControllers']) {
            if (typeof raw[key] === 'boolean') settings[key] = raw[key];
        }
        if (raw.mobilePerfMode === null || PERFORMANCE_MODES.has(raw.mobilePerfMode)) {
            if (Object.prototype.hasOwnProperty.call(raw, 'mobilePerfMode')) {
                settings.mobilePerfMode = raw.mobilePerfMode;
            }
        }
        if (typeof raw.mobileParallax === 'number' && Number.isFinite(raw.mobileParallax)) {
            settings.mobileParallax = raw.mobileParallax;
        }
        return settings;
    }

    function _normalizeSave(raw) {
        if (!raw || typeof raw !== 'object' || raw.version !== VERSION) return null;
        const campaign = raw.campaign && typeof raw.campaign === 'object' ? raw.campaign : {};
        const completedLevelIds = Array.isArray(campaign.completedLevelIds)
            ? Array.from(new Set(campaign.completedLevelIds.filter(
                (id) => typeof id === 'string' && id.length > 0 && id.length <= 100
            )))
            : [];
        const unlockedLevelIndex = Number.isInteger(campaign.unlockedLevelIndex)
            ? Math.max(0, campaign.unlockedLevelIndex)
            : 0;
        const unlockedLevelId = typeof campaign.unlockedLevelId === 'string'
            ? campaign.unlockedLevelId
            : null;
        return {
            version: VERSION,
            updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0,
            campaign: {
                completedLevelIds,
                unlockedLevelIndex,
                unlockedLevelId,
                complete: campaign.complete === true
            },
            settings: _normalizeSettings(raw.settings)
        };
    }

    const rawSave = _readRaw();
    if (rawSave && Number.isInteger(rawSave.version) && rawSave.version > VERSION) {
        writesBlocked = true;
        console.warn('[LocalSave] A newer save version was found; it will not be overwritten.');
    }
    let currentSave = _normalizeSave(rawSave) || _freshSave(_readLegacySettings());

    function _applySettings(settings) {
        const set = (key, value) => {
            if (!window.safeStorage) return;
            if (value === null) window.safeStorage.remove(key);
            else window.safeStorage.set(key, value);
        };
        for (const key of ['sfxVolume', 'musicVolume']) {
            if (Object.prototype.hasOwnProperty.call(settings, key)) {
                set(SETTING_KEYS[key], settings[key]);
            }
        }
        if (Object.prototype.hasOwnProperty.call(settings, 'storyEnabled')) {
            set(SETTING_KEYS.storyEnabled, settings.storyEnabled ? '1' : '0');
        }
        if (Object.prototype.hasOwnProperty.call(settings, 'mobilePerfMode') &&
            window.safeStorage && window.safeStorage.get('mobilePerfModeVersion') === '2') {
            set(SETTING_KEYS.mobilePerfMode, settings.mobilePerfMode);
        }
        if (Object.prototype.hasOwnProperty.call(settings, 'mobileParallax')) {
            set(SETTING_KEYS.mobileParallax, settings.mobileParallax);
        }
        if (Object.prototype.hasOwnProperty.call(settings, 'vrControllers')) {
            set(SETTING_KEYS.vrControllers, settings.vrControllers ? '1' : '0');
        }
    }

    _applySettings(currentSave.settings);

    function load() {
        return JSON.parse(JSON.stringify(currentSave));
    }

    function resetCampaign() {
        return _writeRaw(_freshSave(currentSave.settings));
    }

    function updateSettings(patch) {
        if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
            console.warn('[LocalSave] Settings update must be an object.');
            return false;
        }
        const settings = { ...currentSave.settings };
        for (const [key, value] of Object.entries(patch)) {
            if (key === 'sfxVolume' || key === 'musicVolume') {
                if (!Number.isInteger(value) || value < 0 || value > 100) {
                    console.warn('[LocalSave] Invalid volume setting', key, value);
                    return false;
                }
            } else if (key === 'storyEnabled' || key === 'vrControllers') {
                if (typeof value !== 'boolean') {
                    console.warn('[LocalSave] Invalid boolean setting', key, value);
                    return false;
                }
            } else if (key === 'mobilePerfMode') {
                if (value !== null && !PERFORMANCE_MODES.has(value)) {
                    console.warn('[LocalSave] Invalid performance mode', value);
                    return false;
                }
            } else if (key === 'mobileParallax') {
                if (typeof value !== 'number' || !Number.isFinite(value)) {
                    console.warn('[LocalSave] Invalid parallax setting', value);
                    return false;
                }
            } else {
                console.warn('[LocalSave] Unknown setting', key);
                return false;
            }
            settings[key] = value;
        }
        const nextSave = { ...currentSave, settings };
        if (!_writeRaw(nextSave)) return false;
        _applySettings(currentSave.settings);
        return true;
    }

    function _resolveUnlockedLevelIndex(campaign, levels) {
        const idIndex = campaign.unlockedLevelId
            ? levels.findIndex((level) => level && level.id === campaign.unlockedLevelId)
            : -1;
        return idIndex >= 0 ? idIndex : campaign.unlockedLevelIndex;
    }

    function recordLevelCompletion(levelId, levelIndex, levels) {
        if (typeof levelId !== 'string' || !levelId ||
            !Number.isInteger(levelIndex) || levelIndex < 0 ||
            !Array.isArray(levels) || levelIndex >= levels.length) {
            console.warn('[LocalSave] Invalid completed-level data.');
            return false;
        }
        const campaign = currentSave.campaign;
        const replay = campaign.completedLevelIds.includes(levelId);
        const completedLevelIds = Array.from(new Set([...campaign.completedLevelIds, levelId]));
        const previousIndex = _resolveUnlockedLevelIndex(campaign, levels);
        let unlockedLevelIndex = Math.min(levels.length, replay
            ? previousIndex
            : Math.max(previousIndex, levelIndex + 1));
        if (!replay) {
            while (unlockedLevelIndex < levels.length) {
                const level = levels[unlockedLevelIndex];
                const id = level && level.id ? level.id : `level_${unlockedLevelIndex + 1}`;
                if (!completedLevelIds.includes(id)) break;
                unlockedLevelIndex++;
            }
        }
        const nextSave = {
            ...currentSave,
            campaign: {
                completedLevelIds,
                unlockedLevelIndex,
                unlockedLevelId: levels[unlockedLevelIndex] && levels[unlockedLevelIndex].id
                    ? levels[unlockedLevelIndex].id
                    : null,
                complete: unlockedLevelIndex >= levels.length
            }
        };
        return _writeRaw(nextSave);
    }

    function getContinueLevelIndex(levels) {
        if (!Array.isArray(levels) || !levels.length ||
            !currentSave.campaign.completedLevelIds.length) return null;
        const index = _resolveUnlockedLevelIndex(currentSave.campaign, levels);
        return Number.isInteger(index) && index >= 0 && index < levels.length ? index : null;
    }

    function getUnlockedLevelIndex(levels) {
        if (!Array.isArray(levels) || !levels.length) return -1;
        if (!currentSave.campaign.completedLevelIds.length) return 0;
        return Math.min(_resolveUnlockedLevelIndex(currentSave.campaign, levels), levels.length - 1);
    }

    window.LocalSave = {
        load,
        resetCampaign,
        updateSettings,
        recordLevelCompletion,
        getContinueLevelIndex,
        getUnlockedLevelIndex
    };
})(window);
