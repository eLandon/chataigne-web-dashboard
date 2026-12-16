import ControlComponent from './control';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';

export default class CanvasPoint2dComponent extends ControlComponent {
    @tracked editing = false
    @tracked editingElement
    @tracked startDiffX = 0
    @tracked startDiffY = 0
    @tracked popoverVisible = false
    @tracked xAxisLocked = false
    @tracked YAxisLocked = false
    lastTap = 0
    
    get pointX () {
        return Math.min(Math.max(this.rawPointX, 0), Math.max(0, this.width - 12));
    }

    get pointY () {
        return Math.min(Math.max(this.rawPointY, 0), Math.max(0, this.height - 12));
    }

    get rawPointX () {
        if (this.args.invertX) {
            return this.remapValue(this.args.value, this.minX, this.maxX, this.width-12, 0); 
        } else {
            return this.remapValue(this.args.value, this.minX, this.maxX, 0, this.width-12); 
        }
    }    

    get rawPointY () {
        if (this.args.invertY) {
            return this.remapValue(this.args.value2, this.minY, this.maxY, 0, this.height-12); 
        } else {
            return this.remapValue(this.args.value2, this.minY, this.maxY, this.height-12, 0); 
        }
    }

    get crosshairX() {
        return this.pointX + 4.5;
    }

    get crosshairY() {
        return this.pointY - 5.5;
    }
    
    get roundedX() {
        let rounded = Number.parseFloat(this.args.value).toFixed(4);
        return rounded;
    }

    get roundedX2() {
        let rounded = Number.parseFloat(this.args.value).toFixed(4);
        return parseFloat(rounded);
    }
    
    get roundedY() {
        let rounded = Number.parseFloat(this.args.value2).toFixed(4);
        return rounded;
    }
        
    get roundedY2() {
        let rounded = Number.parseFloat(this.args.value2).toFixed(4);
        return parseFloat(rounded);
    }

    get width() {
        let borderWidth = this.args.borderWidth;
        let borderEnabled = this.args.borderEnabled;
        let width;
        
        if (this.settings.displayLayout) {
            if (this.rangeXIsBigger || this.args.stretchMode) {
                width = this.args.width;
            } else {
                if (this.rangeX == this.rangeY) {
                    if (this.args.height > this.args.width) {
                        width = this.height;
                    } else {
                        width = this.args.height / this.rangeY * this.rangeX;
                    }
                } else {
                    width = this.args.height / this.rangeY * this.rangeX;
                }
            }
        } else {
            width = 300;
        }

        return (borderEnabled) ? width - this.args.borderWidth : width;
    }

    get height() {
        let borderWidth = this.args.borderWidth;
        let borderEnabled = this.args.borderEnabled;
        let height;

        if (this.settings.displayLayout) {
            if ((this.rangeYIsBigger) || this.args.stretchMode) {
                height = this.args.height;
            } else {
                if (this.rangeX == this.rangeY) {
                    if (this.args.width > this.args.height) {
                        height = this.width;
                    } else {
                        height = this.args.width / this.rangeX * this.rangeY;
                    }
                } else {
                    height = this.args.width / this.rangeX * this.rangeY;
                }
            }
        } else {
            height = 300;
        }

        return (borderEnabled) ? height - this.args.borderWidth : height;
    }

    @action
    updateEditing(value, event) {
        if (event.type.includes("touch")) {
            if (!this.popoverVisible) {
                event.preventDefault(); // stop click delay
            }
            
            if (value) { // emulate dblclick
                var delta = Date.now() - this.lastTap;

                if (delta < 200) {
                    this.showPopover();
                }

                this.lastTap = Date.now();
            }
        }

        this.editing = value;
        this.editingElement = event.srcElement;

        if (value && !this.args.readOnly) {
            let srcElement = this.editingElement;

            let valueX = this.calculateX(event, srcElement);
            this.startDiffX = this.args.value - valueX;

            let valueY = this.calculateY(event, srcElement);
            this.startDiffY = this.args.value2 - valueY;
        }

        if (!value) {
            this.args.onFinishEditing();
        }
    }
    
