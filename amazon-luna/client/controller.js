(() => {
    const configUrl = window.CHIP_SAVAGE_CONTROLLER_WS_URL || '';
    const form = document.getElementById('pairing-form');
    const codeInput = document.getElementById('pairing-code');
    const panel = document.getElementById('controller-panel');
    const status = document.getElementById('connection-status');
    const statusLabel = document.getElementById('connection-label');
    const disconnectButton = document.getElementById('disconnect-button');
    const socketState = document.getElementById('game-state');
    const shotStatus = document.getElementById('shot-status');
    const moveStick = document.getElementById('move-stick');
    const heldKeys = new Set();
    let socket = null;
    let activePointer = null;

    const setStatus = (text, state = '') => {
        statusLabel.textContent = text;
        status.classList.toggle('is-connected', state === 'connected');
        status.classList.toggle('has-error', state === 'error');
    };

    const send = (message) => {
        if (!socket || socket.readyState !== WebSocket.OPEN) return false;
        socket.send(JSON.stringify(message));
        return true;
    };

    const setKey = (key, down) => {
        if (down && !heldKeys.has(key)) {
            heldKeys.add(key);
            send({ action: 'input', key, down: true });
        } else if (!down && heldKeys.delete(key)) {
            send({ action: 'input', key, down: false });
        }
    };

    const releaseAll = () => {
        if (heldKeys.size === 0) return;
        heldKeys.clear();
        send({ action: 'releaseAll' });
        if (moveStick) {
            moveStick.classList.remove('is-pressed');
            moveStick.style.removeProperty('--stick-x');
            moveStick.style.removeProperty('--stick-y');
        }
    };

    const setConnected = (connected) => {
        panel.hidden = !connected;
        form.hidden = connected;
        panel.querySelectorAll('button').forEach((button) => {
            button.disabled = !connected;
        });
    };

    const finishConnection = (text, state = '') => {
        releaseAll();
        setConnected(false);
        socket = null;
        setStatus(text, state);
    };

    const connect = (code) => {
        if (!configUrl) {
            setStatus('Controller relay is not configured', 'error');
            return;
        }
        if (!/^[A-HJ-NP-Z2-9]{8}$/i.test(code)) {
            setStatus('Enter the 8-character TV code', 'error');
            return;
        }

        setStatus('Connecting to TV…');
        try {
            socket = new WebSocket(configUrl);
        } catch (error) {
            setStatus('Could not open controller connection', 'error');
            return;
        }

        const thisSocket = socket;
        thisSocket.addEventListener('open', () => {
            if (socket !== thisSocket) return;
            thisSocket.send(JSON.stringify({ action: 'join', code: code.toUpperCase() }));
        });
        thisSocket.addEventListener('message', (event) => {
            if (socket !== thisSocket) return;
            let message;
            try {
                message = JSON.parse(event.data);
            } catch (error) {
                setStatus('Received an unreadable TV response', 'error');
                return;
            }
            if (message.action === 'joined') {
                setConnected(true);
                setStatus('Connected to TV', 'connected');
                socketState.textContent = 'Connected';
            } else if (message.action === 'controllerStatus') {
                socketState.textContent = String(message.state || 'Connected').replaceAll('_', ' ');
                const shotNames = { gold: 'Stun', fireball: 'Fireball', hookshot: 'Hookshot', bomb: 'Bomb' };
                const shot = shotNames[message.shot] || 'Stun';
                shotStatus.textContent = `Shot: ${shot} · Ammo: ${Number.isFinite(message.ammo) ? message.ammo : '—'}`;
                panel.querySelectorAll('[data-shot]').forEach((button) => {
                    button.classList.toggle('is-selected', button.dataset.shot === message.shot);
                });
            } else if (message.action === 'controllerDisconnected' || message.action === 'sessionEnded') {
                finishConnection(message.action === 'sessionEnded' ? 'TV session ended' : 'Phone disconnected', 'error');
                thisSocket.close();
            } else if (message.action === 'error') {
                finishConnection(message.message || 'Could not pair with TV', 'error');
                thisSocket.close();
            }
        });
        thisSocket.addEventListener('close', () => {
            if (socket === thisSocket) finishConnection('Disconnected from TV');
        });
        thisSocket.addEventListener('error', () => {
            if (socket === thisSocket) finishConnection('Connection failed', 'error');
        });
    };

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        connect(codeInput.value.trim());
    });

    disconnectButton.addEventListener('click', () => {
        if (!socket) return;
        releaseAll();
        const currentSocket = socket;
        socket = null;
        currentSocket.close();
        setConnected(false);
        setStatus('Disconnected');
    });

    const updateStick = (event) => {
        const bounds = moveStick.getBoundingClientRect();
        const radius = bounds.width / 2;
        const dx = event.clientX - bounds.left - radius;
        const dy = event.clientY - bounds.top - radius;
        const distance = Math.hypot(dx, dy);
        const thumbRadius = moveStick.querySelector('.stick-thumb').offsetWidth / 2;
        const travel = Math.min(1, (radius - thumbRadius) / (distance || 1));
        moveStick.style.setProperty('--stick-x', `${dx * travel}px`);
        moveStick.style.setProperty('--stick-y', `${dy * travel}px`);

        const nextKeys = new Set();
        if (distance > radius * 0.25) {
            const absX = Math.abs(dx);
            const absY = Math.abs(dy);
            if (absX >= absY * 0.58) nextKeys.add(dx < 0 ? 'ArrowLeft' : 'ArrowRight');
            if (absY >= absX) nextKeys.add(dy < 0 ? 'ArrowUp' : 'ArrowDown');
        }
        for (const key of heldKeys) {
            if (key.startsWith('Arrow') && !nextKeys.has(key)) setKey(key, false);
        }
        for (const key of nextKeys) setKey(key, true);
    };

    const releaseStick = (event) => {
        if (event && activePointer !== event.pointerId) return;
        const pointer = activePointer;
        activePointer = null;
        for (const key of Array.from(heldKeys)) {
            if (key.startsWith('Arrow')) setKey(key, false);
        }
        moveStick.classList.remove('is-pressed');
        moveStick.style.removeProperty('--stick-x');
        moveStick.style.removeProperty('--stick-y');
        try {
            if (pointer !== null && moveStick.hasPointerCapture(pointer)) moveStick.releasePointerCapture(pointer);
        } catch (error) {
            console.warn('Could not release movement control pointer', error);
        }
    };

    moveStick.addEventListener('pointerdown', (event) => {
        if (!socket || socket.readyState !== WebSocket.OPEN || activePointer !== null) return;
        event.preventDefault();
        activePointer = event.pointerId;
        moveStick.setPointerCapture(activePointer);
        moveStick.classList.add('is-pressed');
        updateStick(event);
    });
    moveStick.addEventListener('pointermove', (event) => {
        if (event.pointerId === activePointer) updateStick(event);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        moveStick.addEventListener(type, releaseStick);
    }

    panel.querySelectorAll('[data-key]').forEach((button) => {
        let pointer = null;
        const key = button.dataset.key;
        button.addEventListener('pointerdown', (event) => {
            if (!socket || socket.readyState !== WebSocket.OPEN || pointer !== null) return;
            event.preventDefault();
            pointer = event.pointerId;
            button.setPointerCapture(pointer);
            button.classList.add('is-pressed');
            setKey(key, true);
        });
        const release = (event) => {
            if (event && pointer !== event.pointerId) return;
            const active = pointer;
            pointer = null;
            button.classList.remove('is-pressed');
            setKey(key, false);
            try {
                if (active !== null && button.hasPointerCapture(active)) button.releasePointerCapture(active);
            } catch (error) {
                console.warn('Could not release action control pointer', error);
            }
        };
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, release);
        button.addEventListener('click', (event) => {
            if (event.detail !== 0 || !socket || socket.readyState !== WebSocket.OPEN) return;
            setKey(key, true);
            setKey(key, false);
        });
    });

    panel.querySelectorAll('[data-control]').forEach((button) => {
        button.addEventListener('click', () => {
            if (socket && socket.readyState === WebSocket.OPEN) {
                send({ action: 'control', control: button.dataset.control });
            }
        });
    });

    panel.querySelectorAll('[data-shot]').forEach((button) => {
        button.addEventListener('click', () => {
            if (socket && socket.readyState === WebSocket.OPEN) {
                send({ action: 'selectShot', shot: button.dataset.shot });
            }
        });
    });

    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) releaseAll();
    });
    window.addEventListener('beforeunload', releaseAll);

    const initialCode = new URLSearchParams(window.location.search).get('code');
    if (initialCode) codeInput.value = initialCode.toUpperCase();
    if (!configUrl) setStatus('Build with AWS relay URL', 'error');
    setConnected(false);
})();
