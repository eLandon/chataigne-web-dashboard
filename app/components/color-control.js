import ControlComponent from './control';
import { action } from '@ember/object';

export default class ColorControlComponent extends ControlComponent {
  @action
  input(channel, event) {
    const control = this.args.control;
    if (channel == "red") {
      control.red = this.channelValue(event.target.value, control.red);
    } else if (channel == "green") {
      control.green = this.channelValue(event.target.value, control.green);
    } else if (channel == "blue") {
      control.blue = this.channelValue(event.target.value, control.blue);
    }  else if (channel == "alpha") {
      control.alpha = this.channelValue(event.target.value, control.alpha);
    } else {
      event = channel;
      const hex = event.target.value;
      const rgb = this.hexToRGB(hex);

      control.red = rgb.red;
      control.green = rgb.green;
      control.blue = rgb.blue;
    }
  }
  
  // a channel typed in the fields, 0 to 1 (the old value if not a number)
  channelValue(text, old) {
    let v = parseFloat(text);
    if (isNaN(v)) return old;
    return Math.min(1, Math.max(0, v));
  }

  get swatchStyle() {
    return { background: this.args.control.rgba };
  }

  @action
  update(event) {
    const control = this.args.control;

    this.socket.sendFeedback(control.controlAddress, [control.red, control.green, control.blue, control.alpha]);
    // control.save();
  }

  get roundedRed() {
    const rounded = Number.parseFloat(this.args.control.red).toFixed(3);
    return parseFloat(rounded);
  }

  get roundedBlue() {
      const rounded = Number.parseFloat(this.args.control.blue).toFixed(3);
      return parseFloat(rounded);
  }

  get roundedGreen() {
      const rounded = Number.parseFloat(this.args.control.green).toFixed(3);
      return parseFloat(rounded);
  }

  get roundedAlpha() {
      const rounded = Number.parseFloat(this.args.control.alpha).toFixed(3);
      return parseFloat(rounded);
  }

  hexToRGB(h) {
    let r = 0, g = 0, b = 0;

    // 3 digits
    if (h.length == 4) {
      r = "0x" + h[1] + h[1];
      g = "0x" + h[2] + h[2];
      b = "0x" + h[3] + h[3];
  
    // 6 digits
    } else if (h.length == 7) {
      r = "0x" + h[1] + h[2];
      g = "0x" + h[3] + h[4];
      b = "0x" + h[5] + h[6];
    }
    
    r = r / 255;
    g = g / 255;
    b = b / 255;

    return { 
      "red": r, 
      "green": g,
      "blue": b
    };
  }
  
}
