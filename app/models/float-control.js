import Model, { attr, belongsTo } from '@ember-data/model';
import Control from './control';

export default class FloatControlModel extends Control {
    @attr("number") value
    @attr("number") minVal
    @attr("number") maxVal
    
    get isVertical() {
        return this.style == 1;  
    }

    get isRotarySlider() {
        return this.style == 5;
    }

    // Style "Default": Chataigne uses the parameter's own default UI
    // (FloatParameter::UIType: 1 slider, 2 stepper, 3 label, 4 time).
    get usesDefaultTextUI() {
        return this.style == -1 && (this.defaultUI == 2 || this.defaultUI == 3);
    }

    // Text (2) and Time (3) styles, or a Default style whose parameter UI is a
    // stepper, label or time: Chataigne shows a value label, not a slider.
    get isTextUI() {
        return this.style == 2 || this.style == 3 || (this.style == -1 && (this.defaultUI == 2 || this.defaultUI == 3 || this.defaultUI == 4));
    }

    get hasRange() {
        if (this.style == 2 || this.usesDefaultTextUI) return false;
        return (this.maxVal != undefined && this.minVal != undefined) && (this.maxVal != 2147483648 && this.minVal != -2147483648);
    }

    get colorValue() {
        if (this.style != 10 && this.style != 11) return "rgba(0,0,0,0)";

        let selectedKey = null;

        for (const [k, v] of Object.entries(this.colorMap)) {
            if (k <= this.value) selectedKey = k;
        }

        let c = this.colorMap[selectedKey];

        if (c) return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + c[3]/255 + ")";
        // ColorStatusUI: black at 40 % when no colour matches the value
        return "rgba(0,0,0,0.4)";
    }
}
