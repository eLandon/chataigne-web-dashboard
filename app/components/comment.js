import Component from '@glimmer/component';
import { inject as service } from '@ember/service';
import { cssFontSize } from '../utils/chataigne-ui';

export default class CommentComponent extends Component {
    @service('settings') settings

    get positionStyles() {
        if (this.settings.displayLayout) {
            return {
                left: this.args.control.positionX + 'px',
                top: this.args.control.positionY + 'px'
            }
        } else {
            return {}
        }
    }

    get colorStyles() {
        return {
            color: this.color,
            // Chataigne's comment size is a JUCE font height
            fontSize: cssFontSize(this.args.control.size),
            ...((this.args.control.backgroundAlpha > 0) && { background: this.backgroundColor }),
            ...((this.args.control.isVisible == false) && { display: "none"}), 
        }
    }

    // DashboardCommentItemUI: background = text colour darker(), with the
    // "Background Alpha" opacity
    get backgroundColor() {
        let c = this.args.control.color || [1, 1, 1, 1];
        let r = Math.round(c[0] * 127.5);
        let g = Math.round(c[1] * 127.5);
        let b = Math.round(c[2] * 127.5);

        return 'rgba(' + r + ',' + g + ',' + b + ',' + this.args.control.backgroundAlpha + ')';
    }

    get color() {
        let c = this.args.control.color;
        let r = c[0] * 255;
        let g = c[1] * 255;
        let b = c[2] * 255;

        return 'rgba(' + r + ',' + g + ',' + b + ',' + c[3] + ')';
    }
}
