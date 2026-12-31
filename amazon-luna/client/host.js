(() => {
    const wsUrl = window.CHIP_SAVAGE_CONTROLLER_WS_URL || '';
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = 'luna/host.css';
    document.head.appendChild(style);

    const button = document.createElement('button');
    button.id = 'luna-phone-controller';
    button.type = 'button';
    button.textContent = 'PHONE CONTROLLER';
    button.setAttribute('aria-haspopup', 'dialog');

    const dialog = document.createElement('section');
    dialog.id = 'luna-pair-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'luna-pair-title');
    dialog.hidden = true;
    dialog.innerHTML = `
        <div class="luna-pair-card">
            <button type="button" class="luna-pair-close" aria-label="Close">×</button>
            <p class="luna-pair-eyebrow">PLAY ON YOUR TV</p>
            <h2 id="luna-pair-title">Connect your phone</h2>
            <p class="luna-pair-copy">Open the controller page on your phone and enter this one-time code.</p>
            <div class="luna-pair-code" aria-live="polite">--------</div>
            <p id="luna-pair-status" class="luna-pair-status">Ready to connect</p>
            <a id="luna-pair-link" class="luna-pair-link" href="controller.html" target="_blank" rel="noopener">Open phone controller</a>
            <button type="button" id="luna-pair-connect" class="luna-pair-connect">Create pairing code</button>
            <button type="button" id="luna-pair-disconnect" class="luna-pair-disconnect" hidden>End phone session</button>
        </div>`;
    document.body.append(button, dialog);

    const codeDisplay = dialog.querySelector('.luna-pair-code');
    const pairStatus = dialog.querySelector('#luna-pair-status');
    const connectButton = dialog.querySelector('#luna-pair-connect');
    const disconnectButton = dialog.querySelector('#luna-pair-disconnect');
    const controllerLink = dialog.querySelector('#luna-pair-link');
    let socket = null;
    let roomCode = '';
    let controllerConnected = false;
    let statusTimer = null;
    const heldKeys = new Set();
    const allowedKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'x', 'z', 'c', 'v']);
    const allowedShots = new Set(['gold', 'fireball', 'hookshot', 'bomb']);
    const allowedControls = new Set(['pause', 'confirm', 'restart', 'menu']);

    const showDialog = (show) => {
        dialog.hidden = !show;
        if (show) dialog.querySelector('.luna-pair-close').focus();
    };

    const releaseKeys = () => {
        for (const key of heldKeys) {
            if (typeof window.triggerKeyEvent === 'function') window.triggerKeyEvent(key, 'keyup');
        }
        heldKeys.clear();
    };

    const keyInput = (key, down) => {
        if (!allowedKeys.has(key)) return;
        if (down && !heldKeys.has(key)) {
            heldKeys.add(key);
            window.triggerKeyEvent(key, 'keydown');
        } else if (!down && heldKeys.delete(key)) {
            window.triggerKeyEvent(key, 'keyup');
        }
    };

    const clickFirstVisible = (ids) => {
        for (const id of ids) {
            const candidate = document.getElementById(id);
            if (candidate && !candidate.hidden && getComputedStyle(candidate).display !== 'none') {
                candidate.click();
                return true;
            }
        }
        return false;
    };

    const tapKey = (key) => {
        if (typeof window.triggerKeyEvent !== 'function') return;
        window.triggerKeyEvent(key, 'keydown');
        window.triggerKeyEvent(key, 'keyup');
    };

    const handleControl = (control) => {
        if (!allowedControls.has(control) || !window.game) return;
        const game = window.game;
        if (control === 'pause') {
            if (game.state === 'PLAYING' || game.state === 'PAUSED') game.togglePause();
            return;
        }
        if (control === 'confirm') {
            if (game.state === 'MENU' && window._startMenuVisible) {
                clickFirstVisible(['menu-continue-btn', 'menu-play-btn']);
            } else if (game.state === 'PAUSED') {
                clickFirstVisible(['resume-btn']);
            } else if (game.state === 'GAME_OVER') {
                clickFirstVisible(['game-over-restart-btn']);
            } else {
                tapKey('Enter');
            }
            return;
        }
        if (control === 'restart') {
            if (game.state === 'GAME_OVER') clickFirstVisible(['game-over-restart-btn']);
            else if (game.state === 'PAUSED') clickFirstVisible(['pause-restart-btn']);
            return;
        }
        if (control === 'menu') {
            if (game.state === 'GAME_OVER') clickFirstVisible(['game-over-menu-btn']);
            else if (game.state === 'PAUSED') clickFirstVisible(['pause-quit-btn']);
            else if (game.state === 'PLAYING') game.togglePause();
        }
    };

    const sendStatus = () => {
        if (!socket || socket.readyState !== WebSocket.OPEN || !controllerConnected) return;
        const game = window.game;
        const player = game && game.player;
        let shot = 'gold';
        try {
            if (player && typeof player.getSelectedGolfShot === 'function') shot = player.getSelectedGolfShot();
        } catch (error) {
            console.warn('Could not read selected golf shot', error);
        }
        socket.send(JSON.stringify({
            action: 'status',
            state: game ? game.state : 'LOADING',
            shot: allowedShots.has(shot) ? shot : 'gold',
            ammo: player ? Math.max(0, Math.min(99, Number(player.golfAmmo) || 0)) : 0
        }));
    };

    const endSession = () => {
        releaseKeys();
        controllerConnected = false;
        if (statusTimer) {
            window.clearInterval(statusTimer);
            statusTimer = null;
        }
        const currentSocket = socket;
        socket = null;
        if (currentSocket) currentSocket.close();
        roomCode = '';
        codeDisplay.textContent = '--------';
        controllerLink.removeAttribute('href');
        pairStatus.textContent = 'Session ended';
        disconnectButton.hidden = true;
        connectButton.hidden = false;
    };

    const handleMessage = (message) => {
        if (message.action === 'hostCreated') {
            roomCode = String(message.code || '');
            codeDisplay.textContent = roomCode || '--------';
            const link = new URL('controller.html', window.location.href);
            if (roomCode) link.searchParams.set('code', roomCode);
            controllerLink.href = link.toString();
            pairStatus.textContent = 'Waiting for phone…';
            connectButton.hidden = true;
            disconnectButton.hidden = false;
        } else if (message.action === 'controllerConnected') {
            controllerConnected = true;
            pairStatus.textContent = 'Phone connected';
            sendStatus();
            if (!statusTimer) statusTimer = window.setInterval(sendStatus, 1000);
        } else if (message.action === 'controllerDisconnected') {
            releaseKeys();
            controllerConnected = false;
            pairStatus.textContent = 'Phone disconnected';
            if (statusTimer) {
                window.clearInterval(statusTimer);
                statusTimer = null;
            }
        } else if (message.action === 'input') {
            if (typeof message.down === 'boolean') keyInput(message.key, message.down);
        } else if (message.action === 'releaseAll') {
            releaseKeys();
        } else if (message.action === 'selectShot' && allowedShots.has(message.shot)) {
            const player = window.game && window.game.player;
            if (player && typeof player.selectGolfShot === 'function') player.selectGolfShot(message.shot);
        } else if (message.action === 'control') {
            handleControl(message.control);
        } else if (message.action === 'error') {
            pairStatus.textContent = message.message || 'Could not create session';
            connectButton.hidden = false;
            disconnectButton.hidden = true;
        } else if (message.action === 'sessionEnded') {
            endSession();
        }
    };

    connectButton.addEventListener('click', () => {
        if (!wsUrl) {
            pairStatus.textContent = 'Build with LUNA_CONTROLLER_WS_URL to enable pairing.';
            return;
        }
        if (socket) return;
        pairStatus.textContent = 'Connecting to AWS relay…';
        try {
            socket = new WebSocket(wsUrl);
        } catch (error) {
            socket = null;
            pairStatus.textContent = 'Could not open AWS relay connection.';
            return;
        }
        const currentSocket = socket;
        currentSocket.addEventListener('open', () => {
            if (socket === currentSocket) currentSocket.send(JSON.stringify({ action: 'hostCreate' }));
        });
        currentSocket.addEventListener('message', (event) => {
            if (socket !== currentSocket) return;
            try {
                handleMessage(JSON.parse(event.data));
            } catch (error) {
                console.error('Could not process phone-controller message', error);
                pairStatus.textContent = 'Could not process relay response.';
            }
        });
        currentSocket.addEventListener('close', () => {
            if (socket === currentSocket) endSession();
        });
        currentSocket.addEventListener('error', () => {
            if (socket === currentSocket) pairStatus.textContent = 'AWS relay connection failed.';
        });
    });

    disconnectButton.addEventListener('click', endSession);
    button.addEventListener('click', () => showDialog(true));
    dialog.querySelector('.luna-pair-close').addEventListener('click', () => showDialog(false));
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) showDialog(false);
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !dialog.hidden) showDialog(false);
    });
    window.addEventListener('blur', releaseKeys);
    window.addEventListener('beforeunload', endSession);
})();
