import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { Sparkles } from 'lucide-react'
import * as ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { defineWidget } from '@/widgets/define-widget'
import { WIDGETS, collectWidgetDefinitions } from '@/widgets/registry'
import type { WidgetDefinition } from '@/widgets/types'

const widgetsRoot = join(process.cwd(), 'src/widgets')
const componentsRoot = join(widgetsRoot, 'components')
const BODY_SPECIFIER = /^\.\/body(?:\.tsx?)?$/
const COMPONENT_SOURCE = /\.(?:ts|tsx)$/

function widgetFolders(): string[] {
  return readdirSync(componentsRoot).filter((name) =>
    statSync(join(componentsRoot, name)).isDirectory(),
  )
}

function componentSourceFiles(folder: string): string[] {
  const files: string[] = []

  function visit(directory: string) {
    for (const name of readdirSync(directory)) {
      const path = join(directory, name)
      if (statSync(path).isDirectory()) {
        if (name !== 'i18n') visit(path)
      } else if (COMPONENT_SOURCE.test(name) && !name.includes('.test.')) {
        files.push(path)
      }
    }
  }

  visit(join(componentsRoot, folder))
  return files
}

function parseSource(path: string): ts.SourceFile {
  return ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  )
}

function walk(node: ts.Node, visit: (node: ts.Node) => void): void {
  visit(node)
  ts.forEachChild(node, (child) => walk(child, visit))
}

function isBodySpecifier(specifier: string): boolean {
  return BODY_SPECIFIER.test(specifier)
}

function hasDefaultExport(source: ts.SourceFile): boolean {
  let found = false

  walk(source, (node) => {
    if (found) return
    if (ts.isExportAssignment(node)) {
      found = !node.isExportEquals
      return
    }
    if (ts.canHaveModifiers(node)) {
      found =
        ts
          .getModifiers(node)
          ?.some(
            (modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword,
          ) ?? false
      if (found) return
    }
    if (
      ts.isExportDeclaration(node) &&
      node.exportClause &&
      ts.isNamedExports(node.exportClause)
    ) {
      found = node.exportClause.elements.some(
        (element) => element.name.text === 'default',
      )
    }
  })

  return found
}

function unwrapExpression(expression: ts.Expression): ts.Expression {
  let current = expression
  while (ts.isParenthesizedExpression(current)) {
    current = current.expression
  }
  return current
}

function isDynamicBodyImport(expression: ts.Expression): boolean {
  const current = unwrapExpression(expression)
  return (
    ts.isCallExpression(current) &&
    current.expression.kind === ts.SyntaxKind.ImportKeyword &&
    current.arguments.length === 1 &&
    ts.isStringLiteralLike(current.arguments[0]) &&
    isBodySpecifier(current.arguments[0].text)
  )
}

function hasLazyBodyLoad(source: ts.SourceFile): boolean {
  let found = false

  walk(source, (node) => {
    if (found || !ts.isCallExpression(node) || node.arguments.length === 0) return
    const callee = node.expression
    const isLazy =
      (ts.isIdentifier(callee) && callee.text === 'lazy') ||
      (ts.isPropertyAccessExpression(callee) && callee.name.text === 'lazy')
    if (!isLazy) return
    const factory = node.arguments[0]
    found =
      ts.isArrowFunction(factory) &&
      !ts.isBlock(factory.body) &&
      isDynamicBodyImport(factory.body)
  })

  return found
}

function hasStaticBodyReference(source: ts.SourceFile): boolean {
  let found = false

  walk(source, (node) => {
    if (
      found ||
      (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node))
    ) {
      return
    }
    const specifier = node.moduleSpecifier
    found =
      specifier !== undefined &&
      ts.isStringLiteralLike(specifier) &&
      isBodySpecifier(specifier.text)
  })

  return found
}

interface WidgetI18nCall {
  widgetId: string | null
  typed: boolean
  hasArguments: boolean
}

function widgetI18nCalls(source: ts.SourceFile): WidgetI18nCall[] {
  const calls: WidgetI18nCall[] = []

  walk(source, (node) => {
    if (
      !ts.isCallExpression(node) ||
      !ts.isIdentifier(node.expression) ||
      node.expression.text !== 'useWidgetI18n'
    ) {
      return
    }
    const argument = node.arguments[0]
    calls.push({
      widgetId:
        argument && ts.isStringLiteralLike(argument) ? argument.text : null,
      typed: Boolean(node.typeArguments?.length),
      hasArguments: Boolean(argument),
    })
  })

  return calls
}

function callsApi(source: ts.SourceFile, apiName: string): boolean {
  let found = false

  walk(source, (node) => {
    if (found || !ts.isCallExpression(node)) return
    found =
      (ts.isIdentifier(node.expression) &&
        node.expression.text === apiName) ||
      (ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === apiName)
  })

  return found
}

function definition(id: string): WidgetDefinition {
  return {
    id,
    icon: Sparkles,
    size: { w: 4, h: 3 },
    maxRows: 4,
    Body: () => null,
  }
}

