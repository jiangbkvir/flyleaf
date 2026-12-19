export default {
  meta: { title: 'QQ アバター', description: 'QQ 番号から高解像度アバターを表示、コピー' },
  fields: { qq: 'QQ 番号', placeholder: 'QQ 番号を入力' },
  actions: { resolve: '表示', copy: 'アバターリンクをコピー', open: '元画像を開く', retry: '再試行' },
  labels: { avatar: 'QQ {qq} のアバター', account: 'QQ {qq}', highResolution: '640 × 640 高解像度アバター', fallback: '予備回線に切り替え済み' },
  states: { invalid: '0 で始まらない 5～12 桁の QQ 番号を入力してください', copied: 'アバターリンクをコピーしました', copyFailed: 'コピーに失敗しました。手動でコピーしてください', imageFailed: 'アバターを読み込めません。後でもう一度お試しください', prompt: 'QQ 番号を入力してアバターを表示', retryHint: '表示を押すか Enter で再試行', hint: '5～12 桁の数字 · Enter で素早く表示' },
} as const
