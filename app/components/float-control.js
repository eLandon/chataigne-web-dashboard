import ControlComponent from './control';
import { action } from '@ember/object';
import { formatTime, parseTime } from '../utils/time';
import shrinkLabel from '../utils/shrink-label';

export default class FloatControlComponent extends ControlComponent {
  get roundedValue() {
    let rounded = Number.parseFloat(this.args.control.value).toFixed(3);
    return parseFloat(rounded);
  }

  @action
  input(type, event) {
    const control = this.args.control;
    event = (event) ? event : type; 
    
    if (type == "time" || control.isTime) {
      let result = parseTime(event.target.value);
      if (isNaN(result)) return;
      if (control.modelName == "integer-control") result = Math.round(result);
      control.value = result;
    } else {
      event = type;

      if (control.modelName == "integer-control") {
        control.value = Math.round(event.target.value);
      } else {
        control.value = event.target.value;
      }
    }
  }

  @action 
  setValue(value) {
    super.setValue(value);
    this.args.control.isEditing = true;
  }

  @action
  update(type, event) {
    const control = this.args.control;

    if (control.value < control.minVal) {
      control.value = control.minVal;
    } else if (control.value > control.maxVal) {
      control.value = control.maxVal;
    }

    this.socket.sendFeedback(control.controlAddress, control.value);
    // control.save();
  }

  @action
  increment() {
    const control = this.args.control;

    if (control.value == parseInt(control.value)) {
      control.value = control.value + 1;
    } else {
      control.value = Math.ceil(control.value);
    }

    this.update();
  }

  @action
  decrement() {
    const control = this.args.control;

    if (control.value == parseInt(control.value)) {
      control.value = control.value - 1;
    } else {
      control.value = Math.floor(control.value);
    }

    this.update();
  }
  
  get time() {
    return formatTime(this.args.control.value);
  }

  @action
  fitLabel(element) {
    shrinkLabel(element);
  }

  get customizeStyles() {
    let control = this.args.control;
    let styles = {
      ...((control.bgColor) && { background: control.bgColorRgba }),
      ...((control.textColor) && { color: control.textColorRgba }),
    };

    return styles;
  }

  get fgColorRgba() {
    if (this.args.control.fgColor) return this.args.control.fgColorRgba;
    if (this.args.control.readOnly) return "var(--cwd-feedback-fill)";
    return "var(--cwd-active)";
  }

  get bgColorRgba() {
      if (this.args.control.bgColor) return this.args.control.bgColorRgba;
      return "var(--cwd-control-background)";
  }

  get showLabel() {
    if (!this.settings.displayLayout) return true;
    if (!this.args.control.showLabel) return false;
    return (this.args.control.isColorIndicator && !this.args.control.isRotarySlider);
  }

  get hasRange() {
    return this.args.control.minVal != undefined && this.args.control.maxVal != undefined;
  }
}
