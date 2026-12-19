import Serializer from '@ember-data/serializer';
import {uuid} from 'ember-cli-uuid';
import { inject as service } from '@ember/service';

export default class ApplicationSerializer extends Serializer {
    @service('settings') settings

    pushPayload(store, payload) {
        let normalizedPayload = this.normalizeResponse(store, "dashboard", payload);
        store.push(normalizedPayload);
    }

    normalizeResponse(store, primaryModelClass, payload, id, requestType) {
        let result = {
            "data": [],
            "included": []
        };

        var includedData = [];

        this.settings.appName = payload.appName;
        this.settings.appVersion = payload.appVersion;
        this.settings.osName = payload.osName;
        this.settings.password = payload.password || "";
        
        if (payload.tabs) {
          this.settings.tabBgColor = payload.tabs.bgColor;
          this.settings.tabBgColorSelected = payload.tabs.bgColorSelected;
          this.settings.tabTextColor = payload.tabs.textColor || payload.tabs.labelColor;
          this.settings.tabTextColorSelected = payload.tabs.labelColorSelected;
          this.settings.tabBorderColor = payload.tabs.borderColor;
          this.settings.tabBorderColorSelected = payload.tabs.borderColorSelected;
          this.settings.tabBorderWidth = payload.tabs.borderWidth;
          this.settings.tabBorderWidthSelected = payload.tabs.borderWidthSelected;
        }

        payload.items.forEach(function(dashboard) {
          let dashboardHash = {
            "type": "dashboard",
            "id": dashboard.id,
            "attributes": {
              "name": dashboard.name,
              "password": dashboard.password || "",
              "passwordEntered": "",
              "unlockOnce": dashboard.unlockOnce || false,
              "width": layoutSize(dashboard)[0],
              "height": layoutSize(dashboard)[1],
              "originX": layoutSize(dashboard)[2],
              "originY": layoutSize(dashboard)[3],
              "bgColor": dashboard.bgColor
            },
            "relationships": {
                "controls": {
                    "data": []
                }
            },
          }

          if (dashboard.bgImage) {
            dashboardHash.attributes.bgImage = dashboard.bgImage;
            dashboardHash.attributes.bgImageAlpha = dashboard.bgImageAlpha;
            dashboardHash.attributes.bgImageScale = dashboard.bgImageScale;
          }

          var controlRelationshipData = [];

          if (dashboard.items) {
            dashboard.items.forEach(function(item, index) {
              let { data, included } = getHash(item, dashboard, index);
              controlRelationshipData.push({ "id": data.id, "type": data.type });
              includedData.push(data);

              included.forEach(function(i) {
                includedData.push(i);
              });
            });
          }
          
          dashboardHash.relationships.controls.data = controlRelationshipData;
          result.data.push(dashboardHash);
        });

        result.included = includedData;

        return result;
    }
}


function convertCoordinate(value, max, fromGroup) {
  if (fromGroup) return value;

  value = value + (max/2);
  return value;
};


function getHash(item, dashboard, index, fromGroup) {
  let modelType = getControlType(item);

  if (modelType == "comment") return getCommentHash(item, dashboard, index, fromGroup);
  else if (modelType == "group") return getGroupHash(item, dashboard, index, fromGroup);
  return getControlHash(item, dashboard, index, fromGroup);
}


function getCommentHash(item, dashboard, index, fromGroup) {
  let id = "comment-" + uuid();

  let commentHash =  { 
    "id": id, 
    "type": 'comment', 
    "attributes": { 
        "nativePositionX": item.position[0],
        "nativePositionY": item.position[1],
        "text": item.text,
        "size": item.size,
        "backgroundAlpha": item.backgroundAlpha,
        "color": item.color,
        "itemControlAddress": item.itemControlAddress,
        "inGroup": fromGroup
    }
  }

  return { data: commentHash, included: [] };
}


