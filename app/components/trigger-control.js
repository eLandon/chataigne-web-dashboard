import ControlComponent from './control';
import { action } from '@ember/object';
import { cssFontSize, autoButtonFontHeight } from '../utils/chataigne-ui';
import fitText from '../utils/fit-text';

export default class TriggerControlComponent extends ControlComponent {  
  @action
  update(value, event) {
    const control = this.args.control;

    if (!control.readOnly) {
      this.socket.sendFeedback(control.controlAddress, true);
    }

    event = (event) ? event : value;
    event.preventDefault();
    // control.save();
  }

  @action
  fit(element) {
    // TriggerButtonUI: centred text on one line
    fitText(element, 1);
  }

  // TriggerButtonUI: Text Size when set, else auto size from
  // min(height, width).
  get fontSize() {
    let control = this.args.control;
    if (!this.settings.displayLayout) return "14px";
    if (control.textSize) return cssFontSize(control.textSize);
    return cssFontSize(autoButtonFontHeight(control.width, control.height));
  }

  get customizeStyles() {
    let control = this.args.control;
    let color;

    if (control.triggered) {
      color = (control.readOnly) ? "var(--cwd-feedback)" : "var(--cwd-highlight)";
    } else {
      color = (control.bgColor) ? control.bgColorRgba : "var(--cwd-button-color)";
    }

    let styles = {
      fontSize: this.fontSize,
      "--button-color": color,
      ...((control.textColor) && { "--button-text": control.textColorRgba }),
      ...((control.textColor) && { mixBlendMode: "normal" }),
    };

    return styles;
  }

  get customImageStyles() {
    let control = this.args.control;

    if (control.customImage) {
      return {
        backgroundImage: 'url(' + control.imageSrc + ') !important',
        backgroundSize: '100% 100%',
        border: 'none',
        backgroundColor: 'unset !important',
        // Keep Saturation: image stays in colour when idle
        ...((!control.triggered && !control.keepSaturation) && { filter: 'grayscale(100%)' }),
      }
    } else {
      return {}
    }
  }
}
