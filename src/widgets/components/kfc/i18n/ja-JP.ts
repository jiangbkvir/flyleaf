export default {
  meta: { title: 'KFC 木曜日コピー', description: 'KFC 木曜日のメッセージをランダム表示してコピー' },
  actions: { copy: 'KFC 木曜日のメッセージをコピー', refresh: '別のKFC 木曜日メッセージを表示' },
  states: { unsupportedClipboard: 'このブラウザーは自動コピーに対応していません', copied: 'KFC 木曜日のメッセージをコピーしました', copyFailed: 'コピーに失敗しました。手動で選択してください。', loadFailed: 'メッセージを読み込めません。更新して再試行してください。', empty: 'メッセージがありません。右上の更新で再取得できます。' },
  title: 'KFC 木曜日', item: '60s メッセージ #{index}',
} as const
