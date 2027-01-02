const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

class Control extends EventTarget {
    constructor() {
        super();
        this.classes = new Set();
        this.captures = new Set();
        this.classList = {
            add: value => this.classes.add(value),
            remove: value => this.classes.delete(value),
            contains: value => this.classes.has(value)
        };
        this.style = { setProperty() {}, removeProperty() {} };
    }
    getBoundingClientRect() { return { left: 0, top: 0, width: 112, height: 112 }; }
    setPointerCapture(pointer) { this.captures.add(pointer); }
    hasPointerCapture(pointer) { return this.captures.has(pointer); }
    releasePointerCapture(pointer) { this.captures.delete(pointer); }
}

function setup({ withZone = false, mobile = true } = {}) {
    const ids = ['move-stick', 'btn-jump', 'btn-attack', 'btn-special', 'btn-skunk'];
    if (withZone) ids.push('d-pad');
    const controls = Object.fromEntries(ids.map(id => [id, new Control()]));
    const window = new EventTarget();
    const document = new EventTarget();
    document.body = new Control();
    document.getElementById = id => controls[id];
    const keys = new Set();
    const game = { state: 'PLAYING', _clearAllInput: () => keys.clear() };
    window.game = game;
    const context = vm.createContext({
        window, document, game, navigator: {}, isMobile: () => mobile,
        triggerKeyEvent: (key, type) => type === 'keydown' ? keys.add(key) : keys.delete(key)
    });
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    const start = html.indexOf('    function initTouchControls()');
    const end = html.indexOf('    function initShotAbilityTray()', start);
    assert.ok(start >= 0 && end > start);
    vm.runInContext(html.slice(start, end) + '\ninitTouchControls();', context);
    const send = (id, type, values = {}) => {
        const event = new Event(type, { cancelable: true });
        Object.assign(event, { pointerId: 1, clientX: 56, clientY: 56, ...values });
        controls[id].dispatchEvent(event);
    };
    return { controls, window, document, keys, game, send };
}

test('touch selector layout is enabled only on mobile devices', () => {
    assert.equal(setup().document.body.classList.contains('touch-shot-layout'), true);
    assert.equal(setup({ mobile: false }).document.body.classList.contains('touch-shot-layout'), false);
});

test('replay from pause preserves the current game mode and hole', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    const start = html.indexOf('    // ── PAUSE SECONDARY ACTIONS');
    const end = html.indexOf('    // ── VOLUME SLIDERS', start);
    assert.ok(start >= 0 && end > start);
    for (const [mode, index, expected] of [['arcade', 5, 5], ['survival', -1, 0]]) {
        const restart = new Control();
        const calls = [];
        const game = {
            state: 'PAUSED', gameMode: mode, currentLevelIndex: index,
            togglePause() { this.state = 'PLAYING'; },
            startGame(...args) { calls.push(args); }
        };
        const context = vm.createContext({
            window: { game },
            document: { getElementById: id => id === 'pause-restart-btn' ? restart : null }
        });
        vm.runInContext(html.slice(start, end), context);
        restart.dispatchEvent(new Event('click'));
        assert.deepEqual(calls, [[expected, mode]]);
        assert.equal(game.state, 'PLAYING');
    }
});

test('angle sectors keep a slightly tilted thumb on the horizontal axis', () => {
    const { send, keys } = setup();
    // ~30° above horizontal while running: no accidental ladder grab.
    send('move-stick', 'pointerdown', { clientX: 100, clientY: 31 });
    assert.deepEqual([...keys], ['ArrowRight']);
    // ~75° from horizontal: pure climb, so the player can leave a ladder cleanly.
    send('move-stick', 'pointermove', { clientX: 66, clientY: 16 });
    assert.deepEqual([...keys], ['ArrowUp']);
    // Inside the dead zone: neutral.
    send('move-stick', 'pointermove', { clientX: 66, clientY: 56 });
    assert.equal(keys.size, 0);
});

test('padded d-pad zone accepts touches that land just outside the ring', () => {
    const { send, keys, controls } = setup({ withZone: true });
    send('d-pad', 'pointerdown', { clientX: 130, clientY: 56 });
    assert.deepEqual([...keys], ['ArrowRight']);
    assert.ok(controls['move-stick'].classes.has('is-pressed'));
    send('d-pad', 'pointerup');
    assert.equal(keys.size, 0);
    assert.equal(controls['d-pad'].captures.size, 0);
});

test('thumb pad changes direction, supports diagonals, and has a neutral center', () => {
    const { send, keys } = setup();
    send('move-stick', 'pointerdown', { clientX: 100 });
    assert.deepEqual([...keys], ['ArrowRight']);
    send('move-stick', 'pointermove', { clientX: 10, clientY: 10 });
    assert.deepEqual([...keys].sort(), ['ArrowLeft', 'ArrowUp']);
    send('move-stick', 'pointermove', { clientY: 100 });
    assert.deepEqual([...keys], ['ArrowDown']);
    send('move-stick', 'pointermove');
    assert.equal(keys.size, 0);
});

