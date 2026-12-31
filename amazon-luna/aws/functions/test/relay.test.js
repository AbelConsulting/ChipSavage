const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createRelayHandler, generateRoomCode } = require('../relay');

function createHarness(options = {}) {
    const rooms = new Map();
    const connections = new Map();
    const sent = [];
    const db = {
        async createRoom(room) {
            if (rooms.has(room.Code)) return false;
            rooms.set(room.Code, { ...room });
            return true;
        },
        async getRoom(code) {
            return rooms.get(code) || null;
        },
        async claimController(code, connectionId, nowSeconds) {
            const room = rooms.get(code);
            if (!room || room.ExpiresAt <= nowSeconds || room.ControllerConnectionId) return false;
            room.ControllerConnectionId = connectionId;
            return true;
        },
        async releaseController(code, connectionId) {
            const room = rooms.get(code);
            if (!room || room.ControllerConnectionId !== connectionId) return false;
            delete room.ControllerConnectionId;
            return true;
        },
        async deleteRoom(code) {
            rooms.delete(code);
        },
        async setConnection(connectionId, value) {
            connections.set(connectionId, { ...value });
        },
        async getConnection(connectionId) {
            return connections.get(connectionId) || null;
        },
        async deleteConnection(connectionId) {
            connections.delete(connectionId);
        }
    };
    const sendToConnection = async (connectionId, message) => {
        sent.push({ connectionId, message });
        if (options.goneConnections && options.goneConnections.has(connectionId)) {
            const error = new Error('Gone');
            error.name = 'GoneException';
            throw error;
        }
    };
    const handler = createRelayHandler({
        db,
        sendToConnection,
        now: () => 1_800_000_000_000,
        generateCode: options.generateCode || (() => 'ABCD2345')
    });
    const invoke = (connectionId, routeKey, message = {}) => handler({
        requestContext: { connectionId, routeKey },
        body: JSON.stringify(message)
    });
    return { invoke, rooms, connections, sent };
}

test('creates a pairing session, pairs one phone, and forwards all control categories', async () => {
    const { invoke, sent } = createHarness();

    await invoke('tv-1', 'hostCreate');
    assert.deepEqual(sent[0], {
        connectionId: 'tv-1',
        message: { action: 'hostCreated', code: 'ABCD2345' }
    });

    await invoke('phone-1', 'join', { code: 'abcd2345' });
    assert.deepEqual(sent.slice(1), [
        { connectionId: 'tv-1', message: { action: 'controllerConnected' } },
        { connectionId: 'phone-1', message: { action: 'joined' } }
    ]);

    await invoke('phone-1', 'input', { key: 'ArrowLeft', down: true });
    await invoke('phone-1', 'selectShot', { shot: 'hookshot' });
    await invoke('phone-1', 'control', { control: 'pause' });
    await invoke('phone-1', 'releaseAll');
    await invoke('tv-1', 'status', { state: 'PLAYING', shot: 'bomb', ammo: 3 });
    assert.deepEqual(sent.slice(3).map((entry) => entry.message), [
        { action: 'input', key: 'ArrowLeft', down: true },
        { action: 'selectShot', shot: 'hookshot' },
        { action: 'control', control: 'pause' },
        { action: 'releaseAll' },
        { action: 'controllerStatus', state: 'PLAYING', shot: 'bomb', ammo: 3 }
    ]);
    assert.equal(sent.at(-1).connectionId, 'phone-1');
});

test('rejects a second phone and blocks unpaired or unsupported input', async () => {
    const { invoke, sent } = createHarness();

    await invoke('tv-1', 'hostCreate');
    await invoke('phone-1', 'join', { code: 'ABCD2345' });
    await invoke('phone-2', 'join', { code: 'ABCD2345' });
    await invoke('phone-2', 'input', { key: 'ArrowLeft', down: true });
    await invoke('phone-1', 'input', { key: 'not-a-game-key', down: true });

    assert.equal(sent.filter((entry) => entry.message.action === 'input').length, 0);
    assert.deepEqual(
        sent.filter((entry) => entry.message.action === 'error').map((entry) => entry.message.message),
        [
            'That TV already has a phone connected, or the code expired.',
            'Pair with a TV before using controls.',
            'Unsupported controller input.'
        ]
    );
});

test('releases the room when the TV disconnects and unpairs a disconnected phone', async () => {
    const { invoke, rooms, connections, sent } = createHarness();
    await invoke('tv-1', 'hostCreate');
    await invoke('phone-1', 'join', { code: 'ABCD2345' });
    await invoke('phone-1', '$disconnect');
    assert.equal(rooms.get('ABCD2345').ControllerConnectionId, undefined);
    assert.equal(connections.has('phone-1'), false);
    assert.equal(sent.at(-1).message.action, 'controllerDisconnected');

    await invoke('phone-2', 'join', { code: 'ABCD2345' });
    await invoke('tv-1', '$disconnect');
    assert.equal(rooms.has('ABCD2345'), false);
    assert.equal(connections.has('tv-1'), false);
    assert.equal(connections.has('phone-2'), false);
    assert.equal(sent.at(-1).message.action, 'sessionEnded');
});

test('generates eight-character pairing codes from the restricted alphabet', () => {
    const code = generateRoomCode();
    assert.match(code, /^[A-HJ-NP-Z2-9]{8}$/);
});
