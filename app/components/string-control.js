import ControlComponent from './control';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import fitText from '../utils/fit-text';
import { cssFontSize } from '../utils/chataigne-ui';

// JUCE's default font height, used by StringParameterUI without Text Size
const DEFAULT_FONT_HEIGHT = 14;
// below this height the label stays left of the value (one line of text)
const LABEL_ABOVE_MIN_HEIGHT = 2 * DEFAULT_FONT_HEIGHT + 20;

export default class StringControlComponent extends ControlComponent {
  @tracked editing = false

  get layout() {
    return this.settings.displayLayout;
  }

  get showDisplay() {
    return this.layout && !this.editing;
  }

  // outside the layout (list view), the container shows the label as before
  get containerLabel() {
    return !this.layout && this.args.control.showLabel;
  }

  get inlineLabel() {
    return this.layout && this.args.control.showLabel;
  }

  get fontHeight() {
    let c = this.args.control;
    return (c.textSize > 0) ? c.textSize : DEFAULT_FONT_HEIGHT;
  }

  // the label goes above when the item is tall enough for several lines
  get labelAbove() {
    return this.args.control.height >= LABEL_ABOVE_MIN_HEIGHT;
  }

  // a text that can hold several lines is edited in a text area
  get multiline() {
    return this.valueHeight >= 2 * this.fontHeight + 4;
  }

  get valueHeight() {
    let h = this.args.control.height;
    if (this.inlineLabel && this.labelAbove) h -= this.labelHeight;
    return h;
  }

  get labelHeight() {
    return Math.round(this.fontHeight * 1.4) + 4;
  }

  // Chataigne centres the value next to a label, top-left without it
  get centred() {
    return this.inlineLabel && !this.labelAbove;
  }

  get labelStyle() {
    let c = this.args.control;
    let styles = { ...((c.textSize > 0) && { fontSize: cssFontSize(c.textSize) }) };
    if (this.labelAbove) {
      styles.height = this.labelHeight + 'px';
    } else {
      // StringParameterUI: label width = text width + 10, at most width - 60
      styles.maxWidth = Math.max(20, c.width - 60) + 'px';
    }
    return styles;
  }

  @action
  fitLabel(element) {
    fitText(element, 1, true);
  }

  @action
  fit(element) {
    // LookAndFeel::drawLabel: as many lines as the font height allows
    let maxLines = Math.max(1, Math.floor((this.valueHeight - 4) / this.fontHeight));
    fitText(element, maxLines, !this.centred);
  }

  @action
  startEditing() {
    if (this.args.control.readOnly) return;
    this.editing = true;
    // no update from Chataigne (or the group re-read) while typing
    this.args.control.isEditing = true;
  }

  @action
  focusEditor(element) {
    element.focus();
    if (element.setSelectionRange) element.setSelectionRange(element.value.length, element.value.length);
  }

  @action
  keydown(event) {
    if (event.key == 'Escape') {
      event.target.value = this.args.control.value;
      event.target.blur();
    } else if (event.key == 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.target.blur();
    }
  }

  // validates on Enter or when the field is left; sent only if changed
  @action
  commit(event) {
    let control = this.args.control;
    let value = event.target.value;
    control.isEditing = false;
    this.editing = false;
    if (value !== control.value) {
      control.value = value;
      this.socket.sendFeedback(control.controlAddress, value);
    }
  }

  get customizeStyles() {
    let control = this.args.control;
    let styles = {
      ...((control.bgColor) && { background: control.bgColorRgba }),
      ...((control.textColor) && { color: control.textColorRgba }),
      ...((control.textSize > 0) && { fontSize: cssFontSize(control.textSize) }),
    };

    return styles;
  }
}
