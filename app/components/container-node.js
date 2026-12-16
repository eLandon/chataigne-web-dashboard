import Component from '@glimmer/component';
import { action } from '@ember/object';
import { htmlSafe } from '@ember/template';
import { inject as service } from '@ember/service';

// One row of a container item: a sub-container (collapsible) or a parameter.
export default class ContainerNodeComponent extends Component {
  @service('chataigne-websocket') socket

  get isReadOnly() {
    return this.args.readOnly || this.args.node.readOnly;
  }

  get fgColor() {
    return this.isReadOnly ? "var(--cwd-feedback-fill)" : "var(--cwd-active)";
  }

  get colorStyle() {
    return htmlSafe("background: " + this.args.node.colorHex);
  }

  sendValue(value) {
    if (this.isReadOnly) return;
    this.socket.sendFeedback(this.args.node.controlAddress, value);
  }

  @action toggle() {
    this.args.node.expanded = !this.args.node.expanded;
  }

  @action trigger() {
    this.sendValue(true);
  }

  @action toggleBool() {
    this.sendValue(!this.args.node.value);
  }

  @action selectOption(event) {
    this.args.node.value = event.target.value;
    this.sendValue(event.target.value);
  }

  @action input(value) {
    if (this.args.node.isInteger) value = Math.round(value);
    this.args.node.value = value;
  }

  @action send() {
    this.sendValue(this.args.node.value);
  }

  @action change(event) {
    let node = this.args.node;
    let value = event.target.value;
    if (node.isNumber) {
      value = parseFloat(value);
      if (isNaN(value)) return;
    }
    node.value = value;
    this.sendValue(value);
  }

  @action noop() {}
}
