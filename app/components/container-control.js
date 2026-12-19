import ControlComponent from './control';

const TITLE_HEIGHT = 1.4;   // title row, in rows
const MIN_ROW = 16;         // px, below this a second column is used
const MAX_ROW = 36;         // px
const MIN_COLUMN_WIDTH = 220;

function countRows(nodes) {
  let n = 0;
  (nodes || []).forEach((node) => {
    n += 1;
    if (node.isContainer && node.expanded) n += countRows(node.children);
  });
  return n;
}

// Dashboard item showing a whole container, like Chataigne's inspector.
// Rows share the item's height (and spread over columns when the item is
// wide and the rows would be too thin), so nothing falls outside the box.
export default class ContainerControlComponent extends ControlComponent {
  get layout() {
    let control = this.args.control;
    let rows = Math.max(1, countRows(control.root && control.root.children));
    let height = Math.max(1, control.height - 8);
    let width = Math.max(1, control.width - 8);

    let maxColumns = Math.max(1, Math.floor(width / MIN_COLUMN_WIDTH));
    let columns = 1;
    let rowHeight = height / (rows + TITLE_HEIGHT);
    while (rowHeight < MIN_ROW && columns < maxColumns) {
      columns++;
      rowHeight = height / (Math.ceil(rows / columns) + TITLE_HEIGHT);
    }
    rowHeight = Math.min(MAX_ROW, rowHeight);
    return { rowHeight, columns };
  }

  get layoutStyle() {
    let { rowHeight, columns } = this.layout;
    let font = Math.max(8, Math.min(16, rowHeight * 0.55));
    return {
      '--cc-row': rowHeight.toFixed(1) + 'px',
      '--cc-font': font.toFixed(1) + 'px',
      '--cc-columns': String(columns),
    };
  }
}
