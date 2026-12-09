export const NAV_HEIGHT = 60

interface Props {
  active: 'darts' | 'mylist'
  onDarts: () => void
  onMyList: () => void
}

export function BottomNav({ active, onDarts, onMyList }: Props) {
  const item = (on: boolean) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${on ? 'text-teal-700' : 'text-slate-500'}`
  return (
    <nav
      className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white"
      aria-label="メインメニュー"
    >
      <div className="mx-auto flex max-w-md" style={{ height: NAV_HEIGHT }}>
        <button type="button" className={item(active === 'darts')} aria-current={active === 'darts' ? 'page' : undefined} onClick={onDarts}>
          <span aria-hidden className="text-xl">🎯</span>
          ダーツ
        </button>
        <button type="button" className={item(active === 'mylist')} aria-current={active === 'mylist' ? 'page' : undefined} onClick={onMyList}>
          <span aria-hidden className="text-xl">📋</span>
          マイリスト
        </button>
      </div>
    </nav>
  )
}
