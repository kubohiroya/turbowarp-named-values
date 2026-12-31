/**
 * The Japanese labels, by opcode. They are chosen here rather than registered with `Scratch.translate.setup`, which
 * replaces every registered message: extensions bundled into one share that function, and would erase each other's.
 */
export const japaneseLabels = {
    defineConstant: '名前付き定数 [NAME] = [VALUE]',
    defineChoices: '選択肢 [NAME] = [TEXT] を [SEPARATOR] で区切る',
    declareVariable: '[VARIABLE] の値は [CHOICES] から選ぶ',
    declareList: '[LIST] の各項目は Schema [SCHEMA] に従う',
    holdList: '[LIST] の項目を [STORAGE] 持つ',
    constant: '名前付き定数 [NAME]',
    symbolConstant: '定数 [CONSTANT]',
    choice: '[CHOICE]',
    isChoice: '[VALUE] は [CHOICES] のどれか',
    choiceAt: '[CHOICES] の [INDEX] 番目',
    choiceCount: '[CHOICES] の個数',
    jsonValue: 'JSON [TEXT] の値',
    symbol: 'シンボル [SYMBOL]',
    symbolName: 'シンボル [VALUE] の名前',
    scope: 'スコープ',
    scopeVariable: '[NAME]',
    setScopeVariable: '[NAME] を [VALUE] にする',
    changeScopeVariable: '[NAME] を [VALUE] ずつ変える',
    restoreAtFlag: '緑の旗が押されるたびに、最初に [STATE] に戻す',
    restorePrepared: '[STATE] に戻す',
    captureState: '[WHO] の状態',
    restoreState: '状態 [TEXT] に戻す',
    whenCloneRestored: 'クローンが復元されたとき',
    recordState: '[WHO] の状態を [STATE] に記録する',
    isRecorded: '[STATE] が記録されている',
    didLastState: '直前の状態の操作ができた',
    lastStateProblem: '直前の状態の問題',
    whenEvent: 'イベント [EVENT] が届くたびに 同時に [LIMIT] 件まで',
    eventData: '届いたイベントの [PATH]',
    keepEvent: '届いたイベントを [NAME] として残す',
    sendEvent: 'イベント [EVENT] をデータ [DATA] 付きで送る',
    sendEventAndWait: 'イベント [EVENT] をデータ [DATA] 付きで送って待つ',
    addEventHandler: 'イベント [EVENT] の受け手 [NAME] を [FUNCTION] にする [TIMES] 同時に [LIMIT] 件まで',
    removeEventHandler: 'イベント [EVENT] の受け手 [NAME] を外す',
    lastEventError: '直前のイベントのエラー'
};
/** The Japanese default of an argument, by opcode and name. */
export const japaneseDefaults = {
    defineConstant: { NAME: '最大人数' },
    defineChoices: { NAME: '方向', TEXT: '北,東,南,西' },
    declareVariable: { VARIABLE: '変数' },
    declareList: { LIST: 'リスト' },
    holdList: { LIST: 'リスト' },
    isChoice: { VALUE: '北' },
    addEventHandler: { NAME: '受け手1' },
    removeEventHandler: { NAME: '受け手1' }
};
