export default {
  meta: { title: 'QR コード生成', description: 'テキストやリンクから QR コードを生成してダウンロード' },
  levels: { L: '誤り訂正 7%', M: '誤り訂正 15%', Q: '誤り訂正 25%', H: '誤り訂正 30%' },
  actions: { copy: 'QR コードの内容をコピー', download: 'QR コードをダウンロード', clear: '内容を消去' },
  fields: { content: 'QR コードの内容', level: 'QR コードの誤り訂正レベル' },
  placeholders: { input: 'テキストまたはリンクを入力', realtime: 'テキストまたはリンクを入力すると QR コードを生成します' },
  states: { copied: 'QR コードの内容をコピーしました', tooLong: '内容は {count} 文字以内にしてください', invalid: '内容が長すぎるかエンコードできません。短くして再試行してください。', preview: 'QR コードのプレビュー', empty: '内容を入力すると QR コードを生成します', generated: '生成済み · PNG のダウンロードまたは元の文章のコピーができます', thumbnail: 'QR コードのサムネイル' },
} as const
