import { QrCode, ScanLine } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'
import { QrDecoderBody } from './qr-code/decoder'
import { QrGeneratorBody } from './qr-code/generator'

export const widgets = [
  defineWidget({
    id: 'qr-generator',
    title: '二维码生成',
    description: '把文本或链接生成二维码并下载',
    icon: QrCode,
    category: '工具',
    order: 220,
    autoAdd: true,
    size: { w: 4, h: 5 },
    maxRows: 6,
    Body: QrGeneratorBody,
  }),
  defineWidget({
    id: 'qr-decoder',
    title: '二维码解析',
    description: '从图片中识别并解析二维码内容',
    icon: ScanLine,
    category: '工具',
    order: 230,
    autoAdd: true,
    size: { w: 4, h: 5 },
    maxRows: 6,
    Body: QrDecoderBody,
  }),
]
