import Controller from '@ember/controller';
import { inject as service } from '@ember/service';
import { inject as controller} from '@ember/controller';
import { tracked } from '@glimmer/tracking';
import { computed } from '@ember/object';
import { action } from '@ember/object';

export default class ApplicationController extends Controller {
    queryParams = ['disableMenu', 'disableList', 'fit', 'layout', 'scale', 'fullscreen', 'poll']
    @tracked disableMenu = false
    @tracked disableList = false

    // fit=canvas: the Canvas Size is the frame (default: the visible items)
    get fit() {
        return this.settings.fit;
    }

    set fit(value) {
        this.settings.fit = value || "";
    }

    // poll=<ms>: how often items inside groups are re-read (0: never)
    get poll() {
        return this.pollParam || "";
    }

    set poll(value) {
        this.pollParam = value || "";
        let ms = parseInt(value);
        if (!isNaN(ms) && ms >= 0) this.settings.pollInterval = (ms > 0 && ms < 200) ? 200 : ms;
    }

    // layout=true|false and scale=true|false: same as the menu's Layout and
    // Scale Layout, for this page only (the menu's choice, kept by the
    // browser, is not changed)
    get layout() {
        return this.settings.layoutParam;
    }

    set layout(value) {
        this.settings.layoutParam = value || "";
        if (value == "true" || value == "false") this.settings.displayLayout = (value == "true");
    }

    get scale() {
        return this.settings.scaleParam;
    }

    set scale(value) {
        this.settings.scaleParam = value || "";
        if (value == "true" || value == "false") this.settings.scaleLayout = (value == "true");
    }

    // fullscreen=true: browsers only allow full screen after a user action,
    // so the page goes full screen on the first touch or click
    get fullscreen() {
        return this.settings.fullscreenParam;
    }

    set fullscreen(value) {
        this.settings.fullscreenParam = value || "";
        if (value == "true" && !this.fullscreenArmed) {
            this.fullscreenArmed = true;
            let enter = () => {
                if (!this.fullscreenService.isEnabled) {
                    this.fullscreenService.enable();
                    this.onResize();
                }
            };
            document.addEventListener("pointerdown", enter, { once: true, capture: true });
        }
    }

    @service('chataigne-websocket') socket
    @service('settings') settings
    @service('fullscreen') fullscreenService
    @controller('dashboard') dashboardController
    @tracked loaded = false

    init() {
        super.init();
        // this.socket.init();
    }

    get isConnected() {
        return this.socket.isConnected;
    }

    get disableMenuComputed() {
        return this.disableMenu || this.settings.hideMenu;
    }

    get disableListComputed() {
        return this.disableList || this.settings.hideList;
    }

    @action
    toggleDisplayLayout(e) {
        this.settings.toggleDisplayLayout();
        e.stopPropagation();
    } 

    @action
    toggleScaleLayout(e) {
        this.settings.toggleScaleLayout();
        e.stopPropagation();
    } 

    @action
    toggleFullscreen(e) {
        this.fullscreenService.toggle();
        this.onResize();

        e.stopPropagation();
    } 

    @action
    toggleHideList(e) {
        this.settings.toggleHideList();
        e.stopPropagation();
    }

    @action
    toggleHideMenu(e) {
        this.settings.toggleHideMenu();
        e.stopPropagation();
    }

    @action
    onResize(element) {
        this.settings.viewWidth = document.documentElement.clientWidth;
        this.settings.viewHeight = document.documentElement.clientHeight;

        let selectedDashboard = this.dashboardController.model;

        if (selectedDashboard) {
            let scaleWidth = this.settings.viewWidth / (selectedDashboard.width);
            let scaleHeight = (this.settings.viewHeight) / (selectedDashboard.height);
    
            let scale = (scaleWidth > scaleHeight) ? scaleHeight : scaleWidth;
            this.settings.dashboardScale = scale;
        }
    }

    @action
    removePreload() {
        let self = this;

        setTimeout(function() {
            self.loaded = true;
        }, 1000);
    }

    @action
    hideMenu() {
        this.settings.menuOpen = false;
    }

    @action
    openMenu() {
        this.settings.menuOpen = true;
    }

    @computed("settings.dashboardScale", "settings.scaleLayout", "settings.displayLayout", "settings.viewWidth", "settings.viewHeight")
    get scaleStyle() {
        if (this.settings.displayLayout) {
            let scale = this.settings.dashboardScale;

            if (this.settings.scaleLayout) {
                return {
                    transformOrigin: 'top left',
                    transform: 'scale(' + scale + ')'
                }
            } else {
                return {}
            }
        } else {
            return {}
        }
    }
}
