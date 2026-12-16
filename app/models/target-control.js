import { attr } from '@ember-data/model';
import Control from './control';

// TargetParameter: the value is the control address of the target.
// Chataigne sends neither the target's nice names nor its type, so the
// label is built from the address, like TargetParameterUI::updateLabel.
export default class TargetControlModel extends Control {
    @attr("string") value
    @attr("boolean") showFullAddress
    @attr("boolean") showParentName
    @attr("number") parentLabelLevel

    get hasTarget() {
        return typeof this.value == "string" && this.value.length > 0;
    }

    // [parent, ..., target] names shown, from the address
    get steps() {
        if (!this.hasTarget) return [];
        let parts = this.value.split("/").filter((p) => p.length > 0);
        if (parts.length == 0) return [];

        let name = parts.pop();
        // Chataigne defaults: parent names shown, 3 levels; the loop of
        // updateLabel shows up to level + 1 parents for a controllable
        let showParents = (this.showParentName === undefined || this.showParentName === null) ? true : this.showParentName;
        let level = (this.parentLabelLevel > 0) ? this.parentLabelLevel : 3;
        let parents = showParents ? parts.slice(-(level + 1)) : [];

        return [...parents, name];
    }

    get labelText() {
        if (!this.hasTarget) return "[Click to select an element]";
        if (this.showFullAddress) return this.value;
        return this.steps.join(" > ");
    }
}
