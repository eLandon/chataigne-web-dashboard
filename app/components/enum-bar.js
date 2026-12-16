import Component from '@glimmer/component';
import { action } from '@ember/object';
import { cssFontSize, enumBarFontHeight } from '../utils/chataigne-ui';
import fitText from '../utils/fit-text';

// Enum bar (styles 20 and 21), drawn like EnumParameterButtonBarUI:
// - unselected option: background = Background Color, text = Text Color;
// - selected option: background = Foreground Color (else highlight, or
//   feedback when read-only), text = Background Color;
// - Text Size is ignored: font = min(15, button height x 0.6).
// Colours not set in Chataigne come from the theme variables.
export default class EnumBarComponent extends Component {

    @action
    setValue(value, event) {
        if (this.args.control.readOnly) return;
        this.args.control.value = value;
        this.args.onUpdate(value);
    }

    @action
    fit(element) {
        fitText(element, 1);
    }

    get optionCount() {
        let options = this.args.control.options;
        return (options && options.length) ? options.length : 1;
    }

    get optionStyles() {
        let styles = {
            width: (this.args.control.isVerticalEnumBar) ? "100%" : this.optionSize,
            height: (this.args.control.isVerticalEnumBar) ? this.optionSize : "100%"
        };
        
        return styles;
    }
    
    get optionSize() {
        return (100 / this.optionCount) + "%";
    }

    get optionWidth() {
        let c = this.args.control;
        return (c.isVerticalEnumBar) ? c.width : c.width / this.optionCount;
    }

    get buttonHeight() {
        let c = this.args.control;
        return (c.isVerticalEnumBar) ? c.height / this.optionCount : c.height;
    }

    get fontSize() {
        // Chataigne 1.10.5 ignores Text Size here; the web honours it when set.
        let textSize = this.args.control.textSize;
        if (textSize > 0) return cssFontSize(textSize);
        return cssFontSize(enumBarFontHeight(this.buttonHeight));
    }

    get colorStyles() {
        let c = this.args.control;
        let styles = { fontSize: this.fontSize };

        if (c.bgColor) styles['--enum-bg'] = c.bgColorRgba;
        if (c.fgColor) styles['--enum-fg'] = c.fgColorRgba;
        if (c.textColor) styles['--enum-text'] = c.textColorRgba;

        return styles;
    }
}
