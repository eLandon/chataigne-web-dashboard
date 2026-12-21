// Fits a text into its container like JUCE's Graphics::drawFittedText:
// 1. if maxLines > 1, wrap at spaces (up to maxLines lines), shrinking the
//    font if the lines do not fit in height;
// 2. on one line, squeeze horizontally down to 70 %;
// 3. as a last resort, an ellipsis.
// Used with {{did-insert}} / {{did-update}} (@ember/render-modifiers).
const MIN_SCALE = 0.7;

function fit(element, maxLines) {
  if (!element) return;
  const parent = element.parentElement;
  if (!parent) return;

  const style = element.style;
  style.transform = '';
  style.whiteSpace = 'nowrap';
  style.display = 'inline-block';
  style.maxWidth = 'none';
  style.overflow = 'visible';
  style.textOverflow = 'clip';
  style.webkitLineClamp = '';
  style.webkitBoxOrient = '';
  style.marginLeft = '';
  style.marginRight = '';
  style.transformOrigin = 'center';
  style.verticalAlign = 'middle';
  style.fontSize = '';

  const cs = getComputedStyle(parent);
  const available = parent.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
  const natural = element.scrollWidth;
  // line breaks in the text are kept when several lines are allowed
  const hasBreak = maxLines > 1 && /\n/.test(element.textContent.trim());
  if (available <= 0 || (natural <= available && !hasBreak)) return;

  // several lines allowed: JUCE first wraps at spaces, and shrinks the
  // font if the lines do not fit in height
  if (maxLines > 1 && /\s/.test(element.textContent.trim())) {
    style.whiteSpace = 'pre-wrap';
    style.display = '-webkit-box';
    style.webkitBoxOrient = 'vertical';
    style.webkitLineClamp = String(maxLines);
    style.maxWidth = available + 'px';
    style.overflow = 'hidden';

    const availableHeight = parent.clientHeight - parseFloat(cs.paddingTop || 0) - parseFloat(cs.paddingBottom || 0);
    if (availableHeight > 0 && element.scrollHeight > availableHeight) {
      const size = parseFloat(getComputedStyle(element).fontSize);
      style.fontSize = Math.max(8, size * availableHeight / element.scrollHeight) + 'px';
    }

    // a word wider than the area: squeeze it too
    if (element.scrollWidth > available) {
      const s = Math.max(MIN_SCALE, available / element.scrollWidth);
      style.maxWidth = (available / s) + 'px';
      style.transform = 'scaleX(' + s.toFixed(3) + ')';
      center(element, available);
    }
    return;
  }

  const scale = available / natural;
  if (scale >= MIN_SCALE) {
    style.transform = 'scaleX(' + scale.toFixed(3) + ')';
    center(element, available);
    return;
  }

  // single line: maximum squeeze, then ellipsis
  style.maxWidth = (available / MIN_SCALE) + 'px';
  style.overflow = 'hidden';
  style.textOverflow = 'ellipsis';
  style.transform = 'scaleX(' + MIN_SCALE + ')';
  center(element, available);
}

// The squeeze (transform) does not change the layout width: negative
// margins centre the text in its area again.
function center(element, available) {
  if (element.dataset.fitAlign === 'left') {
    // left-justified text: squeeze from the left edge
    element.style.transformOrigin = 'left center';
    element.style.marginRight = (available - element.offsetWidth) + 'px';
    return;
  }
  const offset = (available - element.offsetWidth) / 2;
  element.style.marginLeft = offset + 'px';
  element.style.marginRight = offset + 'px';
}

// alignLeft: for left-justified text (squeeze from the left edge).
export default function fitText(element, maxLines = 1, alignLeft = false) {
  if (!element) return;
  if (alignLeft) element.dataset.fitAlign = 'left';
  else delete element.dataset.fitAlign;
  fit(element, maxLines);
  // system fonts may finish loading after the first render
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => fit(element, maxLines));
  }
}