function invalidDefinition(
  overrides: Record<string, unknown>,
): WidgetDefinition {
  return {
    ...definition('demo'),
    ...overrides,
  } as unknown as WidgetDefinition
}

function collect(definitionValue: unknown): WidgetDefinition[] {
  return collectWidgetDefinitions({
    './components/demo/widget.config.ts': { default: definitionValue },
  })
}

describe('小组件目录契约', () => {
  it('每个组件目录都有配置与正文入口', () => {
    const folders = widgetFolders()

    expect(folders.length).toBeGreaterThan(0)
    for (const folder of folders) {
      expect(
        existsSync(join(componentsRoot, folder, 'widget.config.ts')),
        folder,
      ).toBe(true)
      expect(existsSync(join(componentsRoot, folder, 'body.tsx')), folder).toBe(
        true,
      )
    }
    expect(new Set(folders)).toEqual(new Set(WIDGETS.map((item) => item.id)))
  })

  it('配置只通过 lazy 动态加载正文', () => {
    for (const folder of widgetFolders()) {
      const source = parseSource(
        join(componentsRoot, folder, 'widget.config.ts'),
      )

      expect(
        hasLazyBodyLoad(source),
        `${folder}/widget.config.ts 必须使用 lazy(() => import('./body'))`,
      ).toBe(true)
      expect(
        hasStaticBodyReference(source),
        `${folder}/widget.config.ts 不得静态导入或转发 ./body`,
      ).toBe(false)
    }
  })

  it('正文与可选设置文件都有默认导出', () => {
    for (const folder of widgetFolders()) {
      const bodyPath = join(componentsRoot, folder, 'body.tsx')
      expect(
        hasDefaultExport(parseSource(bodyPath)),
        `${folder}/body.tsx 必须有默认导出`,
      ).toBe(true)

      const settingsPath = join(componentsRoot, folder, 'settings.tsx')
      if (existsSync(settingsPath)) {
        expect(
          hasDefaultExport(parseSource(settingsPath)),
          `${folder}/settings.tsx 必须有默认导出`,
        ).toBe(true)
      }
    }
  })

  it('每个组件都提供四语私有语言包', () => {
    const locales = ['zh-CN', 'zh-TW', 'en-US', 'ja-JP']
    for (const folder of widgetFolders()) {
      for (const locale of locales) {
        const path = join(componentsRoot, folder, 'i18n', `${locale}.ts`)
        expect(existsSync(path), `${folder} 缺少 ${locale} 语言包`).toBe(true)
      }
    }
  })

  it('每个组件都直接绑定自己的类型化语言包，禁止静默回退', () => {
    for (const folder of widgetFolders()) {
      const sources = componentSourceFiles(folder)
      expect(sources.length, `${folder} 缺少实现文件`).toBeGreaterThan(0)

      const calls = sources.flatMap((path) =>
        widgetI18nCalls(parseSource(path)),
      )
      expect(
        calls.length,
        `${folder} 必须直接调用 useWidgetI18n`,
      ).toBeGreaterThan(0)

      for (const call of calls) {
        expect(
          call.hasArguments,
          `${folder} 的 useWidgetI18n 必须传入组件 id`,
        ).toBe(true)
        expect(
          call.widgetId,
          `${folder} 的 useWidgetI18n 必须绑定自己的语言包`,
        ).toBe(folder)
        expect(
          call.typed,
          `${folder} 的 useWidgetI18n 必须带 typeof zh-CN 类型参数`,
        ).toBe(true)
      }

      for (const path of sources) {
        expect(
          callsApi(parseSource(path), 'useWidgetText'),
          `${folder} 不得通过 useWidgetText 回退到公共语言包`,
        ).toBe(false)
      }
    }
  })

  it('不再使用旧的 defs 组件入口', () => {
    expect(existsSync(join(widgetsRoot, 'defs'))).toBe(false)
  })
})

describe('小组件注册器', () => {
  it('按目录名收集默认导出并按 order 排序', () => {
    const demo = definition('demo')
    const another = { ...definition('another'), order: 1 }
    const result = collectWidgetDefinitions({
      './components/demo/widget.config.ts': { default: demo },
      './components/another/widget.config.ts': { default: another },
    })

    expect(result.map((item) => item.id)).toEqual(['another', 'demo'])
  })

  it('拒绝文件夹名与组件 id 不一致', () => {
    expect(() =>
      collectWidgetDefinitions({
        './components/demo/widget.config.ts': { default: definition('other') },
      }),
    ).toThrow(/文件夹名/)
  })

  it('拒绝非法默认尺寸', () => {
    expect(() => collect(invalidDefinition({ size: { w: 0, h: 3 } }))).toThrow(
      /size\.w 必须是有限正整数/,
    )
  })

  it('拒绝旧的 widgets 数组合集入口', () => {
    expect(() =>
      collectWidgetDefinitions({
        './components/demo/widget.config.ts': { widgets: [definition('demo')] },
      }),
    ).toThrow(/不允许导出 widgets 数组/)
  })

  it('拒绝缺少默认导出的配置', () => {
    expect(() =>
      collectWidgetDefinitions({
        './components/demo/widget.config.ts': {},
      }),
    ).toThrow(/必须默认导出/)
  })

  it('拒绝非 components/<id>/widget.config.ts 路径', () => {
    expect(() =>
      collectWidgetDefinitions({
        './defs/demo.tsx': { default: definition('demo') },
      }),
    ).toThrow(/必须位于 components/)
  })
})

