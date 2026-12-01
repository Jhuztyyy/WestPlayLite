import { lite } from '../state/liteWords'
import { type MenuItem, openMenu } from './liteMenu'

/** The "⋯" button of a card or a row: the same menu as its right click, from the button's own corner. */
export function MoreButton({ items, title }: { items: () => MenuItem[]; title?: string }) {
  return (
    <button
      type="button"
      className="lite-more"
      aria-label={lite.moreOptions}
      onClick={(event) => {
        event.stopPropagation()
        const box = event.currentTarget.getBoundingClientRect()
        openMenu(box.left, box.bottom + 6, items(), title ?? null)
      }}
    >
      ⋯
    </button>
  )
}
