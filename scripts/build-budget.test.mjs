// @vitest-environment node

import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BUDGETS,
  evaluateBudget,
  extractHtmlAssets,
  extractEntryAssets,
} from './bundle-budget.mjs'

describe('入口资源解析', () => {
  it('读取模块脚本、样式表和图标', () => {
    const html = `
      <link rel="icon" href="/favicon.svg">
      <script type="module" crossorigin src="/assets/index-abc.js"></script>
      <link rel="stylesheet" crossorigin href="/assets/index-def.css">
      <script src="/theme-init.js"></script>
    `
    expect(extractHtmlAssets(html)).toEqual({
      scripts: ['/assets/index-abc.js'],
      stylesheets: ['/assets/index-def.css'],
      icons: ['/favicon.svg'],
    })
    expect(extractEntryAssets(html)).toEqual({
      js: ['/assets/index-abc.js'],
      css: ['/assets/index-def.css'],
    })
  })
})

describe('入口资源预算', () => {
  it('通过未超出阈值的资源', () => {
    expect(
      evaluateBudget(
        [{ kind: 'js', file: 'index.js', gzipKib: 400, brotliKib: 300 }],
        DEFAULT_BUDGETS,
      ),
    ).toEqual([])
  })

  it('同时报告 gzip 和 brotli 超限', () => {
    expect(
      evaluateBudget(
        [{ kind: 'css', file: 'index.css', gzipKib: 30, brotliKib: 30 }],
        DEFAULT_BUDGETS,
      ),
    ).toHaveLength(2)
  })
})
