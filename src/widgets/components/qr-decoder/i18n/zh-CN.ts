export default {
  meta: { title: '二维码解析', description: '从图片中识别并解析二维码内容' },
  actions: { choose: '选择图片', clear: '清除', copy: '复制解析结果', open: '打开解析出的链接' },
  states: { success: '二维码解析成功', copied: '已复制解析结果', choose: '选择或拖入二维码图片', pending: '待解析二维码', prompt: '点击或拖入二维码图片', local: '图片只在本地解析，不会上传', drop: '松开即可解析', loading: '正在识别二维码…', max: '最大 {count} MB', result: '解析结果', error: '解析失败，请重试', imageLoad: '图片加载失败，请换一张图片', dimensions: '无法读取图片尺寸', unsupported: '当前浏览器不支持图片解析', notFound: '没有识别到二维码，请换一张更清晰的图片', invalidType: '请选择图片文件', invalidFile: '图片文件无效', tooLarge: '图片不能超过 {count} MB' },
} as const
