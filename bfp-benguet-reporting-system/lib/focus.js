// Ref callback that moves keyboard focus to an element when it appears: a dialog's main
// button, or the first field of a form step. Used instead of the autoFocus attribute so focus
// is moved deliberately, only for elements that open in response to the user.
export function focusOnMount(element) {
  element?.focus();
}
