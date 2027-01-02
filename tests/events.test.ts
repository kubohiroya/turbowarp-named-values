import {beforeEach, expect, it, vi} from 'vitest';
import {QUEUE_MAX, QUEUE_SIZE, type EventObject} from '../src/event-queue.js';
import {FUNCTION_CALLS_PORT, type FunctionsClient} from '@kubohiroya/turbowarp-runtime-adapter/ports';
import {DATA_PORT, EVENTS_PORT, type DataPort, type EventsPort} from '../src/events-port.js';
import {Events, type EventTarget, type EventUtility} from '../src/events.js';

interface Thread {status: number; target: EventTarget}
/** Sprites with one `when event` block for each event named. Blocks run only when a test says so. */
function project(sprites: Record<string, string[]>) {
  const listeners: Record<string, () => void> = {};
  const started: Thread[] = [];
  const data = new Map<string, unknown>([['info', {score: 80, items: [{name: 'a'}], 'a.b': true}]]);
  const make = (id: string, events: string[]): EventTarget => ({
    id, getName: () => id.split('#')[0]!,
    blocks: {
      getScripts: () => events.map((_, index) => String(index)),
      getBlock: (block) => events[Number(block)] ? {opcode: 'v_whenEvent', fields: {EVENT: {value: events[Number(block)]}}} : undefined,
      _cache: {inputs: {}}
    }
  });
  const runtime = {
    targets: Object.entries(sprites).map(([id, events]) => make(id, events)),
    on: (event: string, listener: () => void) => void (listeners[event] = listener),
    _pushThread: (_block: string, target: EventTarget) => {
      const thread = {status: 0, target};
      started.push(thread);
      return thread;
    },
    [DATA_PORT]: {read: (_target, name) => data.get(name), write: (_target, name, value) => void data.set(name, value)} satisfies DataPort
  };
  const events = new Events(runtime, {
    receiver: 'v_whenEvent', symbolId: String, inJapanese: () => false,
    symbolFor: (id, callerId) => id === 'gone' ? {ok: false, code: 'NOT_FOUND'} :
      id === 'own' && callerId !== 'Cat' ? {ok: false, code: 'OUT_OF_SCOPE'} : {ok: true, value: {id: String(id), kind: 'symbol', name: `<${String(id)}>`, scope: 'global', use: id === 'plain' ? 'general' : 'event', ownerId: 'Stage', ownerName: undefined} as never}
  });
  const util = (target: EventTarget, thread: object = {}): EventUtility => ({thread, target, startBranch: vi.fn()});
  /** Runs the block `when event` once: true when it has an event to handle. */
  const step = (thread: Thread, limit = 1) => {
    const own = util(thread.target, thread);
    events.receive(limit, own);
    return vi.mocked(own.startBranch).mock.calls.length === 1;
  };
  const eventOf = (thread: object) => (runtime as unknown as Record<symbol, EventsPort>)[EVENTS_PORT]!.eventOf(thread);
  return {runtime, events, started, data, util, step, eventOf, emit: (event: string) => listeners[event]!(), make,
    from: (id: string, thread?: object) => util(runtime.targets.find((target) => target.id === id)!, thread)};
}
const settled = async (promise: Promise<unknown> | undefined) => {
  let done = false;
  void promise?.then(() => {
    done = true;
  });
  await new Promise((resolve) => void setTimeout(resolve));
  return done;
};
beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

it('gives all receivers the same event, with the data itself', () => {
  const {events, started, step, from, data, eventOf} = project({Stage: ['a'], Cat: ['a', 'b'], 'Cat#2': ['a']});
  expect(events.send('a', ' info ', from('Cat'))).toBeUndefined();
  expect(started.map(({target}) => target.id)).toEqual(['Stage', 'Cat', 'Cat#2']);
  expect(eventOf(started[0]!)).toBeUndefined();
  expect(started.map((thread) => step(thread))).toEqual([true, true, true]);
  const [event, ...others] = started.map(eventOf) as [EventObject, ...EventObject[]];
  expect(others.every((other) => other === event)).toBe(true);
  expect(event).toMatchObject({type: '<a>', sender: 'Cat', source: 'Stage', id: '1'});
  expect(event.detail).toBe(data.get('info'));
  expect(Object.isFrozen(event)).toBe(true);
  const read = (path: string) => events.read(path, started[0]!);
  expect(['score', '$.score', 'items[0].name', '["a.b"]', 'gone.x', 'items.length'].map(read)).toEqual([80, 80, 'a', true, '', '']);
  expect(String(read(''))).toBe('{"score":80,"items":[{"name":"a"}],"a.b":true}');
  expect(events.read('score', {})).toBe('');
  events.keep('kept', from('Cat', started[0]!));
  expect(data.get('kept')).toBe(event);
  // The event can be passed on.
  events.send('b', '@event', from('Cat', started[0]!));
  step(started[3]!);
  expect((eventOf(started[3]!)!).detail).toBe(event);
});

