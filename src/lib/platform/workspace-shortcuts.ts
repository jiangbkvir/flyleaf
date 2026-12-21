type KeyboardTarget = Pick<
  KeyboardEvent,
  'target' | 'isComposing' | 'keyCode' | 'defaultPrevented'
>

const INTERACTIVE_SELECTOR = [
  'input',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="combobox"]',
  '[role="grid"]',
  '[role="listbox"]',
  '[role="menu"]',
  '[role="radiogroup"]',
  '[role="slider"]',
  '[role="spinbutton"]',
  '[role="tablist"]',
  '[role="textbox"]',
  '[role="tree"]',
  '[aria-roledescription="sortable"]',
  '[aria-roledescription="draggable"]',
  '[data-workspace-shortcuts="ignore"]',
].join(', ')

const OPEN_OVERLAY_SELECTOR = [
  'dialog[open]',
  '[role="alertdialog"]:not([data-state="closed"])',
  '[role="dialog"]:not([data-state="closed"])',
  '[role="listbox"][data-state="open"]',
  '[role="menu"][data-state="open"]',
  '[data-radix-popper-content-wrapper]',
  '[data-clock-fullscreen="true"]',
].join(', ')

export function isWorkspaceShortcutBlocked(event: KeyboardTarget) {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.keyCode === 229 ||
    typeof document === 'undefined'
  ) {
    return true
  }

  const eventTarget = event.target
  const target =
    eventTarget instanceof Element
      ? eventTarget
      : document.activeElement instanceof Element
        ? document.activeElement
        : null

  if (target?.closest(INTERACTIVE_SELECTOR)) return true
  return document.querySelector(OPEN_OVERLAY_SELECTOR) !== null
}
