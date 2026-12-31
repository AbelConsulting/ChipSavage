const crypto = require('node:crypto');

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INPUT_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'x', 'z', 'c', 'v']);
const SHOTS = new Set(['gold', 'fireball', 'hookshot', 'bomb']);
const CONTROLS = new Set(['pause', 'confirm', 'restart', 'menu']);
const GAME_STATES = new Set(['LOADING', 'MENU', 'PLAYING', 'PAUSED', 'GAME_OVER', 'COURSE_MAP', 'VICTORY']);

class RelayError extends Error {}

function generateRoomCode() {
    return Array.from(crypto.randomBytes(8), (byte) => ROOM_CODE_ALPHABET[byte % ROOM_CODE_ALPHABET.length]).join('');
}

function readMessage(event) {
    try {
        const message = JSON.parse(event.body || '{}');
        if (!message || typeof message !== 'object' || Array.isArray(message)) throw new Error('Invalid message.');
        return message;
    } catch (error) {
        throw new RelayError('Invalid controller message.');
    }
}

function isGone(error) {
    return error && (error.name === 'GoneException' || error.$metadata?.httpStatusCode === 410);
}

function createRelayHandler(dependencies) {
    const { db, sendToConnection } = dependencies;
    const getNow = dependencies.now || Date.now;
    const newRoomCode = dependencies.generateCode || generateRoomCode;
    const roomTtlSeconds = dependencies.roomTtlSeconds || 4 * 60 * 60;

    const sendError = async (connectionId, message, requestContext) => {
        await sendToConnection(connectionId, { action: 'error', message }, requestContext);
    };

    const requireConnection = (connectionId, role) => async () => {
        const connection = await db.getConnection(connectionId);
        if (!connection || connection.Role !== role) {
            throw new RelayError(role === 'controller' ? 'Pair with a TV before using controls.' : 'Create a TV session first.');
        }
        return connection;
    };

    const requireActiveRoom = async (code, role, connectionId) => {
        const room = await db.getRoom(code);
        const nowSeconds = Math.floor(getNow() / 1000);
        if (!room || room.ExpiresAt <= nowSeconds) throw new RelayError('This TV session has expired.');
        const expectedId = role === 'host' ? room.HostConnectionId : room.ControllerConnectionId;
        if (expectedId !== connectionId) throw new RelayError('This connection is no longer paired.');
        return room;
    };

    const createHostSession = async (connectionId, requestContext) => {
        const existing = await db.getConnection(connectionId);
        if (existing) throw new RelayError('This connection already has a session.');

        const expiresAt = Math.floor(getNow() / 1000) + roomTtlSeconds;
        let code = '';
        let created = false;
        for (let attempt = 0; attempt < 8 && !created; attempt++) {
            code = newRoomCode();
            if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) throw new Error('Room-code generator returned an invalid code.');
            created = await db.createRoom({
                Code: code,
                HostConnectionId: connectionId,
                ExpiresAt: expiresAt
            });
        }
        if (!created) throw new RelayError('Could not create a pairing code. Please try again.');

        try {
            await db.setConnection(connectionId, { Role: 'host', RoomCode: code, ExpiresAt: expiresAt });
            await sendToConnection(connectionId, { action: 'hostCreated', code }, requestContext);
        } catch (error) {
            await db.deleteRoom(code);
            await db.deleteConnection(connectionId);
            throw error;
        }
    };

    const joinSession = async (connectionId, message, requestContext) => {
        const code = typeof message.code === 'string' ? message.code.trim().toUpperCase() : '';
        if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) throw new RelayError('Enter the 8-character code shown on the TV.');
        if (await db.getConnection(connectionId)) throw new RelayError('This phone is already connected.');

        const nowSeconds = Math.floor(getNow() / 1000);
        const room = await db.getRoom(code);
        if (!room || room.ExpiresAt <= nowSeconds) throw new RelayError('That TV code is invalid or expired.');
        const claimed = await db.claimController(code, connectionId, nowSeconds);
        if (!claimed) throw new RelayError('That TV already has a phone connected, or the code expired.');

        try {
            await db.setConnection(connectionId, { Role: 'controller', RoomCode: code, ExpiresAt: room.ExpiresAt });
            await sendToConnection(room.HostConnectionId, { action: 'controllerConnected' }, requestContext);
            await sendToConnection(connectionId, { action: 'joined' }, requestContext);
        } catch (error) {
            await db.releaseController(code, connectionId);
            await db.deleteConnection(connectionId);
            try {
                await sendToConnection(room.HostConnectionId, { action: 'controllerDisconnected' }, requestContext);
            } catch (notifyError) {
                if (!isGone(notifyError)) throw notifyError;
            }
            if (isGone(error)) throw new RelayError('The TV is no longer connected.');
            throw error;
        }
    };

    const forwardControllerMessage = async (connectionId, message, action, requestContext) => {
        const connection = await requireConnection(connectionId, 'controller')();
        const room = await requireActiveRoom(connection.RoomCode, 'controller', connectionId);
        await sendToConnection(room.HostConnectionId, { ...message, action }, requestContext);
    };

    const disconnect = async (connectionId, requestContext) => {
        const connection = await db.getConnection(connectionId);
        if (!connection) return;
        if (connection.Role === 'host') {
            const room = await db.getRoom(connection.RoomCode);
            if (room && room.HostConnectionId === connectionId) {
                if (room.ControllerConnectionId) {
                    await db.deleteConnection(room.ControllerConnectionId);
                    try {
                        await sendToConnection(room.ControllerConnectionId, { action: 'sessionEnded' }, requestContext);
                    } catch (error) {
                        if (!isGone(error)) throw error;
                    }
                }
                await db.deleteRoom(connection.RoomCode);
            }
        } else if (connection.Role === 'controller') {
            const room = await db.getRoom(connection.RoomCode);
            if (room && room.ControllerConnectionId === connectionId) {
                await db.releaseController(connection.RoomCode, connectionId);
                try {
                    await sendToConnection(room.HostConnectionId, { action: 'controllerDisconnected' }, requestContext);
                } catch (error) {
                    if (!isGone(error)) throw error;
                }
            }
        }
        await db.deleteConnection(connectionId);
    };

    return async (event) => {
        const connectionId = event.requestContext && event.requestContext.connectionId;
        const route = event.requestContext && event.requestContext.routeKey;
        if (route === '$connect') return { statusCode: 200, body: 'Connected.' };
        if (route === '$disconnect') {
            await disconnect(connectionId, event.requestContext);
            return { statusCode: 200, body: 'Disconnected.' };
        }
        if (!connectionId) throw new Error('WebSocket request did not include a connection ID.');

        try {
            const message = readMessage(event);
            switch (route) {
                case 'hostCreate':
                    await createHostSession(connectionId, event.requestContext);
                    break;
                case 'join':
                    await joinSession(connectionId, message, event.requestContext);
                    break;
                case 'input':
                    if (!INPUT_KEYS.has(message.key) || typeof message.down !== 'boolean') {
                        throw new RelayError('Unsupported controller input.');
                    }
                    await forwardControllerMessage(connectionId, { key: message.key, down: message.down }, 'input', event.requestContext);
                    break;
                case 'releaseAll':
                    await forwardControllerMessage(connectionId, {}, 'releaseAll', event.requestContext);
                    break;
                case 'selectShot':
                    if (!SHOTS.has(message.shot)) throw new RelayError('Unsupported golf shot.');
                    await forwardControllerMessage(connectionId, { shot: message.shot }, 'selectShot', event.requestContext);
                    break;
                case 'control':
                    if (!CONTROLS.has(message.control)) throw new RelayError('Unsupported game control.');
                    await forwardControllerMessage(connectionId, { control: message.control }, 'control', event.requestContext);
                    break;
                case 'status': {
                    const hostConnection = await requireConnection(connectionId, 'host')();
                    const room = await requireActiveRoom(hostConnection.RoomCode, 'host', connectionId);
                    if (!room.ControllerConnectionId) break;
                    const status = {
                        action: 'controllerStatus',
                        state: GAME_STATES.has(message.state) ? message.state : 'LOADING',
                        shot: SHOTS.has(message.shot) ? message.shot : 'gold',
                        ammo: Number.isInteger(message.ammo) ? Math.max(0, Math.min(99, message.ammo)) : 0
                    };
                    await sendToConnection(room.ControllerConnectionId, status, event.requestContext);
                    break;
                }
                default:
                    throw new RelayError('Unsupported controller request.');
            }
            return { statusCode: 200, body: 'OK' };
        } catch (error) {
            if (!(error instanceof RelayError)) throw error;
            await sendError(connectionId, error.message, event.requestContext);
            return { statusCode: 200, body: 'Rejected.' };
        }
    };
}

module.exports = { createRelayHandler, generateRoomCode };
