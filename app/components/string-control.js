import ControlComponent from './control';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import fitText from '../utils/fit-text';
import { cssFontSize } from '../utils/chataigne-ui';

// JUCE's default font height, used by StringParameterUI without Text Size
const DEFAULT_FONT_HEIGHT = 14;

export default class StringControlComponent extends ControlComponent {
  @tracked editing = false

  get showDisplay() {
    return this.settings.displayLayout && !this.editing;
  }

  @action
  startEditing() {
    if (this.args.control.readOnly) return;
    this.editing = true;
  }

  @action
  stopEditing() {
    this.editing = false;
  }

  @action
  fit(element) {
    // LookAndFeel::drawLabel: as many lines as the font height allows
    let control = this.args.control;
    let fontHeight = (control.textSize > 0) ? control.textSize : DEFAULT_FONT_HEIGHT;
    let maxLines = Math.max(1, Math.floor((control.height - 4) / fontHeight));
    fitText(element, maxLines, !control.showLabel);
  }

  @action
  input(event) {
    const control = this.args.control;
    control.value = event.target.value;
  }

  @action
  update() {
    const control = this.args.control;
    this.socket.sendFeedback(control.controlAddress, control.value);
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