function getGroupHash(group, dashboard, index, fromGroup) {
  let id = "group-" + uuid();
  let includedData = [];
  let controlRelationshipData = [];

  let data =  { 
    "id": id, 
    "type": 'group', 
    "attributes": { 
        "nativePositionX": group.position[0],
        "nativePositionY": group.position[1],
        "width": group.size[0],
        "height": group.size[1],
        "backgroundColor": group.backgroundColor,
        "borderColor": group.borderColor,
        "borderWidth": group.borderWidth,
        "itemControlAddress": group.itemControlAddress,
        "inGroup": fromGroup,
        "isVisible": group.isVisible
    },
    "relationships": {
      "controls": {
          "data": []
      }
    }
  }


  if (group.items) {
    group.items.forEach(function(item, index) {
      let { data, included } = getHash(item, dashboard, index, true);
      controlRelationshipData.push({ "id": data.id, "type": data.type });
      includedData.push(data);

      included.forEach(function(i) {
        includedData.push(i);
      });
    });

    data.relationships.controls.data = controlRelationshipData;
  }
  return {
    data: data,
    included: includedData
  };
}


function getControlHash(item, dashboard, index, fromGroup) {
  let type = getControlType(item);
  let id = type + "-" + uuid();

  let data =  { 
    "id": id, 
    "type":type, 
    "attributes": { 
        "labelRaw": item.label, 
        "customText": item.customText, 
        "customTextEnabled": item.customTextEnabled, 
        "showLabel": item.showLabel,
        "customDescription": item.customDescription,
        "value": item.value, 
        "minVal": item.minVal, 
        "maxVal": item.maxVal,
        "showValue": (item.showValue == undefined) ? true : item.showValue,
        "controlAddress": item.controlAddress,
        "itemControlAddress": item.itemControlAddress,
        "name": item.name,

        "width": item.size[0],
        "height": item.size[1],
        
        "nativePositionX": item.position[0],
        "nativePositionY": item.position[1],

        "textSize": item.textSize,
        "textColor": item.textColor,
        "bgColor": item.bgColor,
        "fgColor": item.fgColor,
        "borderColor": item.borderColor || item.contourColor,
        "borderColorEnabled": item.borderColorEnabled,
        "borderWidth": item.borderWidth || item.contourThickness,
        "opaqueBackground": item.opaqueBackground,
        "keepSaturation": item.keepSaturation,
        "customImage": item.customImage,
        "colorMap": getColorMap(item.colorMap, type),

        "defaultUI": item.defaultUI,
        "ghostAddress": item.ghostAddress,
        "style": item.style,
        "readOnly": item.readOnly,
        "isVisible": item.isVisible,

        "inGroup": fromGroup
    }
  }

  if (type == "point2d-control") {
    data.attributes.value = item.value[0];
    data.attributes.value2 = item.value[1];
    data.attributes.invertX = item.invertX;
    data.attributes.invertY = item.invertY;
    data.attributes.stretchMode = item.stretchMode;

    if (data.attributes.minVal) {
      data.attributes.minVal = item.minVal[0];
      data.attributes.minVal2 = item.minVal[1];
    }
    
    if (data.attributes.maxVal) {
      data.attributes.maxVal = item.maxVal[0];
      data.attributes.maxVal2 = item.maxVal[1];
    }
  }

  if (type == "point3d-control") {
    data.attributes.value = item.value[0];
    data.attributes.value2 = item.value[1];
    data.attributes.value3 = item.value[2];

    if (item.minVal) {
      data.attributes.minVal = item.minVal[0];
      data.attributes.minVal2 = item.minVal[1];
      data.attributes.minVal3 = item.minVal[2];
    }
    
    if (item.maxVal) {
      data.attributes.maxVal = item.maxVal[0];
      data.attributes.maxVal2 = item.maxVal[1];
      data.attributes.maxVal3 = item.maxVal[2];
    }
  }

  if (type == "color-control") {
    data.attributes.red = item.value[0];
    data.attributes.green = item.value[1];
    data.attributes.blue = item.value[2];
    data.attributes.alpha = item.value[3];
  }

  if (type == "enum-control") {
    data.attributes.value = item.value

    if (item.options) {
      var options = item.options.map(function(o) {
        return o.key;
      });
  
      data.attributes.options = options;
    }
  }

  if (type == "ghost-control") {
    data.attributes.ghostAddress = item.ghostAddress;
  }

  if (type == "container-control") {
    data.attributes.container = item.container;
  }

  if (type == "target-control") {
    data.attributes.showFullAddress = item.showFullAddress;
    data.attributes.showParentName = item.showParentName;
    data.attributes.parentLabelLevel = item.parentLabelLevel;
  }

  if (type == "link-control") {
    data.attributes.target = item.target;
    data.attributes.setInClients = item.setInClients;
    data.attributes.setInNative = item.setInNative;
  }

  if (type == "iframe-container") {
    data.attributes.url = item.url;
  }

  if (type == "boolean-control") {
    data.attributes.momentaryMode = item.momentaryMode;
    data.attributes.buttonUI = item.buttonUI;
  }

  return { data: data, included: [] };
}