    @action
    disableEditing() {
        this.editing = false;
        this.args.onFinishEditing();
        this.xAxisLocked = false;
        this.yAxisLocked = false;
    }

    @action
    updatePosition(event) {
        if (!this.args.readOnly) {
            let pageX = event.pageX;
            let pageY = event.pageY;
            let srcElement = event.srcElement;

            let valueX = this.calculateX(pageX, srcElement);
            let relValueX = valueX + this.startDiffX;

            let valueY = this.calculateY(pageY, srcElement);
            let relValueY = valueY + this.startDiffY;

            this.args.onInput(relValueX);
            this.args.onInput2(relValueY);
        }
    }

    calculateX(event, srcElement) {
        let pageX = (event.type.includes("touch")) ? event.targetTouches[0].pageX : event.pageX;

        if (!srcElement.classList.contains("canvas")) {
            srcElement = srcElement.parentElement;
        }

        let offsetLeft = srcElement.getBoundingClientRect().left + window.scrollX;
        let elementWidth = srcElement.getBoundingClientRect().width;

        let clickX = pageX - offsetLeft;    

        if (this.args.invertX) {
            return this.remapValue(clickX, 0, elementWidth, this.maxX, this.minX); 
        } else {
            return this.remapValue(clickX, 0, elementWidth, this.minX, this.maxX); 
        }    
    } 

    calculateY(event, srcElement) {
        let pageY = (event.type.includes("touch")) ? event.targetTouches[0].pageY : event.pageY;

        if (!srcElement.classList.contains("canvas")) {
            srcElement = srcElement.parentElement;
        }

        let offsetTop = srcElement.getBoundingClientRect().top + window.scrollY;
        let elementHeight = srcElement.getBoundingClientRect().height;

        let clickY = pageY - offsetTop;    
        
        if (this.args.invertY) {
            return this.remapValue(clickY, elementHeight, 0, this.maxY, this.minY); 
        } else {
            return this.remapValue(clickY, elementHeight, 0, this.minY, this.maxY); 
        }
    }

    @action 
    input(event) {
        if (this.args.onInput && !this.args.readOnly) {
            if (this.value < this.minX) {
                this.value = this.minX;
            } else if (this.value > this.maxX) {
                this.value = this.maxX;
            }

            this.args.onInput(this.value);
        }

        if (this.args.onInput2 && !this.args.readOnly) {
            if (this.value2 < this.minY) {
                this.value2 = this.minY;
            } else if (this.value2 > this.maxY) {
                this.value2 = this.maxY;
            }

            this.args.onInput2(this.value2);
        }
    }

    @action
    update(event) {
        if (this.args.onUpdate && !this.args.readOnly) {
            if (this.value < this.minX) {
                this.value = this.minX;
            } else if (this.value > this.maxX) {
                this.value = this.maxX;
            }

            if (this.value2 < this.minY) {
                this.value2 = this.minY;
            } else if (this.value2 > this.maxY) {
                this.value2 = this.maxY;
            }
            this.args.onUpdate(this.value, this.value);
        }
    }

    @action
    showPopover(event) {
        if (!this.args.readOnly) {
            this.popoverVisible = true;
        }
    }

    @action
    hidePopover(event) {
        this.popoverVisible = false;
    }

    @action
    clickPopover(event) {
        event.stopPropagation();
    }
    
    @action
    moveListener(event) {
        if (this.editing && !this.args.readOnly && !this.popoverVisible) {
            let srcElement = this.editingElement;

            let valueX = this.calculateX(event, srcElement)
            let relValueX = valueX + this.startDiffX;

            if (!this.xAxisLocked) this.args.onInput(relValueX);

            let valueY = this.calculateY(event, srcElement)
            let relValueY = valueY + this.startDiffY;
            
            if (!this.YAxisLocked) this.args.onInput2(relValueY);

            this.update();
        }
    }

    @action
    leaveListener(event) {
        this.editing = false;
    }
  
