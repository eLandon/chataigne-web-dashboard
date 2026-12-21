// A label wider than its area: the font is reduced down to 75 % before the
// text is cut (with "..." by the CSS). The full label stays in a tooltip.
const MIN_SCALE = 0.75;

export default function shrinkLabel(element) {
  if (!element) return;
  // back to the size set by the item (Text Size), before any reduction
  if (element.dataset.shrunk) element.style.fontSize = element.dataset.baseFont || '';
  delete element.dataset.shrunk;
  element.title = element.textContent.trim();
  const area = element.parentElement || element;
  const cs = getComputedStyle(area);
  const available = Math.min(element.clientWidth || Infinity,
    area.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0));
  const natural = element.scrollWidth;
  if (!(available > 0) || natural <= available) return;
  const size = parseFloat(getComputedStyle(element).fontSize);
  const scale = Math.max(MIN_SCALE, available / natural);
  element.dataset.baseFont = element.style.fontSize;
  element.dataset.shrunk = '1';
  element.style.fontSize = (size * scale).toFixed(2) + 'px';
}
