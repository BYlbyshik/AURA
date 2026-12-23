'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const {randomUUID} = require('node:crypto');

function createOrbitBridge({folder, sample, transport, artwork}) {
    const session = randomUUID();
    let interested = false, running = false, closed = false, busy = false;
    let lastId, lastArt, lastCommand, stateAt = 0, signature, queueSignature, frame;
    const owned = ['state.json', 'visual.json', 'cover.json', 'queue.json'];

    async function write(name, data) {
        const file = path.join(folder, name);
        const temporary = file + '.' + session + '.tmp';
        try {
            if (closed) return;
            await fs.writeFile(temporary, JSON.stringify(data), {encoding:'utf8', mode:0o600});
            if (!closed) await fs.rename(temporary, file);
        } finally {
            await fs.rm(temporary, {force:true}).catch(() => {});
        }
    }

    async function readCommand() {
        let request;
        try {
            const file = path.join(folder, 'command.json');
            if ((await fs.stat(file)).size > 2048) return;
            request = JSON.parse(await fs.readFile(file, 'utf8'));
        } catch { return; }
        if (request?.version !== 1 || request.session !== session ||
            typeof request.id !== 'string' || request.id === lastCommand || !Number.isFinite(request.stamp) ||
            Math.abs(Date.now() - request.stamp) > 4000 ||
            !['play','pause','previous','next','seek','favorite'].includes(request.command)) return;
        if (request.command === 'favorite' &&
            (!lastId || request.track !== lastId || typeof request.favorite !== 'boolean')) return;
        lastCommand = request.id;
        transport(request.command, Math.max(0, Math.min(604800, Number(request.position) || 0)),
            request.track, request.favorite);
    }

    async function clear() {
        await Promise.all(owned.map(name => fs.rm(path.join(folder, name), {force:true}).catch(() => {})));
    }

    const timer = setInterval(async () => {
        if (busy || closed) return;
        busy = true;
        try {
            const heartbeat = await fs.stat(path.join(folder, 'orbit.alive')).catch(() => null);
            const now = Date.now();
            interested = !!heartbeat && Math.abs(now - heartbeat.mtimeMs) < 6000;
            if (!interested) {
                if (running) { running = false; frame = signature = queueSignature = lastId = lastArt = undefined; await clear(); }
                return;
            }
            running = true;
            await readCommand();
            const data = frame;
            frame = undefined;
            sample();
            if (!data) return;
            const id = typeof data.track === 'string' && /^[a-f0-9]{64}$/.test(data.track) ? data.track : '';
            if (id !== lastId) {
                const picture = id ? await artwork(id).catch(() => null) : null;
                lastArt = !!picture && picture.length <= 512 * 1024;
                if (lastArt) await write('cover.json', {track:id, image:picture.toString('base64')});
                else await fs.rm(path.join(folder, 'cover.json'), {force:true}).catch(() => {});
                lastId = id;
            }
            const title = String(data.title || '').slice(0,240);
            const artist = String(data.artist || '').slice(0,240);
            const playing = !!data.playing;
            const favorite = typeof data.favorite === 'boolean' ? data.favorite : null;
            const summarize = (items) => Array.isArray(items) ? items.slice(0, 3).flatMap(item =>
                item && typeof item.title === 'string' && item.title.trim()
                    ? [{title:item.title.slice(0, 180), artist:typeof item.artist === 'string' ? item.artist.slice(0, 180) : ''}]
                    : []) : [];
            const queue = {version:1, session, track:id, previous:summarize(data.previous), next:summarize(data.next)};
            const newQueue = JSON.stringify(queue);
            if (newQueue !== queueSignature) {
                await write('queue.json', queue);
                queueSignature = newQueue;
            }
            const newSignature = JSON.stringify([id, title, artist, playing, data.queue, data.rate, favorite]);
            if (signature !== newSignature || now - stateAt > 600) {
                await write('state.json', {version:1, stamp:now, session, track:id, title, artist, playing, queue:!!data.queue,
                    position:Math.max(0, Number(data.position)||0), duration:Math.max(0,Number(data.duration)||0),
                    rate:Math.max(.25, Math.min(4,Number(data.rate)||1)), artwork:lastArt, favorite});
                signature = newSignature;
                stateAt = now;
            }
            if (playing && id && Array.isArray(data.bands) && data.bands.length === 36) {
                await write('visual.json', {version:1, stamp:now, session, track:id,
                    bands:data.bands.map(value => Math.round(Math.max(0, Math.min(1, Number(value)||0))*1000)/1000),
                    style:['bars','ribbon','orbit'].includes(data.style) ? data.style : 'bars',
                    palette:['prism','sunset','ocean','candy'].includes(data.palette) ? data.palette : 'prism',
                    intensity:Math.max(.2, Math.min(1.7,Number(data.intensity)||1)), motion:data.motion !== false});
            }
        } catch {
            // A locked or stale local file will be retried on the next sample.
        } finally { busy = false; }
    }, 90);
    timer.unref();
    return {
        publish(data) { if (interested && data && typeof data === 'object') frame = data; },
        close() { closed = true; clearInterval(timer); if (running) void clear(); }
    };
}

module.exports = {createOrbitBridge};
