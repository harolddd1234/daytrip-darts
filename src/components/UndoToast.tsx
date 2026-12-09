export interface ToastState {
  key: number
  message: string
  onUndo: () => void
}

interface Props {
  toast: ToastState | null
  /** 画面下の固定要素の高さ（px）。その上に出す */
  bottomOffset: number
  onClose: () => void
}

export function UndoToast({ toast, bottomOffset, onClose }: Props) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-30 flex justify-center px-3"
      style={{ bottom: `calc(${bottomOffset + 8}px + env(safe-area-inset-bottom))` }}
    >
      {toast && (
        <div
          key={toast.key}
          className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl bg-slate-800 py-2 pr-2 pl-4 text-white shadow-lg"
        >
          <span className="flex-1 text-sm">{toast.message}</span>
          <button
            type="button"
            onClick={() => {
              toast.onUndo()
              onClose()
            }}
            className="min-h-11 rounded-lg px-3 text-sm font-bold text-amber-300"
          >
            元に戻す
          </button>
        </div>
      )}
    </div>
  )
}
