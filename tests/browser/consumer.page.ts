// A separate bundle. Only the types come from Named Values.
import type {SymbolsPort} from '../../src/definitions-port.js';

const symbols = Symbol.for('@kubohiroya/turbowarp-named-values/symbols/v1');
const calls = Symbol.for('@kubohiroya/turbowarp-named-functions/function-calls/v1');

interface Runtime {
  [symbols]?: SymbolsPort;
  [calls]?: {callResult(fn: string, args: unknown, id: string): Promise<unknown>};
}

export class Consumer {
  private port?: SymbolsPort;
  private unsubscribe?: () => void;
  public changes = 0;

  public constructor(private runtime: Runtime, private projectOpcode?: (opcode: string) => string) {}

  public getInfo() {
    const argument = {type: 'string', menu: 'events'};
    return {
      id: 'example', name: 'Example',
      blocks: [
        {opcode: 'send', blockType: 'command', text: 'send [EVENT]', arguments: {EVENT: argument}},
        {opcode: 'receive', blockType: 'hat', text: 'receive [EVENT]', arguments: {EVENT: argument}}
      ],
      menus: {events: {items: 'menu', acceptReporters: false}}
    };
  }

  public connect() {
    const port = this.runtime[symbols];
    if (port !== this.port) {
      this.disconnect();
      if (port) {
        for (const {opcode} of this.getInfo().blocks) {
          port.registerMenu({opcode: this.projectOpcode?.(opcode) ?? 'example_' + opcode, field: 'EVENT', use: 'event'});
        }
        this.port = port;
        this.unsubscribe = port.onChange(() => { this.changes++; });
      }
    }
    return port;
  }

  public disconnect() {
    this.unsubscribe?.();
    delete this.unsubscribe;
    delete this.port;
  }

  public menu(id: string) {
    return this.connect()?.menuItems(id, 'event') ?? [];
  }

  public resolve(value: string, id: string) {
    return this.connect()?.resolveFor(value, {callerTargetId: id, use: 'event'});
  }

  public call(fn: string, args: unknown, id: string) {
    return this.runtime[calls]?.callResult(fn, args, id);
  }
}

Object.assign(globalThis, {Consumer});
