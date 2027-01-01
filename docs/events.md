# Events: design and development

English | [日本語](ja/events.md)

The rules for sending and receiving events, and how they are built. How to use them is in the [README](../README.md#events). Everything here is implemented.

## The idea

- The kind of an event is a [symbol](symbols.md) whose use is "event". Two that were made separately are different events, also with the same name.
- Sending an event, and making a function a receiver, check that the sprite may use the event. One that is only for another sprite is not sent, also when a variable gives it, and `last event error` tells so (since 0.11.0).
- An event is one object that all receivers read. It is neither turned into text nor copied. Values of Structured Data never change, as an update puts a new one in their place. So the event stays as it was sent when the sender changes its data later.
- Events are separate from the messages of Scratch, and do not reach `when I receive`.

## What is in an event

| Key | Meaning |
|---|---|
| `type` | The name of the event, to show |
| `detail` | The data that was sent, or `null` |
| `sender` | The name of the sprite that sent it |
| `source` | The name of the sprite that defines the event, or `Stage` |
| `id` | A number that is new for each event |
| `timestamp` | When it was sent, in milliseconds |

`[PATH] of the received event` reads in `detail`. The blocks of Structured Data read the whole event under the name `@event`. It is there only in the thread that handles the event. Functions called from there and receivers of messages do not see it: pass what they need as an argument, or use `keep the received event`.

## Delivery

- An event goes to the receivers of all sprites, clones and the stage that exist when it is sent. It cannot be addressed. The order among receivers is not defined.
- Every receiving block has a queue for each sprite and clone. A receiver handles events in the order they came, up to `LIMIT` at once. An event that arrives meanwhile restarts nothing.
- The thread of a receiving block goes on to the next event until the queue is empty. Then it ends, and the next event starts one. No thread is there only to wait.
- `LIMIT` is worked out each time the block runs.
- A function as a receiver is called for each event, with the event as its first argument. It may also take none. A receiver of the same sprite or clone, for the same event and with the same name, is replaced.
- A receiver for `once` is removed when an event is sent to it.
- `stop this script` ends only the event being handled. Another thread goes on with the rest.
- Removing or replacing a receiver, deleting its clone and stopping the project drop the events that were not started. Scripts that wait for those go on.

## When a queue is full

| State | What `send event` does |
|---|---|
| Fewer than 256 events wait for the receiver | Puts it in, and goes on at once |
| 256 or more | Waits for a place. Receivers with a place get the event first. Waiting senders get in by turns |
| 256 or more, and waiting would never end | Puts it in without waiting |
| The same with 10,000 events | Sends to no receiver, and reports an error |

- Waiting never ends when all that a receiver does at the moment is the sender itself, or scripts that wait for the sender.
- `send event and wait` reports an error instead of sending when both would wait for each other.
- Only scripts that wait in the blocks for events are known. A dead end is not found when a receiver waits for a function of Named Functions or a message whose script uses `send event and wait`.
- An event still arrives when the script that waits for a place is stopped.

## Errors

A block that fails does nothing, and its script goes on. `last event error` and the console of the browser say why. It is empty again after a block for events that worked. Failures of functions as receivers are reported there, too, and do not stop other receivers.

## Implementation

| File | Role |
|---|---|
| `src/event-queue.ts` | The queue of one receiver, and the check for scripts that wait for each other |
| `src/events.ts` | Sending, the list of receivers, the threads, and cleaning up after stops and clones |
| `src/events-port.ts` | The connections to other extensions |
| `src/event-shape.ts` | Takes away the connection above the receiving block |
| `src/event-texts.ts` | The error messages |

- The receiver is a `LOOP` block. An event starts its thread with `runtime._pushThread`. The block takes the next event each time around, and ends without one.
- The receiving blocks of a sprite are remembered by `blocks._cache.inputs`, which the VM makes again when blocks change.
- Threads that stopped are looked for at `AFTER_EXECUTE`.

### Ports

| Symbol on `vm.runtime` | Offered by | Content |
|---|---|---|
| `@kubohiroya/turbowarp-named-values/events/v1` | This extension | `eventOf(thread)`: the event that a thread handles |
| `@kubohiroya/turbowarp-structured-data/data/v1` | Structured Data 0.19.0 or later | `read(target, name)` and `write(target, name, value)`: the value itself |
| `@kubohiroya/turbowarp-named-functions/function-calls/v1` | Named Functions | `resolve` and `call`. From 0.29.1, `onThread` tells the thread of the function. Before, `@event` and `[PATH] of the received event` do not work in a function, which then has only its argument |

All are looked up at each use, so the extensions can be loaded in any order.

## Reasons

| Decision | Reason | Not chosen |
|---|---|---|
| The blocks are in this extension | The VM saves the data of an extension only when the project has a block of it. With the blocks here, the definitions are always saved | In Structured Data: stock TurboWarp lost the definitions of a project with only such blocks |
| Events queue up | A restart leaves work half done | A restart, as for messages |
| The sender waits when a queue is full | No event is lost, and memory does not keep growing | An error, or dropping old events |
| Threads are reused | It is faster than a new one for each event | One for each event |
| The receiver works wherever it is placed | It cannot be forgotten to connect it to a green flag | A block that registers when it runs |

## Not in the first version

- Keeping only the latest event
- Addressing an event
- Reusing threads for functions as receivers