it('handles events in order with one thread, which ends when there is none', () => {
  const {events, started, step, from, eventOf} = project({Cat: ['a']});
  for (let count = 0; count < 3; count += 1) events.send('a', '', from('Cat'));
  expect(started).toHaveLength(1);
  const ids = [];
  while (step(started[0]!)) ids.push(eventOf(started[0]!)!.id);
  expect(ids).toEqual(['1', '2', '3']);
  expect(eventOf(started[0]!)).toBeUndefined();
  events.send('a', '', from('Cat'));
  expect(started).toHaveLength(2);
  // A click on the block starts a thread that has nothing to do.
  expect(step({status: 0, target: started[0]!.target})).toBe(false);
});

it('starts as many threads as the limit allows, and no more than there is work for', () => {
  const {events, started, step, from} = project({Cat: ['a']});
  for (let count = 0; count < 5; count += 1) events.send('a', '', from('Cat'));
  step(started[0]!, 3);
  expect(started).toHaveLength(3);
  step(started[1]!, 3);
  step(started[2]!, 3);
  expect(started).toHaveLength(3);
  // With a lower limit, threads end until it fits.
  expect([step(started[0]!, 1), step(started[1]!, 1), step(started[2]!, 1), step(started[2]!, 1), step(started[2]!, 1)])
    .toEqual([false, false, true, true, false]);
  expect(started).toHaveLength(3);
});

it('goes on with the queue after a script stopped itself', async () => {
  const {events, started, step, from, emit} = project({Cat: ['a']});
  const waited = events.sendAndWait('a', '', from('Cat'));
  events.send('a', '', from('Cat'));
  step(started[0]!);
  expect(await settled(waited)).toBe(false);
  started[0]!.status = 4;
  emit('AFTER_EXECUTE');
  expect(await settled(waited)).toBe(true);
  expect(started).toHaveLength(2);
  expect(step(started[1]!)).toBe(true);
});

it('waits for all receivers', async () => {
  const {events, started, step, from} = project({Cat: ['a'], Dog: ['a']});
  const waited = events.sendAndWait('a', '', from('Cat'));
  started.forEach((thread) => step(thread));
  step(started[0]!);
  expect(await settled(waited)).toBe(false);
  step(started[1]!);
  expect(await settled(waited)).toBe(true);
  expect(events.sendAndWait('nobody', '', from('Cat'))).toBeUndefined();
});

it('lets a sender wait while a queue is full, in turn, and others get the event at once', async () => {
  const {events, started, step, from, eventOf} = project({Cat: ['a'], Dog: ['a']});
  for (let count = 0; count < QUEUE_SIZE; count += 1) expect(events.send('a', '', from('Cat'))).toBeUndefined();
  while (step(started[1]!));
  const [first, second] = [events.send('a', '', from('Cat')), events.send('a', '', from('Cat'))];
  expect(step(started[2]!)).toBe(true);
  expect(eventOf(started[2]!)!.id).toBe(String(QUEUE_SIZE + 1));
  expect([await settled(first), await settled(second)]).toEqual([false, false]);
  step(started[0]!);
  expect([await settled(first), await settled(second)]).toEqual([true, false]);
  let handled = 1;
  while (step(started[0]!)) handled += 1;
  expect(handled).toBe(QUEUE_SIZE + 2);
});

it('does not wait for itself, and stops only at the last limit', async () => {
  const {events, started, step, from, util} = project({Cat: ['a'], Dog: ['b', 'a']});
  events.send('a', '', from('Cat'));
  const [cat, dog] = started as [Thread, Thread];
  step(cat);
  step(dog);
  const own = util(cat.target, cat);
  // Dog's receiver goes on, so it is waited for; Cat's own is not.
  for (let count = 0; count < QUEUE_SIZE; count += 1) events.send('a', '', own);
  const waited = events.send('a', '', own);
  expect(waited).toBeDefined();
  step(dog);
  expect(await settled(waited)).toBe(true);
  while (step(dog));
  for (let count = QUEUE_SIZE + 1; count < QUEUE_MAX; count += 1) {
    events.send('a', '', own);
    step(started.at(-1)!);
    step(started.at(-1)!);
  }
  expect(events.lastError).toBe('');
  const before = started.length;
  events.send('a', '', own);
  expect(events.lastError).toContain(`${QUEUE_MAX} events already wait`);
  // Not even the receiver with a place got it.
  expect(started).toHaveLength(before);
});

