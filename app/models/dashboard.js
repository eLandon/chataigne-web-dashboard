import Model, { attr, hasMany } from '@ember-data/model';
import { sort } from '@ember/object/computed';
import { computed } from '@ember/object';
import { inject as service } from '@ember/service';

export default class DashboardModel extends Model {
    @service('url') urlService
    @service('settings') settings
    @service('router') router

    @attr('string') name

    // Canvas Size sent by Chataigne (sent even when it is not enabled)
    @attr('number') canvasWidth
    @attr('number') canvasHeight
    // visible items' bounding box: [width, height, originX, originY]
    @attr() itemsBox

    // The page is fitted to the items by default; with fit=canvas in the
    // URL, the Canvas Size is the frame, as in Chataigne.
    get fitItems() {
        return !this.settings.fitCanvas && Array.isArray(this.itemsBox);
    }

    get width() {
        return this.fitItems ? this.itemsBox[0] : this.canvasWidth;
    }

    get height() {
        return this.fitItems ? this.itemsBox[1] : this.canvasHeight;
    }

    // where Chataigne's (0, 0) falls in the layout
    get originX() {
        return this.fitItems ? this.itemsBox[2] : this.canvasWidth / 2;
    }

    get originY() {
        return this.fitItems ? this.itemsBox[3] : this.canvasHeight / 2;
    }

    @attr() bgColor
    @attr('string') bgImage;
    @attr('number') bgImageAlpha;
    @attr('number') bgImageScale;
    @attr('number') bgImageWidth;
    @attr('number') bgImageHeight;

    @attr('string') password
    @attr('string') passwordEntered
    @attr('boolean') unlockOnce
    
    @hasMany('control', { polymorphic: true }) controls

    controlSorting = ['positionY', 'positionX']
    @sort('controls', 'controlSorting') sortedControls

    get controlAddress() {
        return "/dashboard/" + this.id;
    }

    get itemControlAddress() {
        return this.controlAddress;
    }

    get unlocked() {
        return this.password == this.passwordEntered;
    }

    get bgSrc() {
        let url = this.urlService.imageSrc(this.bgImage)+ "&" + (new Date()).getTime();

        let image = new Image();
        image.src = url;
        let self = this;

        image.onload = function() {
            self.bgImageWidth = image.width;
            self.bgImageHeight = image.height;
        }

        return url;
    }

        
    @computed('bgColor')
    get bgColorRgba() {
        return this.transformToRgba('bgColor');
    }

    transformToRgba(parameterName) {
        let color = this[parameterName];

        if (color) {
            const red = parseInt(this[parameterName][0] * 255);
            const green = parseInt(this[parameterName][1] * 255);
            const blue = parseInt(this[parameterName][2] * 255);
            const alpha = this[parameterName][3];
    
            return 'rgba(' + red + ',' + green + ',' + blue + ',' + alpha +  ')';
        }

        return 'none';
    }

    @computed('router.currentURL')
    get isActive() {
        return this.router.isActive("dashboard", this.id);
    }
      
    get activeStyle() {
        let bgColor = (!this.isActive) ? this.settings.tabBgColorRgba : this.settings.tabBgColorSelectedRgba;
        let textColor = (!this.isActive) ? this.settings.tabTextColorRgba : this.settings.tabTextColorSelectedRgba;
        let borderColor = (!this.isActive) ? this.settings.tabBorderColorRgba : this.settings.tabBorderColorSelectedRgba;
        let borderWidth = (!this.isActive) ? this.settings.tabBorderWidth : this.settings.tabBorderWidthSelected;

        let styles = {
            background: bgColor,
            color: textColor,
            borderColor: borderColor,
            padding: (10-borderWidth/2) + "px",
            borderWidth: borderWidth/2 + "px",
        };
        
        return styles;
    }
}
