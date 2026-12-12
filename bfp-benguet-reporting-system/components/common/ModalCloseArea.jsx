'use client';

// Fills a dialog's backdrop with a real button, so clicking outside the dialog panel closes it.
// Render it as the backdrop's first child and give the panel `relative` so it sits on top:
// clicks inside the panel then never reach this button, and no element needs a click handler
// it can't support from the keyboard. Keyboard users close dialogs with Escape (useEscapeKey)
// or the dialog's own Close button, so this button is left out of the Tab order.
export default function ModalCloseArea({ onClose, label = 'Close dialog' }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      onClick={() => onClose?.()}
      className="absolute inset-0 h-full w-full cursor-default"
    />
  );
}