it('refuses to wait for a receiver that waits for the sender', async () => {
  const {events, started, step, util, from} = project({Cat: ['a'], Dog: ['b']});
  events.send('a', '', from('Cat'));
  const cat = started[0]!;
  step(cat);
  expect(events.sendAndWait('a', '', util(cat.target, cat))).toBeUndefined();
  expect(events.lastError).toContain('wait for each other');
  const waited = events.sendAndWait('b', '', util(cat.target, cat));
  const dog = started[1]!;
  step(dog);
  expect(events.sendAndWait('a', '', util(dog.target, dog))).toBeUndefined();
  expect(events.lastError).toContain('wait for each other');
  step(dog);
  expect(await settled(waited)).toBe(true);
  // The wait is over, so Cat can be waited for again.
  events.send('b', '', from('Cat'));
  step(started[2]!);
  expect(events.sendAndWait('a', '', util(dog.target, started[2]!))).toBeInstanceOf(Promise);
});

it('says what is wrong instead of dropping an event', () => {
  const {events, from, runtime} = project({Cat: ['a']});
  const tries: [() => void, string][] = [
    [() => events.send('gone', '', from('Cat')), 'not defined'],
    [() => events.sendAndWait('plain', '', from('Cat')), 'not one for events'],
    [() => events.send('a', 'nothing', from('Cat')), 'no structured data called "nothing"'],
    [() => events.send('a', '@event', from('Cat')), 'does not handle an event'],
    [() => events.keep('x', from('Cat')), 'does not handle an event'],
    [() => events.addHandler('a', 'h', 'f', {limit: 1, once: false}, from('Cat').target), 'Named Functions']
  ];
  for (const [run, message] of tries) {
    run();
    expect(events.lastError).toContain(message);
  }
  events.send('a', '', from('Cat'));
  expect(events.lastError).toBe('');
  delete (runtime as Record<symbol, unknown>)[DATA_PORT];
  events.send('a', 'info', from('Cat'));
  expect(events.lastError).toContain('Structured Data');
});

it('drops what a stopped project or a deleted clone had', async () => {
  const {events, started, step, from, emit, runtime} = project({Cat: ['a'], 'Cat#2': ['a']});
  const waited = events.sendAndWait('a', '', from('Cat'));
  const next = events.sendAndWait('a', '', from('Cat'));
  started.forEach((thread) => step(thread));
  runtime.targets.pop();
  started[1]!.status = 4;
  emit('AFTER_EXECUTE');
  step(started[0]!);
  expect(await settled(waited)).toBe(true);
  step(started[0]!);
  expect(await settled(next)).toBe(true);
  events.send('a', '', from('Cat'));
  events.send('a', '', from('Cat'));
  emit('PROJECT_STOP_ALL');
  events.send('a', '', from('Cat'));
  expect(started).toHaveLength(4);
  expect([step(started[3]!), step(started[3]!)]).toEqual([true, false]);
});

function withFunctions(given: ReturnType<typeof project>) {
  const calls: {callee: string; args: unknown; targetId: string; thread: object; end(code?: string): void}[] = [];
  const port: FunctionsClient = {
    resolve: (callee) => callee === 'none' ? undefined :
      {targetId: 'cat', blockId: 'fn', parameters: {properties: callee === 'plain' ? {} : {e: {}}}},
    callResult: (callee, args, targetId, options) => new Promise((resolve) => {
      const thread = {};
      options!.onThread!(thread);
      calls.push({callee: String(callee), args, targetId, thread, end: (code) => resolve(code ? {ok: false, code, message: `message of ${code}`} : {ok: true, value: null})});
    })
  };
  Object.assign(given.runtime, {[FUNCTION_CALLS_PORT]: port});
  return calls;
}

