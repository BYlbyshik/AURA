'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {setTimeout: delay} = require('node:timers/promises');
const {createOrbitBridge} = require('../desktop/orbit-bridge.cjs');

async function eventually(read) {
    for (let attempt = 0; attempt < 40; attempt++) {
        const value = await read().catch(() => undefined);
        if (value) return value;
        await delay(50);
    }
    throw new Error('Orbit bridge sample timed out');
}

test('exports the neighboring tracks and only applies a favorite to the current track', async () => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'aura-orbit-test-'));
    const track = 'a'.repeat(64);
    const calls = [];
    let favorite = false;
    const bridge = createOrbitBridge({
        folder,
        sample: () => bridge.publish({
            track, favorite, title: 'Current', playing: true, queue: true,
            previous: [{title:'Previous', artist:'Artist', file:'private'}],
            next: Array.from({length:5}, (_, i) => ({title:'Next '+i, artist:'Artist'}))
        }),
        transport: (...request) => { calls.push(request); favorite = request[3]; },
        artwork: async () => null
    });

    try {
        await fs.writeFile(path.join(folder, 'orbit.alive'), '');
        const file = (name) => path.join(folder, name);
        const read = async (name) => JSON.parse(await fs.readFile(file(name), 'utf8'));
        const state = await eventually(() => read('state.json'));
        const queue = await eventually(() => read('queue.json'));
        assert.equal(state.favorite, false);
        assert.equal(queue.track, track);
        assert.equal(queue.session, state.session);
        assert.deepEqual(queue.previous, [{title:'Previous', artist:'Artist'}]);
        assert.deepEqual(queue.next.map(song => song.title), ['Next 0','Next 1','Next 2']);
        const send = async (id, target, desired) => fs.writeFile(file('command.json'), JSON.stringify({
            version:1, id, stamp:Date.now(), session:state.session, command:'favorite',
            track:target, favorite:desired
        }));
        await send('wrong-track', 'b'.repeat(64), true);
        await delay(220);
        assert.equal(calls.length, 0);
        await send('current-track', track, true);
        await eventually(async () => (await read('state.json')).favorite);
        assert.deepEqual(calls, [['favorite', 0, track, true]]);
    } finally {
        bridge.close();
        await fs.rm(folder, {recursive:true, force:true});
    }
});
