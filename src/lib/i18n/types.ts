import type zhCN from './messages/zh-CN'

export interface PluralForms {
  one?: string
  other: string
  [category: string]: string | undefined
}

export type MessageLeaf = string | PluralForms

export interface MessageTree {
  [key: string]: MessageLeaf | MessageTree
}

export type TranslationParams = Record<string, string | number | undefined>

export type MessageTranslator = (
  key: string,
  params?: TranslationParams,
) => string

export type CatalogShape<T> = {
  [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends { readonly other: string }
      ? PluralForms
      : T[K] extends object
        ? CatalogShape<T[K]>
        : never
}

export type MessageCatalog = CatalogShape<typeof zhCN>

export type MessageKey<T> = {
  [K in keyof T & string]: T[K] extends MessageLeaf
    ? K
    : T[K] extends object
      ? `${K}.${MessageKey<T[K]>}`
      : never
}[keyof T & string]
