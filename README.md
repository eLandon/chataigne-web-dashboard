# Chataigne Web Dashboard

This project is a web dashboard for [Chataigne](http://benjamin.kuperberg.fr/chataigne).
It's a Ember.js based javascript client that connects to the Chataigne dashboard websocket. 

## Rendering and theming

The dashboard follows Chataigne's own rendering rules (juce_organicui) for the
data Chataigne already sends:

* Enum bars: Background, Foreground (selected option) and Text colours; Text
  Size when set (Chataigne 1.10.5 ignores it), else min(15, height x 0.6).
* Boolean buttons: Foreground Color when on; Text Size when set
  (Chataigne 1.10.5 ignores it), else auto size from min(height, width); up to
  3 lines.
* Triggers: Text Size when set, else auto size; highlight colour when
  triggered; Keep Saturation honoured for images.
* Long labels are squeezed horizontally (down to 70 %) before an ellipsis, like
  `drawFittedText`.
* Opaque Background, Custom description (tooltip), Read Only (theme colour
  instead of a hard-coded blue), and live updates of these settings.
* Each item carries `data-name="<item short name>"` for CSS targeting.

**Theme**: `public/theme.css` (copied as is to `dist/theme.css`) is loaded after
the main stylesheet and can be edited without rebuilding. It overrides the
`--cwd-*` variables declared at the top of `app/styles/app.scss`. Item settings
made in Chataigne still take precedence.

**Page frame**: Chataigne sends its Canvas Size even when it is not enabled,
and does not say whether it is. By default the page is fitted to the visible
items; add `fit=canvas` to the URL (e.g. `#/Main?fit=canvas`) to use the
Canvas Size as the frame, as in Chataigne.

**URL options** (after the dashboard name, e.g. `#/Main?disableMenu=true&fit=canvas`):

| Option | Effect |
| --- | --- |
| `disableList=true` | hides the dashboard tabs |
| `disableMenu=true` | hides the menu button |
| `fit=canvas` | Canvas Size as the frame (default: the visible items) |
| `layout=false` | list view instead of Chataigne's layout (menu: Layout) |
| `scale=false` | layout at its native size, not scaled to the window (menu: Scale Layout) |
| `fullscreen=true` | full screen on the first touch or click (browsers need a user action) |
| `poll=<ms>` | re-read interval for items inside groups (default 1000, `poll=0` turns it off) |

`layout` and `scale` apply to that page only; the menu's choice, kept by the
browser, is unchanged.

**Items inside groups (workaround)**: Chataigne 1.10.5 sends value feedback
only for a dashboard's top-level items; a group does not relay its items'
feedback. To keep grouped items live, the web dashboard re-reads `/data` every
second, only when some parameter is shown inside a group and nowhere at top
level, and updates those items. Remove this re-read (`scheduleGroupRefresh` in
`app/services/chataigne-websocket.js`) and go back to direct feedback once
Chataigne relays group feedback.

**Deployment**: Chataigne serves a `dashboard` folder placed next to the
`.noisette` file first, before the one in the Documents folder.

**Build**: Ember 3.20 builds with Node 16 and `JOBS=1 npm run build` (newer
Node versions fail).

## How to use this with Chataigne
* Copy the "dist" folder into your Chataigne Document folder (on Windows: %USERPROFILE%\Documents\Chataigne)
* Rename the "dist" folder to "dashboard". 
* Start Chataigne
* Enable the Dashboard Server in the Chataigne "Project Settings"
* Create a Dashboard and add some parameters to it (right-click "Send to Dashboard"). 
* Open a browser and navigate to "http://localhost:9999"


## Contributing and Building on your own

### Prerequisites

You will need the following things properly installed on your computer.

* [Git](https://git-scm.com/)
* [Node.js](https://nodejs.org/) (with npm)
* [Ember CLI](https://ember-cli.com/)
* [Google Chrome](https://google.com/chrome/)

### Installation

* `git clone <repository-url>` this repository
* `cd chataigne-web-dashboard`
* `npm install`

### Running / Development

* `ember serve`
* Visit your app at [http://localhost:4200](http://localhost:4200).
* The dev server expects that the chataigne web socket is running on port 9999.

### Building

* `ember build` (development)
* `ember build --environment production` (production)


