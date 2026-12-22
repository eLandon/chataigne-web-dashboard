import ControlComponent from './control';

const TITLE_HEIGHT = 1.4;   // title row, in rows
// Native mode: Chataigne's inspector rows
const NATIVE_ROW = 18;
const NATIVE_FONT = 12;
// Responsive mode defaults, overridden by theme.css (--cc-row-min,
// --cc-row-max, --cc-column-min)
const DEFAULTS = { rowMin: 28, rowMax: 44, columnMin: 220 };

function countRows(nodes) {
  let n = 0;
  (nodes || []).forEach((node) => {
    n += 1;
    if (node.isContainer && node.expanded) n += countRows(node.children);
  });
  return n;
}

function cssNumber(name, fallback) {
  let v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return isNaN(v) || v <= 0 ? fallback : v;
}

// Dashboard item showing a whole container, like Chataigne's inspector.
// - native: one column of Chataigne-sized rows, scrolled if needed;
// - responsive: rows and columns fill the item; rows grow up to --cc-row-max
//   and shrink down to --cc-row-min, below which the item scrolls.
export default class ContainerControlComponent extends ControlComponent {
  get native() {
    return this.settings.containerMode == "native";
  }

  get thresholds() {
    return {
      rowMin: cssNumber('--cc-row-min', DEFAULTS.rowMin),
      rowMax: cssNumber('--cc-row-max', DEFAULTS.rowMax),
      columnMin: cssNumber('--cc-column-min', DEFAULTS.columnMin),
    };
  }

  get layout() {
    let control = this.args.control;
    let rows = Math.max(1, countRows(control.root && control.root.children));

    if (this.native || !this.settings.displayLayout) {
      return { rowHeight: NATIVE_ROW, font: NATIVE_FONT, columns: 1, scroll: true };
    }

    let { rowMin, rowMax, columnMin } = this.thresholds;
    let height = Math.max(1, control.height - 8);
    let width = Math.max(1, control.width - 8);
    let maxColumns = Math.max(1, Math.floor(width / columnMin));

    // the number of columns giving the tallest rows (fewer columns if equal)
    let best = { columns: 1, rowHeight: 0 };
    for (let c = 1; c <= maxColumns; c++) {
      let r = Math.min(rowMax, height / (Math.ceil(rows / c) + TITLE_HEIGHT));
      if (r > best.rowHeight + 0.01) best = { columns: c, rowHeight: r };
    }

    let scroll = best.rowHeight < rowMin;
    if (scroll) best = { columns: maxColumns, rowHeight: rowMin };

    let font = Math.max(10, Math.min(18, best.rowHeight * 0.5));
    return { rowHeight: best.rowHeight, font, columns: best.columns, scroll };
  }

  get layoutStyle() {
    let { rowHeight, font, columns } = this.layout;
    return {
      '--cc-row': rowHeight.toFixed(1) + 'px',
      '--cc-font': font.toFixed(1) + 'px',
      '--cc-columns': String(columns),
    };
  }
}
