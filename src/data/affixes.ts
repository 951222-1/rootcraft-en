import { AffixEntry } from '../types'

export const AFFIXES: AffixEntry[] = [
  // Common Prefixes (字首)
  {
    id: 'pre-re',
    affix: 're-',
    type: 'prefix',
    meaningZh: '再一次、回到',
    nuance: '表示重複動作（again）或向後返回（back）',
    examples: [
      { word: 'review', breakdown: 're- + view', meaningZh: '複習、回顧' },
      { word: 'return', breakdown: 're- + turn', meaningZh: '返回、歸還' },
      { word: 'rebuild', breakdown: 're- + build', meaningZh: '重建' },
    ],
  },
  {
    id: 'pre-ex',
    affix: 'ex- / e-',
    type: 'prefix',
    meaningZh: '向外、出去',
    nuance: '就像 Exit（出口），表示由內而外',
    examples: [
      { word: 'export', breakdown: 'ex- + port', meaningZh: '出口、輸出' },
      { word: 'express', breakdown: 'ex- + press', meaningZh: '表達（把想法擠出來）' },
      { word: 'eject', breakdown: 'e- + ject', meaningZh: '彈出、驅逐' },
    ],
  },
  {
    id: 'pre-in',
    affix: 'in- / im-',
    type: 'prefix',
    meaningZh: '向內；或「不、非」',
    nuance: '有兩種常見意思：方向「往裡面」（import）或否定「不」（invisible）',
    examples: [
      { word: 'import', breakdown: 'im- + port', meaningZh: '進口、輸入' },
      { word: 'inspect', breakdown: 'in- + spect', meaningZh: '檢查（往裡面細看）' },
      { word: 'invisible', breakdown: 'in- + vis + -ible', meaningZh: '看不見的' },
    ],
  },
  {
    id: 'pre-pre',
    affix: 'pre-',
    type: 'prefix',
    meaningZh: '在⋯之前、預先',
    nuance: '表示時間或順序上「提前」',
    examples: [
      { word: 'predict', breakdown: 'pre- + dict', meaningZh: '預測（提前說）' },
      { word: 'preview', breakdown: 'pre- + view', meaningZh: '預覽、預告' },
      { word: 'prepare', breakdown: 'pre- + pare', meaningZh: '準備' },
    ],
  },
  {
    id: 'pre-sub',
    affix: 'sub-',
    type: 'prefix',
    meaningZh: '在⋯之下、次級',
    nuance: '想像 Subway（地鐵），就在地面之下',
    examples: [
      { word: 'subway', breakdown: 'sub- + way', meaningZh: '地鐵' },
      { word: 'subscribe', breakdown: 'sub- + scribe', meaningZh: '訂閱（在下方簽名）' },
      { word: 'submit', breakdown: 'sub- + mit', meaningZh: '提交、屈服' },
    ],
  },
  {
    id: 'pre-trans',
    affix: 'trans-',
    type: 'prefix',
    meaningZh: '跨越、轉移、改變',
    nuance: '表示從 A 地跨到 B 地，或從一種狀態轉變為另一種',
    examples: [
      { word: 'transport', breakdown: 'trans- + port', meaningZh: '運輸、交通' },
      { word: 'transform', breakdown: 'trans- + form', meaningZh: '轉變、改造' },
      { word: 'transmit', breakdown: 'trans- + mit', meaningZh: '傳送、發射' },
    ],
  },
  {
    id: 'pre-con',
    affix: 'con- / com- / co-',
    type: 'prefix',
    meaningZh: '一起、共同、完全',
    nuance: '常隨後面字母微調拼法（如 b/p/m 前用 com-）',
    examples: [
      { word: 'construct', breakdown: 'con- + struct', meaningZh: '建造（堆疊在一起）' },
      { word: 'contract', breakdown: 'con- + tract', meaningZh: '合約；收縮' },
      { word: 'compose', breakdown: 'com- + pose', meaningZh: '組成、作曲' },
    ],
  },
  {
    id: 'pre-inter',
    affix: 'inter-',
    type: 'prefix',
    meaningZh: '在⋯之間、互相',
    nuance: '例如 Internet（網際網路，網絡之間互相連結）',
    examples: [
      { word: 'interrupt', breakdown: 'inter- + rupt', meaningZh: '打斷、中斷' },
      { word: 'interact', breakdown: 'inter- + act', meaningZh: '互動' },
      { word: 'international', breakdown: 'inter- + nation + -al', meaningZh: '國際的' },
    ],
  },
  {
    id: 'pre-un',
    affix: 'un- / dis- / de-',
    type: 'prefix',
    meaningZh: '相反、否定、去除',
    nuance: '讓原本的動作反轉，或表示「沒有、往下移除」',
    examples: [
      { word: 'destroy', breakdown: 'de- + stroy', meaningZh: '摧毀（往下拆掉）' },
      { word: 'distract', breakdown: 'dis- + tract', meaningZh: '使分心（把注意力拉開）' },
      { word: 'unhappy', breakdown: 'un- + happy', meaningZh: '不開心的' },
    ],
  },
  {
    id: 'pre-pro',
    affix: 'pro-',
    type: 'prefix',
    meaningZh: '向前、支持',
    nuance: '表示往前推進或站在正面支持',
    examples: [
      { word: 'produce', breakdown: 'pro- + duce', meaningZh: '生產、製造' },
      { word: 'project', breakdown: 'pro- + ject', meaningZh: '專案；投射（往前拋出）' },
      { word: 'promote', breakdown: 'pro- + mote', meaningZh: '促進、升遷' },
    ],
  },

  // Common Suffixes (字尾)
  {
    id: 'suf-tion',
    affix: '-tion / -sion',
    type: 'suffix',
    meaningZh: '名詞字尾（行為、結果）',
    nuance: '把動詞變成名詞，是最常見的英文名詞結尾之一',
    examples: [
      { word: 'information', breakdown: 'in- + form + -ation', meaningZh: '資訊、情報' },
      { word: 'television', breakdown: 'tele- + vis + -ion', meaningZh: '電視' },
      { word: 'education', breakdown: 'e- + duc + -ation', meaningZh: '教育' },
    ],
  },
  {
    id: 'suf-able',
    affix: '-able / -ible',
    type: 'suffix',
    meaningZh: '形容詞字尾（能夠⋯的）',
    nuance: '表示「可以被⋯的」或「有能力⋯的」',
    examples: [
      { word: 'portable', breakdown: 'port + -able', meaningZh: '可攜帶的' },
      { word: 'visible', breakdown: 'vis + -ible', meaningZh: '看得見的' },
      { word: 'audible', breakdown: 'aud + -ible', meaningZh: '聽得見的' },
    ],
  },
  {
    id: 'suf-er',
    affix: '-er / -or',
    type: 'suffix',
    meaningZh: '名詞字尾（人或機器）',
    nuance: '表示「做這個動作的人」或「執行此功能的工具」',
    examples: [
      { word: 'reporter', breakdown: 're- + port + -er', meaningZh: '記者' },
      { word: 'spectator', breakdown: 'spect + -ator', meaningZh: '觀眾、旁觀者' },
      { word: 'tractor', breakdown: 'tract + -or', meaningZh: '曳引機、拖拉機' },
    ],
  },
  {
    id: 'suf-ive',
    affix: '-ive',
    type: 'suffix',
    meaningZh: '形容詞字尾（有⋯性質的）',
    nuance: '常見於表示傾向、特質或功能的形容詞',
    examples: [
      { word: 'attractive', breakdown: 'at- + tract + -ive', meaningZh: '有吸引力的' },
      { word: 'active', breakdown: 'act + -ive', meaningZh: '活躍的、主動的' },
      { word: 'creative', breakdown: 'create + -ive', meaningZh: '有創意的' },
    ],
  },
  {
    id: 'suf-al',
    affix: '-al / -ic',
    type: 'suffix',
    meaningZh: '形容詞字尾（⋯的）',
    nuance: '表示「與⋯相關的、具有⋯特徵的」',
    examples: [
      { word: 'visual', breakdown: 'vis + -ual', meaningZh: '視覺的' },
      { word: 'formal', breakdown: 'form + -al', meaningZh: '正式的' },
      { word: 'chronic', breakdown: 'chron + -ic', meaningZh: '慢性的、長期的' },
    ],
  },
  {
    id: 'suf-logy',
    affix: '-logy / -graph',
    type: 'suffix',
    meaningZh: '名詞字尾（學科／書寫圖像）',
    nuance: '-logy 代表「⋯學科」，-graph 代表「寫下或畫出的東西」',
    examples: [
      { word: 'biology', breakdown: 'bio + -logy', meaningZh: '生物學' },
      { word: 'autograph', breakdown: 'auto- + graph', meaningZh: '親筆簽名' },
      { word: 'photograph', breakdown: 'photo- + graph', meaningZh: '照片（光畫出來的）' },
    ],
  },
]