    @action
    registerListener(element) {
        let options = { "passive": true };

        document.addEventListener('mousemove', this.moveListener, options);
        element.addEventListener('touchmove', this.moveListener, options);
        document.addEventListener('mouseup', this.disableEditing, options);
        window.addEventListener('focus', this.disableEditing, options);
        document.addEventListener('click', this.hidePopover, options);
        document.addEventListener('keydown', this.keyListener, options);
        document.addEventListener('keyup', this.keyListener, options);
    }
  
    @action
    unregisterListener(element) {
        let options = { "passive": true };

        document.removeEventListener('movemove', this.moveListener, options);
        element.removeEventListener('touchmove', this.moveListener, options);
        document.removeEventListener('mouseup', this.disableEditing, options)
        window.removeEventListener('focus', this.disableEditing, options);
        document.removeEventListener('click', this.hidePopover, options);
        document.removeEventListener('keydown', this.keyListener, options);
        document.removeEventListener('keyup', this.keyListener, options);
    }

    get containerStyles() {
        let styles = {
            width: this.width + "px",
            height: this.height + "px",
            marginTop: this.args.marginTop + "px",
            background: this.args.bgColor,
            borderColor: this.args.borderColor,
        };
        
        return styles;
    }

    get pointStyles() {
        let styles = {
            left: this.pointX + "px",
            top: this.pointY + "px",
            background: this.args.fgColor
        }

        return styles;
    }

    get crosshairXStyles() {
        let styles = {
            top: this.crosshairY + "px"
        }

        return styles;
    }

    get crosshairYStyles() {
        let styles = {
            left: this.crosshairX + "px"
        }

        return styles;
    }

    // Without a range, use the same default bounds as Chataigne's dashboard
    // item (DashboardParameterItem::updateRangeOptions).
    bounds(min, max) {
        let lowSet = min !== undefined && min !== null && min > -2147483648;
        let highSet = max !== undefined && max !== null && max < 2147483647;
        let low = lowSet ? min : (highSet ? Math.min(0, max - 1) : 0);
        let high = highSet ? max : Math.max(1, low + 1);
        return [low, high];
    }

    get minX() { return this.bounds(this.args.min, this.args.max)[0]; }
    get maxX() { return this.bounds(this.args.min, this.args.max)[1]; }
    get minY() { return this.bounds(this.args.min2, this.args.max2)[0]; }
    get maxY() { return this.bounds(this.args.min2, this.args.max2)[1]; }

    get rangeX() {
        return this.maxX - this.minX;
    }

    get rangeY() {
        return this.maxY - this.minY;
    }

    get rangeXIsBigger() {
        return this.rangeX > this.rangeY;
    } 
    
    get rangeYIsBigger() {
        return this.rangeY > this.rangeX;
    } 

    @action
    setValue(event) {
        var value = parseFloat(event.srcElement.value);

        if (this.args.onInput && !this.args.readOnly) {
            if (value < this.minX) {
                value = this.minX;
            } else if (value > this.maxX) {
                value = this.maxX;
            }
        
            this.args.onInput(value);
            this.args.onUpdate(value);
        }
    }

    @action
    setValue2(event) {
        var value = parseFloat(event.srcElement.value);

        if (this.args.onInput2 && !this.args.readOnly) {
            if (value < this.minY) {
                value = this.minY;
            } else if (value > this.maxY) {
                value = this.maxY;
            }
        
            this.args.onInput2(value);
            this.args.onUpdate();
        }
    }

    @action
    keyListener(event) {
        if (event.type == "keydown") {
            if (event.shiftKey) {
                this.YAxisLocked = true;
            } else if (event.altKey) {
                this.xAxisLocked = true;
            }
        } else if (event.type == "keyup") {
            if (event.key == "Shift") {
                this.YAxisLocked = false;
            } else if (event.key == "Alt") {
                this.xAxisLocked = false;
            }
        }
    }

    remapValue (value, in_min, in_max, out_min, out_max) {
        return (value - in_min) * (out_max - out_min) / (in_max - in_min) + out_min;
    }
}
