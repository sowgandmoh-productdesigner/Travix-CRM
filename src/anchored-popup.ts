import { useLayoutEffect, type RefObject } from 'react'

export function useAnchoredPopup(
  open: boolean,
  anchor: RefObject<HTMLElement | null>,
  popup: RefObject<HTMLElement | null>,
  dismiss: () => void,
  matchWidth = false,
) {
  useLayoutEffect(() => {
    const trigger = anchor.current
    const panel = popup.current
    if (!open || !trigger || !panel) return

    // Top-layer popovers stay above the drawer's scroll container and inside
    // the active dialog's focus scope.
    const gutter = 12
    const gap = 4
    const viewport = window.visualViewport
    const drawerFooter = trigger.closest('.deal-drawer')?.querySelector('.drawer-actions')
    function place() {
      if (!trigger || !panel) return
      const rect = trigger.getBoundingClientRect()
      const left = viewport?.offsetLeft ?? 0
      const top = viewport?.offsetTop ?? 0
      const right = left + (viewport?.width ?? window.innerWidth)
      const viewportBottom = top + (viewport?.height ?? window.innerHeight)
      const bottom = Math.min(viewportBottom, drawerFooter?.getBoundingClientRect().top ?? viewportBottom)
      const width = right - left - gutter * 2
      panel.style.maxWidth = `${width}px`
      if (matchWidth) panel.style.width = `${rect.width}px`
      panel.style.maxHeight = `${bottom - top - gutter * 2}px`
      const { width: panelWidth, height } = panel.getBoundingClientRect()
      const below = rect.bottom + gap
      const above = rect.top - height - gap
      const desiredTop = below + height <= bottom - gutter || above < top + gutter ? below : above
      panel.style.top = `${Math.max(top + gutter, Math.min(desiredTop, bottom - gutter - height))}px`
      panel.style.left = `${Math.max(left + gutter, Math.min(rect.left, right - gutter - panelWidth))}px`
    }

    panel.showPopover()
    place()
    const dialog = trigger.closest('dialog')
    dialog?.addEventListener('close', dismiss)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    viewport?.addEventListener('resize', place)
    viewport?.addEventListener('scroll', place)
    return () => {
      panel.hidePopover()
      dialog?.removeEventListener('close', dismiss)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
      viewport?.removeEventListener('resize', place)
      viewport?.removeEventListener('scroll', place)
    }
  }, [open, anchor, popup, dismiss, matchWidth])
}
