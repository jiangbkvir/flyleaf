import { CalendarDays, KeyRound, Ruler } from 'lucide-react'
import { defineWidget } from '@/widgets/define-widget'
import { CountdownBody } from './local-tools/countdown'
import { ConverterBody } from './local-tools/converter'
import { PasswordBody } from './local-tools/password'

export const widgets = [
  defineWidget({
    id: 'password',
    title: '随机密码',
    description: '按长度与字符集生成随机密码',
    icon: KeyRound,
    category: '工具',
    order: 160,
    autoAdd: true,
    size: { w: 4, h: 3 },
    maxRows: 4,
    Body: PasswordBody,
  }),
  defineWidget({
    id: 'countdown',
    title: '倒数日 · 节假日',
    description: '倒数日、节假日与农历日期',
    icon: CalendarDays,
    category: '效率',
    order: 170,
    autoAdd: true,
    size: { w: 6, h: 5 },
    maxRows: 6,
    fillHeight: true,
    Body: CountdownBody,
  }),
  defineWidget({
    id: 'converter',
    title: '单位换算',
    description: '长度、重量、温度、面积与数据大小换算',
    icon: Ruler,
    category: '工具',
    order: 180,
    autoAdd: true,
    size: { w: 4, h: 4 },
    maxRows: 4,
    Body: ConverterBody,
  }),
]