describe('小组件定义校验', () => {
  const invalidDefinitions: Array<
    [string, Record<string, unknown>, RegExp]
  > = [
    [
      '配置内硬编码标题',
      { title: '示例组件' },
      /不得在配置中硬编码 title 或 description/,
    ],
    [
      '配置内硬编码描述',
      { description: '示例描述' },
      /不得在配置中硬编码 title 或 description/,
    ],
    ['大写 id', { id: 'Demo' }, /id 必须为 kebab-case/],
    ['下划线 id', { id: 'demo_widget' }, /id 必须为 kebab-case/],
    ['连续连字符 id', { id: 'demo--widget' }, /id 必须为 kebab-case/],
    ['首连字符 id', { id: '-demo' }, /id 必须为 kebab-case/],
    ['尾连字符 id', { id: 'demo-' }, /id 必须为 kebab-case/],
    [
      'NaN 宽度',
      { size: { w: Number.NaN, h: 3 } },
      /size\.w 必须是有限正整数/,
    ],
    [
      'Infinity 宽度',
      { size: { w: Number.POSITIVE_INFINITY, h: 3 } },
      /size\.w 必须是有限正整数/,
    ],
    ['小数宽度', { size: { w: 4.5, h: 3 } }, /size\.w 必须是有限正整数/],
    [
      'NaN 高度',
      { size: { w: 4, h: Number.NaN } },
      /size\.h 必须是有限正整数/,
    ],
    [
      'Infinity 高度',
      { size: { w: 4, h: Number.POSITIVE_INFINITY } },
      /size\.h 必须是有限正整数/,
    ],
    ['小数高度', { size: { w: 4, h: 3.5 } }, /size\.h 必须是有限正整数/],
    ['零 maxRows', { maxRows: 0 }, /maxRows 必须是有限正整数/],
    ['NaN maxRows', { maxRows: Number.NaN }, /maxRows 必须是有限正整数/],
    [
      'Infinity maxRows',
      { maxRows: Number.POSITIVE_INFINITY },
      /maxRows 必须是有限正整数/,
    ],
    ['小数 maxRows', { maxRows: 4.5 }, /maxRows 必须是有限正整数/],
    [
      'maxRows 小于默认高度',
      { size: { w: 4, h: 5 }, maxRows: 4 },
      /maxRows .*不能小于 size\.h/,
    ],
    ['非法 category', { category: '新闻' }, /category 必须是以下分类之一/],
    ['NaN order', { order: Number.NaN }, /order 必须是有限数字/],
    [
      'Infinity order',
      { order: Number.POSITIVE_INFINITY },
      /order 必须是有限数字/,
    ],
    ['非数字 order', { order: '1' }, /order 必须是有限数字/],
    ['零 version', { version: 0 }, /version 必须是正整数/],
    ['小数 version', { version: 1.5 }, /version 必须是正整数/],
    ['缺 icon', { icon: undefined }, /icon 必须存在且为可渲染组件/],
    ['缺 Body', { Body: undefined }, /Body 必须存在且为可渲染组件/],
    ['非法 Settings', { Settings: null }, /Settings 必须是可渲染组件类型/],
    ['非布尔 autoAdd', { autoAdd: 'true' }, /autoAdd 必须是 boolean/],
    ['非布尔 fillHeight', { fillHeight: 1 }, /fillHeight 必须是 boolean/],
    [
      '非法 fullscreenPresentation',
      { fullscreenPresentation: 'overlay' },
      /fullscreenPresentation 必须是 'card' 或 'immersive'/,
    ],
  ]

  it.each(invalidDefinitions)(
    '收集器拒绝%s',
    (_name, overrides, expected) => {
      expect(() => collect(invalidDefinition(overrides))).toThrow(expected)
    },
  )

  it('defineWidget 在模块加载时执行同一套校验', () => {
    expect(() => defineWidget(invalidDefinition({ category: '新闻' }))).toThrow(
      /category/,
    )
    expect(() => defineWidget(invalidDefinition({ icon: undefined }))).toThrow(
      /icon/,
    )
  })

  it('允许省略可选字段并接受 function/object 组件', () => {
    const functionIcon = (() => null) as unknown as WidgetDefinition['icon']

    expect(() => defineWidget(definition('demo'))).not.toThrow()
    expect(() =>
      defineWidget(
        invalidDefinition({
          icon: functionIcon,
          Settings: () => null,
          autoAdd: false,
          fillHeight: true,
          fullscreenPresentation: 'card',
        }),
      ),
    ).not.toThrow()
  })
})