it('calls functions that scripts added, in order and up to their limit', async () => {
  const given = project({Cat: [], Dog: []});
  const {events, from, eventOf, util} = given;
  const calls = withFunctions(given);
  const cat = from('Cat').target;
  events.addHandler('a', 'h', 'f', {limit: 1, once: false}, cat);
  events.addHandler('a', 'h', 'f', {limit: 1, once: false}, from('Dog').target);
  events.addHandler('a', 'o', 'plain', {limit: 1, once: true}, cat);
  events.addHandler('a', 'h', 'none', {limit: 1, once: false}, cat);
  expect(events.lastError).toContain('not found: none');
  const first = events.sendAndWait('a', 'info', from('Dog'));
  const second = events.sendAndWait('a', '', from('Dog'));
  expect(calls.map(({callee, targetId}) => [callee, targetId])).toEqual([['f', 'Cat'], ['f', 'Dog'], ['plain', 'Cat']]);
  expect(calls[0]!.args).toEqual([eventOf(calls[0]!.thread)]);
  expect(calls[2]!.args).toEqual([]);
  // A handler can no more wait for itself than a block can.
  events.sendAndWait('a', '', util(cat, calls[0]!.thread));
  expect(events.lastError).toContain('wait for each other');
  calls[2]!.end();
  calls[1]!.end();
  calls[0]!.end('INVALID_ARGUMENTS');
  expect(await settled(first)).toBe(true);
  expect(events.lastError).toBe('message of INVALID_ARGUMENTS');
  // The one that ended first goes on first.
  expect(calls.slice(3).map(({callee, targetId}) => [callee, targetId])).toEqual([['f', 'Dog'], ['f', 'Cat']]);
  expect(await settled(second)).toBe(false);
  calls[3]!.end();
  calls[4]!.end();
  expect(await settled(second)).toBe(true);
});

it('says why a function does not get an event, but not for one that was stopped', async () => {
  const given = project({Cat: [], Dog: []});
  const {events, from, runtime} = given;
  const calls = withFunctions(given);
  const {target} = from('Cat');
  events.addHandler('own', 'h', 'f', {limit: 1, once: false}, target);
  for (const [code, text] of [['CANCELLED', ''], ['NO_TARGET', ''], ['NOT_FOUND', 'The function to receive the event was not found: f'], ['OUT_OF_SCOPE', 'message of OUT_OF_SCOPE']] as const) {
    events.send('own', '', from('Cat'));
    calls.at(-1)!.end(code);
    await settled(undefined);
    expect(events.lastError).toBe(text);
  }
  // A value that another sprite passed on does not make the event its own.
  events.send('own', '', from('Dog'));
  expect(events.lastError).toBe('The event is only for the sprite that defines it.');
  expect(calls).toHaveLength(4);
  Object.assign(runtime, {[FUNCTION_CALLS_PORT]: {resolve: () => ({parameters: {}}), call: vi.fn()}});
  events.addHandler('own', 'h', 'f', {limit: 1, once: false}, target);
  expect(events.lastError).toContain('0.30.0');
});

it('drops the events of a function that is replaced, removed or stopped', async () => {
  const given = project({Cat: [], 'Cat#2': []});
  const {events, from, emit, runtime} = given;
  const calls = withFunctions(given);
  const {target} = from('Cat');
  const add = (callee: string, to = target) => events.addHandler('a', 'h', callee, {limit: 1, once: false}, to);
  add('f');
  events.send('a', '', from('Cat'));
  const waited = events.sendAndWait('a', '', from('Cat'));
  add('g');
  expect(await settled(waited)).toBe(true);
  events.send('a', '', from('Cat'));
  expect(calls.map(({callee}) => callee)).toEqual(['f', 'g']);
  events.removeHandler('a', 'h', target);
  events.send('a', '', from('Cat'));
  expect(calls).toHaveLength(2);

  add('clone', runtime.targets[1]);
  events.send('a', '', from('Cat'));
  runtime.targets.pop();
  emit('AFTER_EXECUTE');
  calls[2]!.end('CANCELLED');
  add('h');
  events.send('a', '', from('Cat'));
  emit('PROJECT_STOP_ALL');
  calls[3]!.end('CANCELLED');
  await settled(undefined);
  expect(events.lastError).toBe('');
  events.send('a', '', from('Cat'));
  expect(calls).toHaveLength(4);
});

it('leaves an error to the try of Named Functions', () => {
  const {events, from, runtime} = project({Cat: ['a']});
  const cat = from('Cat');
  Object.assign(runtime, {[Symbol.for('@kubohiroya/turbowarp-named-functions/errors/v1')]: {catches: (thread: object) => thread === cat.thread}});
  expect(() => events.send('gone', '', cat)).toThrow('not defined');
  expect(() => events.addHandler('gone', 'h', 'f', {limit: 1, once: false}, cat.target, cat.thread)).toThrow('not defined');
  expect(() => events.removeHandler('gone', 'h', cat.target, cat.thread)).toThrow('not defined');
  expect(events.lastError).toBe('');
});
