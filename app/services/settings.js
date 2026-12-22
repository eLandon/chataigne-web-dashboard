import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { computed } from '@ember/object';


// Display options. Each one can be set two ways:
// - from the menu: kept by the browser (localStorage) for the next visits;
// - from the URL (?layout=false...): for this page only, never stored, and
//   it wins over the menu's choice.
// hideMenu is the exception: never stored, so kiosk mode comes from the URL.
const STORED = {
    layout: { key: "displayLayout", def: true },
    scaleLayout: { key: "scaleLayout", def: true },
    hideList: { key: "hideList", def: false },
    fullscreen: { key: "fullscreen", def: false },
    fit: { key: "fit", def: "items" },
    poll: { key: "poll", def: 1000 },
    containers: { key: "containers", def: "responsive" }
};

export default class SettingsService extends Service {
    @tracked prefs = {};        // the menu's choices (stored)
    @tracked url = {};          // the URL's choices (this page only)
    @tracked hideMenuChoice = false;
    @tracked menuOpen = false;
    @tracked viewWidth = 1920;
    @tracked viewHeight = 1080;    
    @tracked dashboardScale = 1;
    @tracked appName = "Chataigne";
    @tracked appVersion = ""
    @tracked osName = ""

    @tracked tabBgColor = [0.18, 0.18, 0.18, 1];
    @tracked tabBgColorSelected = [0.49, 0.7, 0.34, 1];
    @tracked tabTextColor = [0.82, 0.82, 0.82, 1];
    @tracked tabTextColorSelected = [0, 0, 0, 1];
    @tracked tabBorderColor = [0, 0, 0, 0];
    @tracked tabBorderColorSelected = [0, 0, 0, 0];
    @tracked tabBorderWidth = 0;
    @tracked tabBorderWidthSelected = 0;

    @tracked password = ""
    @tracked passwordEntered = ""

    init() {
        super.init(...arguments);
        let prefs = {};
        for (const [name, o] of Object.entries(STORED)) prefs[name] = this.readStored(o.key, o.def);
        this.prefs = prefs;
    }

    // value shown: the URL's if given, else the menu's
    option(name) {
        if (this.url[name] !== undefined) return this.url[name];
        if (name == "hideMenu") return this.hideMenuChoice;
        return this.prefs[name];
    }

    // { option: true } for each option the URL sets
    get urlSet() {
        let r = {};
        for (const k of Object.keys(this.url)) r[k] = true;
        return r;
    }

    isFromUrl(name) {
        return this.url[name] !== undefined;
    }

    // from the URL: undefined removes the override
    setUrlOption(name, value) {
        let url = Object.assign({}, this.url);
        if (value === undefined) delete url[name]; else url[name] = value;
        this.url = url;
    }

    // from the menu: stored, and the URL's override for it is dropped
    setMenuOption(name, value) {
        this.setUrlOption(name, undefined);
        if (name == "hideMenu") { this.hideMenuChoice = value; return; }
        this.prefs = Object.assign({}, this.prefs, { [name]: value });
        localStorage.setItem(STORED[name].key, typeof value == "boolean" ? (value ? 1 : 0) : value);
    }

    readStored(key, def) {
        let value = localStorage.getItem(key);
        if (value == null) return def;
        if (typeof def == "boolean") return value == 1;
        if (typeof def == "number") { let n = parseInt(value); return isNaN(n) ? def : n; }
        return value;
    }

    get displayLayout() { return this.option("layout"); }
    get scaleLayout() { return this.option("scaleLayout"); }
    get hideList() { return this.option("hideList"); }
    get hideMenu() { return this.option("hideMenu"); }
    get fullscreen() { return this.option("fullscreen"); }
    get fit() { return this.option("fit"); }
    get fitCanvas() { return this.fit == "canvas"; }
    // ms between re-reads of items inside groups; 0 = off
    get pollInterval() { return this.option("poll"); }
    // container items: "responsive" (fill the item) or "native" (Chataigne)
    get containerMode() { return this.option("containers"); }

    @computed('tabBgColor', 'tabBgColor.0')
    get tabBgColorRgba() {
        return this.transformToRgba('tabBgColor');
    }

    @computed('tabBgColorSelected', 'tabBgColorSelected.0')
    get tabBgColorSelectedRgba() {
        return this.transformToRgba('tabBgColorSelected');
    }

    @computed('tabTextColor')
    get tabTextColorRgba() {
        return this.transformToRgba('tabTextColor');
    }

    @computed('tabTextColorSelected')
    get tabTextColorSelectedRgba() {
        return this.transformToRgba('tabTextColorSelected');
    }
            
    @computed('tabBorderColor')
    get tabBorderColorRgba() {
        return this.transformToRgba('tabBorderColor');
    }
                
    @computed('tabBorderColorSelected')
    get tabBorderColorSelectedRgba() {
        return this.transformToRgba('tabBorderColorSelected');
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

    get unlocked() {
        return this.password == this.passwordEntered;
    }
}
