import Controller from '@ember/controller';
import { inject as service } from '@ember/service';
import { inject as controller} from '@ember/controller';
import { tracked } from '@glimmer/tracking';
import { set } from '@ember/object';
import { action } from '@ember/object';

export default class ApplicationController extends Controller {
    // URL options: same names as the menu's options, for this page only
    // (see services/settings.js). disableMenu, disableList and scale are
    // older names, still accepted.
    // (hideMenu is read into hideMenuParam: hideMenu is the menu's close action)
    queryParams = ['layout', 'scaleLayout', 'fullscreen', 'hideList', { hideMenuParam: 'hideMenu' },
        'fit', 'poll', 'containers', 'disableMenu', 'disableList', 'scale']
    urlValues = {}

    urlParam(param) {
        return this.urlValues[param] || "";
    }

    // param: the URL's name; option: the setting; parse: text -> value or undefined
    setUrlParam(param, option, value, parse) {
        this.urlValues[param] = value || "";
        let v = (value === null || value === undefined || value === "") ? undefined : parse(String(value));
        this.settings.setUrlOption(option, v);
    }

    get layout() { return this.urlParam('layout'); }
    set layout(v) { this.setUrlParam('layout', 'layout', v, parseBool); }
    get scaleLayout() { return this.urlParam('scaleLayout'); }
    set scaleLayout(v) { this.setUrlParam('scaleLayout', 'scaleLayout', v, parseBool); }
    get scale() { return this.urlParam('scale'); }
    set scale(v) { this.setUrlParam('scale', 'scaleLayout', v, parseBool); }
    get hideList() { return this.urlParam('hideList'); }
    set hideList(v) { this.setUrlParam('hideList', 'hideList', v, parseBool); }
    get disableList() { return this.urlParam('disableList'); }
    set disableList(v) { this.setUrlParam('disableList', 'hideList', v, parseBool); }
    get hideMenuParam() { return this.urlParam('hideMenuParam'); }
    set hideMenuParam(v) { this.setUrlParam('hideMenuParam', 'hideMenu', v, parseBool); }
    get disableMenu() { return this.urlParam('disableMenu'); }
    set disableMenu(v) { this.setUrlParam('disableMenu', 'hideMenu', v, parseBool); }
    // fit=canvas: the Canvas Size is the frame; fit=items: the visible items
    get fit() { return this.urlParam('fit'); }
    set fit(v) { this.setUrlParam('fit', 'fit', v, t => (t == "canvas" || t == "items") ? t : undefined); }
    // containers=native|responsive: how container items are laid out
    get containers() { return this.urlParam('containers'); }
    set containers(v) { this.setUrlParam('containers', 'containers', v, t => (t == "native" || t == "responsive") ? t : undefined); }
    // poll=<ms>: how often items inside groups are re-read (0: never)
    get poll() { return this.urlParam('poll'); }
    set poll(v) { this.setUrlParam('poll', 'poll', v, parsePoll); }

    // fullscreen=true: browsers only allow full screen after a user action,
    // so the page goes full screen on the first touch or click
    get fullscreen() { return this.urlParam('fullscreen'); }
    set fullscreen(v) {
        this.setUrlParam('fullscreen', 'fullscreen', v, parseBool);
        this.armFullscreen();
    }

    // keeps the menu button at the top left of what is seen, through page
    // scrolling and two-finger zoom
    followVisualViewport() {
        let vv = window.visualViewport;
        if (!vv) return;
        let root = document.documentElement.style;
        let update = () => {
            // the button is anchored to the right edge of the page's viewport
            let right = vv.offsetLeft + vv.width - document.documentElement.clientWidth;
            root.setProperty('--vv-x', right + 'px');
            root.setProperty('--vv-y', vv.offsetTop + 'px');
            root.setProperty('--vv-s', String(1 / vv.scale));
        };
        vv.addEventListener('resize', update);
        vv.addEventListener('scroll', update);
        update();
    }

    armFullscreen() {
        if (!this.settings.fullscreen || this.fullscreenArmed) return;
        this.fullscreenArmed = true;
        let enter = () => {
            this.fullscreenArmed = false;
            if (this.settings.fullscreen && !this.fullscreenService.isEnabled) {
                this.fullscreenService.enable();
                this.onResize();
            }
        };
        document.addEventListener("pointerdown", enter, { once: true, capture: true });
    }

    @service('chataigne-websocket') socket
    @service('settings') settings
    @service('fullscreen') fullscreenService
    @controller('dashboard') dashboardController
    @tracked loaded = false

    init() {
        super.init(...arguments);
        // a stored Fullscreen choice: full screen again on the first touch
        this.armFullscreen();
        this.followVisualViewport();
        // leaving full screen (Esc) forgets the menu's Fullscreen choice
        document.addEventListener("fullscreenchange", () => {
            if (!document.fullscreenElement && this.settings.prefs.fullscreen && !this.settings.isFromUrl('fullscreen')) {
                this.settings.setMenuOption('fullscreen', false);
            }
        });
    }

    get isConnected() {
        return this.socket.isConnected;
    }

    get disableMenuComputed() {
        return this.settings.hideMenu;
    }

    get disableListComputed() {
        return this.settings.hideList;
    }

    // a menu click stores the choice and drops the URL's override
    menuSet(option, value, params) {
        this.settings.setMenuOption(option, value);
        for (const p of params) if (this.urlParam(p)) set(this, p, "");
    }

    get pollChoices() {
        let current = this.settings.pollInterval;
        return [0, 500, 1000, 2000, 5000].map(ms => ({
            ms, label: ms == 0 ? "Off" : (ms / 1000) + " s", selected: ms == current
        }));
    }

    @action
    setPoll(e) {
        this.menuSet('poll', parseInt(e.target.value), ['poll']);
    }

    @action
    stop(e) {
        e.stopPropagation();
    }

    @action
    toggleContainers(e) {
        this.menuSet('containers', this.settings.containerMode == "native" ? "responsive" : "native", ['containers']);
        e.stopPropagation();
    }

    @action
    toggleFit(e) {
        this.menuSet('fit', this.settings.fitCanvas ? "items" : "canvas", ['fit']);
        this.onResize();
        e.stopPropagation();
    }

    @action
    toggleDisplayLayout(e) {
        this.menuSet('layout', !this.settings.displayLayout, ['layout']);
        e.stopPropagation();
    } 

    @action
    toggleScaleLayout(e) {
        this.menuSet('scaleLayout', !this.settings.scaleLayout, ['scaleLayout', 'scale']);
        e.stopPropagation();
    } 

    @action
    toggleFullscreen(e) {
        let on = !this.fullscreenService.isEnabled;
        this.fullscreenService.toggle();
        this.menuSet('fullscreen', on, ['fullscreen']);
        this.onResize();

        e.stopPropagation();
    } 

    @action
    toggleHideList(e) {
        this.menuSet('hideList', !this.settings.hideList, ['hideList', 'disableList']);
        e.stopPropagation();
    }

    @action
    toggleHideMenu(e) {
        this.menuSet('hideMenu', !this.settings.hideMenu, ['hideMenuParam', 'disableMenu']);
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

    get isScaled() {
        return this.settings.displayLayout && this.settings.scaleLayout;
    }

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

function parseBool(t) {
    if (t == "true" || t == "1") return true;
    if (t == "false" || t == "0") return false;
    return undefined;
}

function parsePoll(t) {
    let ms = parseInt(t);
    if (isNaN(ms) || ms < 0) return undefined;
    return (ms > 0 && ms < 200) ? 200 : ms;
}
