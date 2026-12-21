import Component from '@glimmer/component';
import { inject as service } from '@ember/service';
import { cssFontSize } from '../utils/chataigne-ui';
import { action } from '@ember/object';
import shrinkLabel from '../utils/shrink-label';

export default class ControlContainerComponent extends Component {
  @service('settings') settings

  get width() {
    return (this.args.control.isVertical) ? this.args.control.height : this.args.control.width;
  }

  get height() {
    return (this.args.control.isVertical) ? this.args.control.width : this.args.control.height;
  }

  get transform() {
    return (this.args.control.isVertical) ? 'rotate(-90deg)' : 'none';
  }

  get transformOrigin() {
    let halfHeight = this.width / 2;
    return halfHeight + 'px ' + halfHeight + 'px'; 
  }

  get positionStyles() {
    if (this.settings.displayLayout) {
      return {
        width: this.width + 'px',
        height: this.height + 'px',
        top: this.args.control.positionY + 'px',
        left: this.args.control.positionX + 'px',
        transform: this.transform,
        transformOrigin: this.transformOrigin
      }
    } else {
      return {}
    }
  }
  
  get customizeStyles() {
    let control = this.args.control;
    let styles = {
      ...((control.bgColor && !this.args.noBackground) && { background: control.bgColorRgba }),
      ...((control.textColor) && { color: control.textColorRgba }),
      ...((control.textColor) && { mixBlendMode: "normal" }),
      ...((control.borderColorEnabled) && { borderColor: control.borderColorRgba }),
      ...((control.borderColorEnabled) && { borderWidth: parseInt(control.borderWidth /2) + "px" }),
      ...((control.borderColorEnabled) && { borderStyle: "solid" }),
      ...((control.isVisible == false) && { display: "none"}), 
      cursor: (control.readOnly) ? "not-allowed" : ""
    };

    return styles;
  }
    
  get fontStyles() {
    let control = this.args.control;
    let h = control.height;
    let textColor;
    let fontSize;

    if (control.textColor) {
      textColor = control.textColorRgba;
    } else if (control.readOnly) {
      textColor = "var(--cwd-readonly-text)";
    }

    if (!this.settings.displayLayout) {
      fontSize = 12;
    } else if (control.textSize) {
      fontSize = cssFontSize(control.textSize);
    } else {
      if (h < 25) fontSize = 9;
      else fontSize = 14;
    }

    let styles = {
      fontSize: (typeof fontSize === "number") ? fontSize + "px" : fontSize,
      ...((control.textColor || control.readOnly) && { color: textColor }),
    };

    return styles;
  }

  // Chataigne's Custom description, shown as a tooltip
  get tooltip() {
    let d = this.args.control.customDescription;
    return (d && String(d).length > 0) ? d : undefined;
  }

  // Opaque Background unchecked in Chataigne: transparent background
  // (only sent by recent versions, hence the strict test)
  get isTransparent() {
    return this.args.control.opaqueBackground === false;
  }

  @action
  fitLabel(element) {
    if (this.settings.displayLayout) shrinkLabel(element);
  }

  get showLabel() {
    return this.args.showLabel || !this.settings.displayLayout;
  }
}
