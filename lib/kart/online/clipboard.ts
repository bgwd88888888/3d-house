export async function copyInvitation(href: string) {
  // A phone opening a private HTTP address commonly has no Clipboard API.
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(href);
      return true;
    } catch { /* Fall back to a selection inside the active dialog. */ }
  }
  const field = document.createElement("textarea");
  field.value = href;
  field.readOnly = true;
  field.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text";
  const focused = document.activeElement;
  (document.querySelector("dialog[open]") ?? document.body).append(field);
  try {
    field.select();
    field.setSelectionRange(0, href.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  }
}
