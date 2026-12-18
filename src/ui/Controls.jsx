import { useLayoutEffect, useRef } from 'react'
import { ArrowRight, CookingPot, CupSoda, EggFried, Store, X } from 'lucide-react'

export function Heading({ children, as: Tag = 'h1' }) {
  return <Tag className="hand-title">{children}</Tag>
}
export function Action({ children, onClick, disabled = false, type = 'button' }) {
  return (
    <button type={type} disabled={disabled} className="action" onClick={onClick}>
      {children}
      <ArrowRight size={21} />
    </button>
  )
}
export function MealIcon({ cook }) {
  return (
    <span className={'picture ' + (cook ? 'pot' : 'stall')} aria-hidden="true">
      {cook ? (
        <>
          <CookingPot />
          <EggFried />
        </>
      ) : (
        <>
          <Store />
          <CupSoda />
        </>
      )}
    </span>
  )
}
export function Dialog({ title, en, onClose, children }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
    >
      <div className="dialog-content">
        <div className="row">
          <h2 id="modal-title">{title}</h2>
          <button className="icon" aria-label={en ? 'Close' : 'Tutup'} onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
