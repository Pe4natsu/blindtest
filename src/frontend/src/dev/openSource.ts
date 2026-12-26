import { onBeforeUnmount, onMounted } from 'vue'

/** What Vue leaves on elements in development: the component whose template wrote them. */
interface VueElement extends Element {
  __vnode?: { ctx?: { type: { __file?: string } } | null }
}

/** Opens a file in the running code editor, through the Vite dev server. */
export function openInEditor(file: string): void {
  void fetch(`${import.meta.env.BASE_URL}__open-in-editor?file=${encodeURIComponent(file)}`)
}

function sourceOf(target: EventTarget | null): string | null {
  for (let el = target as VueElement | null; el; el = el.parentElement) {
    const file = el.__vnode?.ctx?.type.__file
    if (file) return file
  }
  return null
}

/** Alt+click on anything opens the component it comes from. */
export function useAltClickToOpen(): void {
  // pointerdown rather than click: disabled buttons don't get clicks.
  const onPointerDown = (event: PointerEvent) => {
    const file = event.altKey && sourceOf(event.target)
    if (file) openInEditor(file)
  }
  const onClick = (event: MouseEvent) => {
    if (!event.altKey) return
    event.preventDefault()
    event.stopPropagation()
  }
  onMounted(() => {
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('click', onClick, true)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('pointerdown', onPointerDown, true)
    window.removeEventListener('click', onClick, true)
  })
}