test('another finger can attack without stealing the movement pointer', () => {
    const { send, keys } = setup();
    send('move-stick', 'pointerdown', { clientX: 100 });
    send('move-stick', 'pointerdown', { pointerId: 2, clientX: 10 });
    send('btn-attack', 'pointerdown', { pointerId: 2 });
    assert.deepEqual([...keys].sort(), ['ArrowRight', 'x']);
    send('btn-attack', 'pointerup', { pointerId: 3 });
    assert.ok(keys.has('x'));
    send('btn-attack', 'pointerup', { pointerId: 2 });
    assert.deepEqual([...keys], ['ArrowRight']);
    send('move-stick', 'pointerup');
    assert.equal(keys.size, 0);
});

test('cancellation and lost pointer capture release controls', () => {
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        const { send, keys, controls } = setup();
        send('move-stick', 'pointerdown', { clientX: 100 });
        send('btn-jump', 'pointerdown', { pointerId: 2 });
        send('move-stick', type);
        send('btn-jump', type, { pointerId: 2 });
        assert.equal(keys.size, 0);
        assert.equal(controls['move-stick'].classes.size, 0);
        assert.equal(controls['btn-jump'].classes.size, 0);
    }
});

test('pause, blur, and backgrounding clear input and reset the pad', () => {
    for (const reason of ['pause', 'blur', 'hidden']) {
        const { send, keys, controls, game, window, document } = setup();
        send('move-stick', 'pointerdown', { clientX: 100 });
        send('btn-skunk', 'pointerdown', { pointerId: 2 });
        if (reason === 'pause') {
            game.state = 'PAUSED';
            const event = new Event('gameStateChange');
            event.detail = { state: 'PAUSED' };
            window.dispatchEvent(event);
        } else if (reason === 'blur') {
            window.dispatchEvent(new Event('blur'));
        } else {
            document.hidden = true;
            document.dispatchEvent(new Event('visibilitychange'));
        }
        assert.equal(keys.size, 0);
        assert.equal(controls['move-stick'].captures.size, 0);
        assert.equal(controls['btn-skunk'].captures.size, 0);
    }
});

test('controls ignore presses outside gameplay and disabled fire presses', () => {
    const { send, keys, controls, game } = setup();
    game.state = 'PAUSED';
    send('move-stick', 'pointerdown', { clientX: 100 });
    send('btn-attack', 'pointerdown', { pointerId: 2 });
    assert.equal(keys.size, 0);
    game.state = 'PLAYING';
    controls['btn-skunk'].classes.add('disabled');
    send('btn-skunk', 'pointerdown');
    assert.equal(keys.size, 0);
});

test('shot artwork follows the selected shot without losing ammo or accessibility state', () => {
    const root = path.join(__dirname, '..');
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const sprite = fs.readFileSync(path.join(root, 'assets', 'sprites', 'ui', 'touch-controls.svg'), 'utf8');
    const ids = ['gold', 'fireball', 'hookshot', 'bomb'];
    for (const id of ['punch', 'jump', 'kick', ...ids]) {
        assert.match(sprite, new RegExp(`<symbol id="${id}"`));
        assert.ok(html.includes(`touch-controls.svg#${id}`));
    }

    function element() {
        const attrs = {};
        return {
            attrs, dataset: {}, classList: { toggle() {} },
            setAttribute: (key, value) => { attrs[key] = value; },
            getAttribute: key => attrs[key] || null
        };
    }
    const fire = element();
    const cycle = element();
    const icon = element();
    const abilities = ids.map(id => {
        const button = element();
        button.dataset.shot = id;
        return button;
    });
    const name = element();
    const elements = { 'btn-skunk': fire, 'btn-shot-cycle': cycle, 'touch-shot-icon': icon, 'shot-ability-name': name };
    const player = {
        golfAmmo: 3,
        shot: 'gold',
        getSelectedGolfShot() { return this.shot; },
        isGolfShotAvailable(id) { return id !== 'bomb'; }
    };
    let update;
    const context = vm.createContext({
        window: { game: { player } },
        document: {
            getElementById: id => elements[id] || null,
            querySelectorAll: () => abilities
        },
        setInterval: callback => { update = callback; }
    });
    const start = html.indexOf('    // ── GOLF SHOT BUTTON AVAILABILITY');
    const end = html.indexOf('    // ── PAUSE BUTTON', start);
    assert.ok(start >= 0 && end > start);
    vm.runInContext(html.slice(start, end), context);
    for (const id of ids) {
        player.shot = id;
        update();
        assert.equal(icon.getAttribute('href'), `assets/sprites/ui/touch-controls.svg#${id}`);
        assert.equal(fire.dataset.ammo, '3');
        assert.match(fire.attrs['aria-label'], /3 remaining/);
        assert.equal(abilities.find(button => button.dataset.shot === id).attrs['aria-pressed'], 'true');
    }
    assert.equal(abilities[3].disabled, true);
    assert.equal(name.textContent, 'Bomb');
});