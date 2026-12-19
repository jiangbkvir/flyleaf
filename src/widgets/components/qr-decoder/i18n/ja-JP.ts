export default {
  meta: { title: 'QR コード解析', description: '画像から QR コードを読み取る' },
  actions: { choose: '画像を選択', clear: 'クリア', copy: '解析結果をコピー', open: '解析したリンクを開く' },
  states: { success: 'QR コードを解析しました', copied: '解析結果をコピーしました', choose: 'QR コード画像を選択またはドロップ', pending: '解析する QR コード', prompt: 'QR コード画像をクリックまたはドロップ', local: '画像はローカルで解析され、アップロードされません', drop: '離すと解析します', loading: 'QR コードを解析中…', max: '最大 {count} MB', result: '解析結果', error: '解析に失敗しました。再試行してください。', imageLoad: '画像を読み込めません。別の画像を選択してください。', dimensions: '画像サイズを読み取れません', unsupported: 'このブラウザーは画像解析に対応していません', notFound: 'QR コードを見つけられません。より鮮明な画像を選択してください。', invalidType: '画像ファイルを選択してください', invalidFile: '画像ファイルが無効です', tooLarge: '画像は {count} MB 以下にしてください' },
} as const
