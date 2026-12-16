import ControlComponent from './control';

// File parameter: shows the file name, or the image itself when the file is
// an image (served by Chataigne at /fileData).
export default class FileControlComponent extends ControlComponent {
  get customizeStyles() {
    let control = this.args.control;
    return {
      ...((control.bgColor) && { background: control.bgColorRgba }),
      ...((control.textColor) && { color: control.textColorRgba }),
    };
  }
}
