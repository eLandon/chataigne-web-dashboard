import ControlComponent from './control';
import { action } from '@ember/object';
import { cssFontSize, autoButtonFontHeight } from '../utils/chataigne-ui';
import fitText from '../utils/fit-text';

export default class BooleanControlComponent extends ControlComponent {  
  valueOnStart = false;

  @action
  input(event) {
  }

  @action
  update(value, event) {
    const control = this.args.control;
    event = (event) ? event : value;

    if (!control.readOnly) {
      if(event.type == "mousedown" || event.type == "touchstart") {
        this.valueOnStart = !control.value;
        this.socket.sendFeedback(control.controlAddress, this.valueOnStart);
      } else if (control.momentaryMode && (event.type == "mouseup" || event.type == "touchend")) {
        this.socket.sendFeedback(control.controlAddress, !this.valueOnStart);
      }
    }

    event.preventDefault();
  }

  get showLabel() {
    return this.args.control.showLabel && ! this.args.control.buttonUI;
  }


  get borderWidth() {
    let width = this.args.control.borderWidth;
    return (width) ? width/2 : 0;
  }

  get sizeStyles() {
    if (this.settings.displayLayout) {
      let height = this.args.control.height - this.borderWidth*2;
      let width = this.args.control.width - this.borderWidth*2;
      width = (height > width) ? width : height;

      return {
        width: width + 'px',
        height: height + 'px',
        ...((this.args.control.showLabel) && { right: '0px' })
      }
    } else {
      return {}
    }
  }

  get customImageStyles() {
    let control = this.args.control;

    if (control.customImage) {
      return {
        backgroundImage: 'url(' + control.imageSrc + ') !important',
        backgroundSize: '100% 100% !important',
        backgroundRepeat: 'no-repeat',
        border: 'none',
        backgroundColor: 'unset !important',
        ...((!control.value) && { filter: 'grayscale(100%)' }),
      }
    } else {
      return {}
    }
  }
  
  @action
  fit(element) {
    // BoolButtonToggleUI: centred text, up to 3 lines
    fitText(element, 3);
  }

  // Boolean button text size: Chataigne ignores Text Size and
  // derives the size from min(height, width).
  get buttonFontSize() {
    let control = this.args.control;
    if (!this.settings.displayLayout) return "14px";
    // Chataigne 1.10.5 ignores Text Size here; the web honours it when set.
    if (control.textSize > 0) return cssFontSize(control.textSize);
    return cssFontSize(autoButtonFontHeight(control.width, control.height));
  }

  get customizeStyles() {
    let control = this.args.control;

    if (control.buttonUI) {
      // BoolButtonToggleUI: on = Foreground Color (else highlight, or
      // feedback when read-only); off = Background Color (else grey).
      let color;
      if (control.value) {
        if (control.readOnly) color = "var(--cwd-feedback)";
        else color = control.fgColor ? control.fgColorRgba : "var(--cwd-highlight)";
      } else {
        color = control.bgColor ? control.bgColorRgba : "var(--cwd-button-color)";
      }

      return {
        fontSize: this.buttonFontSize,
        "--button-color": color,
        ...((control.textColor) && { "--button-text": control.textColorRgba }),
      };
    }

    // checkbox / colour indicator
    let h = control.height;
    let fontSize = (control.textSize) ? cssFontSize(control.textSize) : ((h < 25) ? "9px" : "14px");

    return {
      fontSize: fontSize,
      ...((control.bgColor) && { background: control.bgColorRgba }),
      ...((control.textColor) && { color: control.textColorRgba }),
    };
  }
}
