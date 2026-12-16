import { attr } from '@ember-data/model';
import { tracked } from '@glimmer/tracking';
import StringControl from './string-control';

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'];

// File parameter: the value is the file path. Chataigne serves the file
// itself at /fileData?controlAddress=<address>.
export default class FileControlModel extends StringControl {
    @attr("string") value

    // bumped on each live update, to reload the preview
    @tracked revision = 0

    get fileName() {
        if (!this.value) return "";
        let parts = String(this.value).split(/[\\/]/);
        return parts[parts.length - 1];
    }

    get isImage() {
        let name = this.fileName.toLowerCase();
        let dot = name.lastIndexOf(".");
        return dot >= 0 && IMAGE_EXTENSIONS.includes(name.substr(dot + 1));
    }

    get fileSrc() {
        let src = this.urlService.imageSrc(this.controlAddress);
        return src ? src + "&r=" + this.revision : src;
    }
}