// Chataigne sends the Canvas Size even when it is not enabled, without
// saying so. A size other than Chataigne's default (1200x800) is taken as a
// Canvas Size in use: it is the layout, as in Chataigne (items outside it are
// cut). With the default size, the layout is the visible items' bounding box,
// so the page shows them all without empty bands. Returns [width, height,
// originX, originY], the origin being where Chataigne's (0, 0) falls.
const DEFAULT_CANVAS = [1200, 800];

function layoutSize(dashboard) {
  let size = dashboard.size || [0, 0];
  let cw = size[0] > 0 ? size[0] : DEFAULT_CANVAS[0];
  let ch = size[1] > 0 ? size[1] : DEFAULT_CANVAS[1];
  let canvas = [cw, ch, cw / 2, ch / 2];
  if (cw != DEFAULT_CANVAS[0] || ch != DEFAULT_CANVAS[1]) return canvas;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  (dashboard.items || []).forEach(function(item) {
    if (!item.position || item.isVisible === false) return;
    let x = item.position[0], y = item.position[1];
    let w = 0, h = 0;
    if (Array.isArray(item.size)) { w = item.size[0] || 0; h = item.size[1] || 0; }
    minX = Math.min(minX, x); minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w); maxY = Math.max(maxY, y + h);
  });
  if (minX == Infinity) return canvas;

  let w = Math.max(1, Math.ceil(maxX - minX));
  let h = Math.max(1, Math.ceil(maxY - minY));
  return [w, h, -minX, -minY];
}

function getControlType(item) {
  let type = item.type;

  // item whose target no longer exists in Chataigne
  if (item.ghostAddress && !item.controlAddress) return "ghost-control";

  switch (type) {
    case "Float": 
      type = "float-control"; break;
    case "Integer": 
      type = "integer-control"; break;
    case "Boolean": 
      type = "boolean-control"; break;
    case "String":
      type = "string-control"; break;
    case "File":
      type = "file-control"; break;
    case "Target":
      type = "target-control"; break;
    case "DashboardCCItem":
      type = "container-control"; break;
    case "Trigger":
      type = "trigger-control"; break;
    case "Point2D":
      type = "point2d-control"; break;
    case "Point3D":
      type = "point3d-control"; break;
    case "Color":
      type = "color-control"; break;
    case "Enum":
      type = "enum-control"; break;
    case "DashboardCommentItem":
      type = "comment"; break;
    case "DashboardGroupItem":
      type = "group"; break;
    case "Shared Texture":
      type = "texture"; break;
    case "DashboardLinkItem":
      type = "link-control"; break;
    case "IFrame":
      type = "iframe-container"; break;
    default:
      type = "control";
    }
    return type;
}

function getColorMap(map, type) {
  if (!map) return [];
  if (type != "integer-control" && type != "float-control") return map;
  
  let result = [];
 
  for (const [key, value] of Object.entries(map)) {
    result[parseFloat(key)] = value;
  }
   
  return result;
}
