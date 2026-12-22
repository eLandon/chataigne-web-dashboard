import { attr } from '@ember-data/model';
import { tracked } from '@glimmer/tracking';
import Control from './control';

// One parameter, trigger or sub-container of a container item.
export class ContainerNode {
    @tracked value
    @tracked expanded = true

    constructor(data, depth) {
        this.name = data.name;
        this.id = data.id;
        this.type = data.type;
        this.controlAddress = data.controlAddress;
        this.readOnly = !!data.readOnly;
        this.value = data.value;
        this.minVal = data.minVal;
        this.maxVal = data.maxVal;
        this.depth = depth;
        this.options = (data.options || []).map(o => o.key);
        this.children = [];

        if (data.children) {
            this.children = Object.keys(data.children).map(k => new ContainerNode(data.children[k], depth + 1));
        }
    }

    get isContainer() { return this.type == "container"; }
    // the first child goes with the title, so a title never ends a column
    get firstChild() { return this.children[0]; }
    get otherChildren() { return this.children.slice(1); }
    get isTrigger() { return this.type == "Trigger"; }
    get isBoolean() { return this.type == "Boolean"; }
    get isEnum() { return this.type == "Enum"; }
    get isColor() { return this.type == "Color"; }
    get isNumber() { return this.type == "Float" || this.type == "Integer"; }
    get isInteger() { return this.type == "Integer"; }
    get hasRange() { return this.isNumber && this.minVal != undefined && this.maxVal != undefined; }
    get isText() { return !this.isContainer && !this.isTrigger && !this.isBoolean && !this.isEnum && !this.isColor && !this.isNumber; }

    get displayValue() {
        let v = this.value;
        if (Array.isArray(v)) return v.map(x => (typeof x === "number") ? +x.toFixed(3) : x).join(", ");
        if (typeof v === "number") return this.isInteger ? String(v) : String(+v.toFixed(3));
        return (v == undefined) ? "" : String(v);
    }

    get colorHex() {
        let v = this.value;
        if (!Array.isArray(v)) return "#000000";
        return "#" + v.slice(0, 3).map(c => {
            let h = Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16);
            return (h.length == 1) ? "0" + h : h;
        }).join("");
    }

    find(address) {
        if (this.controlAddress == address) return this;
        for (let c of this.children) {
            let f = c.find(address);
            if (f) return f;
        }
        return null;
    }
}

// Dashboard item showing a whole container (module, custom variables...),
// like Chataigne's inspector.
export default class ContainerControlModel extends Control {
    @attr() container

    _root = null
    _rootSource = null

    get root() {
        if (!this.container) return null;
        if (this._rootSource !== this.container) {
            this._root = new ContainerNode(this.container, 0);
            this._rootSource = this.container;
        }
        return this._root;
    }

    // live value from Chataigne (feedback without a "type" field)
    updateChild(address, value) {
        let root = this.root;
        let node = root ? root.find(address) : null;
        if (node) node.value = value;
        return !!node;
    }
}
