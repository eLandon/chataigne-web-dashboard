// Rendering rules taken from Chataigne 1.10.5 (juce_organicui), so the web
// page draws items like Chataigne's own dashboard editor.

// JUCE gives a font size as the full line height (ascent + descent), CSS as
// the em size: for a common sans-serif font, a line is about 1.12 em.
export const JUCE_TO_CSS_FONT = 0.89;

export function cssFontSize(juceHeight) {
  return Math.max(1, Math.round(juceHeight * JUCE_TO_CSS_FONT * 10) / 10) + 'px';
}

// BoolButtonToggleUI / TriggerButtonUI: the text area is reduced by 2 px on
// each side, then size = jlimit(10, 40, min(h - 4, w) - 16).
export function autoButtonFontHeight(width, height) {
  const w = width - 4;
  const h = height - 4;
  return Math.min(40, Math.max(10, Math.min(h - 4, w) - 16));
}

// Enum bar TextButton: font = min(15, button height * 0.6); the item's
// Text Size is ignored.
export function enumBarFontHeight(buttonHeight) {
  return Math.min(15, buttonHeight * 0.6);
}
