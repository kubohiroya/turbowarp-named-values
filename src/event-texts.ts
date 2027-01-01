/** What the block `last event error` and the console say. */
export interface EventTexts {
  notDefined: string;
  notAnEvent(name: string): string;
  notForThisSprite: string;
  noEvent: string;
  noData(name: string): string;
  needsData: string;
  needsFunctions: string;
  noFunction(callee: string): string;
  tooMany(name: string, count: number): string;
  endless(name: string): string;
}

const english: EventTexts = {
  notDefined: 'The event is not defined.',
  notAnEvent: (name) => `"${name}" is a symbol, but not one for events.`,
  notForThisSprite: 'The event is only for the sprite that defines it.',
  noEvent: 'This script does not handle an event.',
  noData: (name) => `There is no structured data called "${name}".`,
  needsData: 'Data needs the extension Structured Data 0.19.0 or later.',
  needsFunctions: 'A function as a receiver needs the extension Named Functions 0.30.0 or later.',
  noFunction: (callee) => `The function to receive the event was not found: ${callee}`,
  tooMany: (name, count) => `"${name}" was not sent, as ${count} events already wait for one receiver.`,
  endless: (name) => `"${name}" was not sent, as this script and a receiver would wait for each other for ever. Send it without waiting.`
};
const japanese: EventTexts = {
  notDefined: 'イベントが定義されていません。',
  notAnEvent: (name) => `「${name}」は、用途が「イベント」のシンボルではありません。`,
  notForThisSprite: 'このイベントは、定義したスプライトだけが使えます。',
  noEvent: 'このスクリプトは、イベントを処理していません。',
  noData: (name) => `「${name}」という名前付きデータがありません。`,
  needsData: 'データを扱うには、構造化データ（Structured Data）の拡張機能の0.19.0以降が必要です。',
  needsFunctions: '関数を受け手にするには、名前付き関数（Named Functions）の拡張機能の0.30.0以降が必要です。',
  noFunction: (callee) => `受け手にする関数が見つかりません：${callee}`,
  tooMany: (name, count) => `1つの受け手に${count}件のイベントが溜まっているため、「${name}」を送りませんでした。`,
  endless: (name) => `このスクリプトと受け手が互いを待ち続けるため、「${name}」を送りませんでした。待たずに送ってください。`
};
export const eventTexts = (inJapanese: boolean): EventTexts => inJapanese ? japanese : english;
