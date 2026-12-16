import ControlComponent from './control';
import { cssFontSize } from '../utils/chataigne-ui';

export default class TargetControlComponent extends ControlComponent {
  // Chataigne shows step buttons (80 px each) when the target can be edited,
  // and a plain label when it is read-only, empty or shown as a full address
  get showSteps() {
    let control = this.args.control;
    return control.hasTarget && !control.readOnly && !control.showFullAddress;
  }

  get stepLabels() {
    let steps = this.args.control.steps;
    return steps.map((s, i) => (i < steps.length - 1) ? s + " >" : s);
  }

  get fontStyles() {
    let control = this.args.control;
    return { fontSize: cssFontSize((control.textSize > 0) ? control.textSize : 14) };
  }
}
