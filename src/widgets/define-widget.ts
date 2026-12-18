import type { WidgetDefinition } from './types'
import { validateWidgetDefinition } from './validate-widget'

export function defineWidget(definition: WidgetDefinition): WidgetDefinition {
  validateWidgetDefinition(definition)
  return definition
}
