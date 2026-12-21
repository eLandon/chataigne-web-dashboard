import Service from '@ember/service';
import ENV from 'chataigne-web-dashboard/config/environment';
import { inject as service } from '@ember/service';
import { tracked } from '@glimmer/tracking';


export default class WebsocketService extends Service {
    @service('websockets') websockets
    @service('settings') settings
    @service('store') store
    @service router
    @service('url') urlService

    socket = null
    @tracked address = 'ws://' + location.host

    @tracked isConnected = false
    lastSent = {}   // address -> time of the last value sent

    init() {
        super.init(...arguments);

        if (ENV.environment == 'development') {
            this.address = this.devAddress();
        }
        
        const socket = this.websockets.socketFor(this.address);
    
        socket.on('open', this.open, this);
        socket.on('close', this.reconnect, this);
        socket.on('message', this.handleMessage, this);
    
        this.set('socket', socket);

        this.scheduleGroupRefresh();
    }

    // WORKAROUND for Chataigne 1.10.5: a group does not relay its items'
    // value feedback, so items inside a group are never updated by Chataigne.
    // The page re-reads /data every settings.pollInterval ms (URL: poll=<ms>,
    // poll=0 to turn it off), only when some parameter is shown inside a
    // group and nowhere outside one. Remove once Chataigne relays it.
    scheduleGroupRefresh() {
        let delay = this.settings.pollInterval > 0 ? this.settings.pollInterval : 1000;
        this.groupRefreshTimer = setTimeout(() => {
            this.refreshGroupedItems();
            this.scheduleGroupRefresh();
        }, delay);
    }

    willDestroy() {
        clearTimeout(this.groupRefreshTimer);
        super.willDestroy(...arguments);
    }

    // addresses shown only inside groups, and grouped container items
    groupedTargets() {
        let inside = new Set(), outside = new Set(), containers = new Set();
        types.forEach((type) => {
            this.store.peekAll(type).forEach((item) => {
                if (type == 'container-control') {
                    if (item.inGroup) containers.add(item.itemControlAddress);
                    return;
                }
                if (!item.controlAddress) return;
                (item.inGroup ? inside : outside).add(item.controlAddress);
            });
        });
        outside.forEach((a) => inside.delete(a));
        return { addresses: inside, containers };
    }

    refreshGroupedItems() {
        if (this.settings.pollInterval == 0 || !this.isConnected || this.refreshingGroups) return;

        let { addresses, containers } = this.groupedTargets();
        if (addresses.size == 0 && containers.size == 0) return;

        this.refreshingGroups = true;
        let started = Date.now();
        fetch(this.urlService.devUrl('/data'))
            .then(response => response.json())
            .then(data => {
                let apply = (address, value) => {
                    // a value sent during this read may not be in it yet
                    if ((this.lastSent[address] || 0) >= started - 500) return;
                    if (value !== undefined && value !== null) this.updateLocalItems(address, value);
                };
                let walkContainer = (node) => {
                    if (!node) return;
                    if (node.type != 'container' && node.controlAddress) apply(node.controlAddress, node.value);
                    let children = node.children;
                    if (children) Object.values(children).forEach(walkContainer);
                };
                let walk = (items) => {
                    (items || []).forEach((item) => {
                        if (item.controlAddress && addresses.has(item.controlAddress)) apply(item.controlAddress, item.value);
                        if (item.container && containers.has(item.itemControlAddress)) walkContainer(item.container);
                        walk(item.items);
                    });
                };
                walk(data.items);
            })
            .catch(() => {})
            .finally(() => { this.refreshingGroups = false; });
    }

    devAddress() {
        let address = location.host;
        address = address.split(':')[0];
        let port = 9999;

        return 'ws://' + address + ':' + port;
    }

    open() {
        this.isConnected = true;
    }

    reconnect(time) {
        time = (time != undefined) ? time : 5000;

        // this.store.unloadAll();
        this.isConnected = false;

        Ember.run.later(this, () => {
            this.socket.reconnect();
        }, time);
    }

    handleMessage(msg) {
        const payload = JSON.parse(msg.data);

        if (payload.refresh) location.reload();
        if (payload.setDashboard) {
            this.router.transitionTo('dashboard', payload.setDashboard);
            return;
        }

        switch(payload.dataType) {
            case 'all':
                this.store.pushPayload(payload);
                break;

            case 'feedback':
                if (this.settings.appVersion) {
                    if (payload.feedbackType == "uiFeedback") this.handleUiFeedback(payload);
                    else this.handleFeedback(payload);
                } else {
                    this.legacyHandleFeedback(payload);
                }
                break;

            case 'dashboardFeedback':
                this.handleDashboardFeedback(payload);
                break;

            default:
                console.log('Type not handled : '+payload.dataType);
                break;
      }
    }

    refreshFileControls(address) {
        let files = this.store.peekAll('file-control').filter(item => item.controlAddress == address);
        if (files.length == 0) return;

        fetch(this.urlService.devUrl('/data'))
            .then(response => response.json())
            .then(data => {
                let value = findItemValue(data.items, address);
                files.forEach(item => {
                    if (value !== undefined) item.value = value;
                    item.revision++;
                });
            })
            .catch(() => files.forEach(item => item.revision++));
    }

    sendFeedback(address, value) {
        const data = { 'controlAddress' : address, 'value': value };
        devLog('Sending feedback for ' + address + ': ' + value);
        this.socket.send(JSON.stringify(data));
        this.lastSent[address] = Date.now();
        this.updateLocalItems(address, value);
    }

    // The other items of this page showing the same parameter are updated
    // at once, without waiting for Chataigne's feedback. Chataigne 1.10.5
    // sends no value feedback at all for items inside a group (the group does
    // not relay its items' feedback to the dashboard), so for those this is
    // the only update.
    updateLocalItems(address, value) {
        types.forEach((type) => {
            this.store.peekAll(type).forEach(function(item) {
                if (type == 'container-control') {
                    item.updateChild(address, value);
                    return;
                }
                if (item.controlAddress != address || item.isEditing) return;

                switch (type) {
                    case 'trigger-control':
                    case 'file-control':
                    case 'texture':
                    case 'link-control':
                    case 'iframe-container':
                    case 'ghost-control':
                    case 'group':
                    case 'comment':
                        break;
                    case 'point2d-control':
                        if (Array.isArray(value)) { item.value = value[0]; item.value2 = value[1]; }
                        break;
                    case 'point3d-control':
                        if (Array.isArray(value)) { item.value = value[0]; item.value2 = value[1]; item.value3 = value[2]; }
                        break;
                    case 'color-control':
                        if (Array.isArray(value)) { item.red = value[0]; item.green = value[1]; item.blue = value[2]; item.alpha = value[3]; }
                        break;
                    default:
                        if (item.value !== value) item.value = value;
                }
            });
        });
    }

    send(data) {
        devLog('Sending feedback : ' + JSON.stringify(data));
        this.socket.send(JSON.stringify(data));
    }

    handleFeedback(payload) {
        devLog('Updating feedback ' + payload.controlAddress + ': ' + payload.value);

        // values of a container item's children come without a type
        if (!payload.type) {
            this.store.peekAll('container-control').forEach(function(item) {
                item.updateChild(payload.controlAddress, payload.value);
            });
            return;
        }
        
        let type = getControlType(payload.type);

        switch(type) {
            case 'integer-control':
            case 'float-control':
            case 'boolean-control':
            case 'enum-control':
            case 'string-control':
                this.store.peekAll(type).forEach(simpleUpdateHandler(payload)); 
                break;

            case 'trigger-control':
                this.store.peekAll(type).forEach(function(item) {
                    if (item.controlAddress == payload.controlAddress) {
                        item.triggered = true;
                    }
                });
                break;

            case 'file-control':
                // the value sent is the parameter address (for /fileData),
                // not the file path: reload the path from /data
                this.refreshFileControls(payload.controlAddress);
                break;

            case 'point2d-control':
                this.store.peekAll(type).forEach(function(item) {
                    if (item.controlAddress == payload.controlAddress) {
                        if (!item.isEditing) {
                            item.value = payload.value[0];
                            item.value2 = payload.value[1];
                        }
                    }
                });
                break;

            case 'point3d-control':
                this.store.peekAll(type).forEach(function(item) {
                    if (item.controlAddress == payload.controlAddress) {
                        item.value = payload.value[0];
                        item.value2 = payload.value[1];
                        item.value3 = payload.value[2];
                    }
                });
                break;

            case 'color-control':
                this.store.peekAll(type).forEach(function(item) {
                    if (item.controlAddress == payload.controlAddress) {
                        item.red = payload.value[0];
                        item.green = payload.value[1];
                        item.blue = payload.value[2];
                        item.alpha = payload.value[3];
                    }
                });
                break;

            case 'texture':
                this.store.peekAll(type).forEach(function(item) {
                    if (item.itemControlAddress == payload.controlAddress) {
                            item.imgBlob = payload.value;
                            item.imgRatio = payload.ratio;
                    }
                });
                break;

            default:
                console.log('Data type not handled : ' + payload.dataType);
                break;
      }
    }

    handleDashboardFeedback(payload) {
        let a = getUiFeedbackName(payload.controlAddress);
        let itemAddress = a.itemAddress;
        let uiParameter = a.uiParameter;

        switch(uiParameter) {
            case "backgroundImage":
                location.reload();
                break;

            case "backgroundImageScale":
                this.store.peekAll("dashboard").forEach(flexibleUpdateHandler(payload, itemAddress, "bgImageScale"));
                break;

            case "backgroundImageAlpha":
                this.store.peekAll("dashboard").forEach(flexibleUpdateHandler(payload, itemAddress, "bgImageAlpha"));
                break;

            case "canvasSize":
                this.store.peekAll("dashboard").forEach(function(dashboard) {
                    if (dashboard.itemControlAddress != itemAddress) return;
                    dashboard.canvasWidth = payload.value[0];
                    dashboard.canvasHeight = payload.value[1];
                });
                break;

            case "backgroundColor":
                this.store.peekAll("dashboard").forEach(flexibleUpdateHandler(payload, itemAddress, "bgColor"));
                break;
        }

    }
 
    handleUiFeedback(payload) {
        devLog('Updating uiFeedback ' + payload.controlAddress + ': ' + payload.value);

        let a = getUiFeedbackName(payload.controlAddress);
        let itemAddress = a.itemAddress;
        let uiParameter = a.uiParameter;
        // groups send no targetType: look the item up in every type
        let type = (payload.targetType) ? getControlType(payload.targetType) : null;
        const store = this.store;
        const items = {
            forEach(fn) {
                let list = (type && type != "control") ? [type] : types;
                list.forEach(t => store.peekAll(t).forEach(fn));
            }
        };

        switch(uiParameter) {
            case "viewUIPosition":
                items.forEach(positionUpdateHandler(payload, itemAddress));
                break;

            case "viewUISize":
                items.forEach(sizeUpdateHandler(payload, itemAddress));
                break;

            case "textColor":
            case "borderWidth":
            case "textSize":
            case "isVisible":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, uiParameter));
                break;

            case "target":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, "controlAddress"));
                break;

            case "borderColor":
                // group border colours cannot be disabled: no "enabled" field
                if (payload.enabled !== false) {
                    items.forEach(flexibleUpdateHandler(payload, itemAddress, "borderColor"));
                }
                items.forEach(moreFlexibleUpdateHandler(payload, itemAddress, "borderColorEnabled", "enabled"));
                break;

            case "customText":
                if (payload.enabled) {
                    items.forEach(flexibleUpdateHandler(payload, itemAddress, "customText"));
                }
                items.forEach(moreFlexibleUpdateHandler(payload, itemAddress, "customTextEnabled", "enabled"));
                break;

            case "customImage":
            case "toggleImage":
                items.forEach(function(item) {
                    if (item.itemControlAddress == itemAddress) {
                        if (payload.value) {
                            item["customImage"] = "/dashboards" + payload.controlAddress + "&" + Date.now();
                        } else {
                            item["customImage"] = null;
                        }
                    }
                });
                break;

            case "backgroundColor":
                items.forEach(function(item) {
                    if (item.itemControlAddress == itemAddress) {
                        if (item.constructor.modelName == "group") item.backgroundColor = payload.value;
                        else item.bgColor = payload.value;
                    }
                });
                break;

            // comments
            case "text":
            case "backgroundAlpha":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, uiParameter));
                break;

            case "color":
            case "itemColor":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, "color"));
                break;

            // links
            case "dashboardTarget":
                items.forEach(function(item) {
                    if (item.itemControlAddress == itemAddress) {
                        let v = String(payload.value || "");
                        item.target = v.substr(v.lastIndexOf("/") + 1);
                    }
                });
                break;
            
            case "foregroundColor":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, "fgColor"));
                break;

            case "readOnly":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, "readOnly"));
                break;

            case "opaqueBackground":
            case "keepSaturation":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, uiParameter));
                break;

            case "customDescription":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, "customDescription"));
                break;
                
            case "showValue":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, "showValue"));
                break;

            case "showLabel":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, "showLabel"));
                break;

            case "size":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, "size"));
                break;

            case "setInClients":
            case "setInNative":
                this.store.peekAll('link-control').forEach(flexibleUpdateHandler(payload, itemAddress, uiParameter));
                break;

            case "url":
                items.forEach(flexibleUpdateHandler(payload, itemAddress, "url"));
                break;

            case "style":
                items.forEach(function(item) {
                    if (item.itemControlAddress == itemAddress) {
                        location.reload();
                    }
                });
                break;

            default:
                console.log('Ui feedback type not handled : ' + uiParameter);
        }
    }

    legacyHandleFeedback(payload) {
        devLog('Legacy Updating ' + payload.controlAddress + ': ' + payload.value);
        
        this.store.peekAll('texture').forEach(function(item) {
            if (item.itemControlAddress == payload.controlAddress) {
                    item.imgBlob = payload.value;
            }
        });

        this.store.peekAll('float-control').forEach(function(item) {
            if (item.controlAddress == payload.controlAddress) {
                if (!item.isEditing) {
                    item.value = payload.value;
                }
            }
        });

        this.store.peekAll('integer-control').forEach(function(item) {
            if (item.controlAddress == payload.controlAddress) {
                item.value = payload.value;
            }
        });

        this.store.peekAll('boolean-control').forEach(function(item) {
            if (item.controlAddress == payload.controlAddress) {
                item.value = payload.value;
            }
        });

        this.store.peekAll('enum-control').forEach(function(item) {
            if (item.controlAddress == payload.controlAddress) {
                item.value = payload.value;
            }
        });

        this.store.peekAll('string-control').forEach(function(item) {
            if (item.controlAddress == payload.controlAddress) {
                item.value = payload.value;
            }
        });

        this.store.peekAll('trigger-control').forEach(function(item) {
            if (item.controlAddress == payload.controlAddress) {
                item.triggered = true;
            }
        });

        this.store.peekAll('point2d-control').forEach(function(item) {
            if (item.controlAddress == payload.controlAddress) {
                if (!item.isEditing) {
                    item.value = payload.value[0];
                    item.value2 = payload.value[1];
                }
            }
        });

        this.store.peekAll('point3d-control').forEach(function(item) {
            if (item.controlAddress == payload.controlAddress) {
                item.value = payload.value[0];
                item.value2 = payload.value[1];
                item.value3 = payload.value[2];
            }
        });

        this.store.peekAll('color-control').forEach(function(item) {
            if (item.controlAddress == payload.controlAddress) {
                item.red = payload.value[0];
                item.green = payload.value[1];
                item.blue = payload.value[2];
                item.alpha = payload.value[3];
            }
        });
    }
}

const types = ['float-control', 'integer-control', 'boolean-control', 'enum-control', 'string-control', 'file-control', 'trigger-control', 'point2d-control', 'point3d-control', 'color-control', 'texture', "group", "comment", "link-control", "iframe-container", "container-control", "ghost-control", "target-control"];

// searches the /data tree (dashboards, groups) for a control's value
function findItemValue(items, address) {
    if (!items) return undefined;
    for (let item of items) {
        if (item.controlAddress == address && item.value !== undefined) return item.value;
        let found = findItemValue(item.items, address);
        if (found !== undefined) return found;
    }
    return undefined;
}

function getUiFeedbackName(address) {
    let lastSlash = address.lastIndexOf("/");
    let uiParameterName = address.substr(lastSlash+1, address.length-lastSlash);
    address = address.substr(0, lastSlash);

    return {
        "itemAddress": address,
        "uiParameter": uiParameterName
    };
}

function simpleUpdateHandler(payload) {
    return function(item) {
        if (item.controlAddress == payload.controlAddress) {
            if (!item.isEditing) {
                item.value = payload.value;
            }
        }
    }
};

function positionUpdateHandler(payload, itemAddress) {
    return function(item) {
        if (item.itemControlAddress == itemAddress) {
            item.nativePositionX = payload.value[0];
            item.nativePositionY = payload.value[1];
        }
    }
};

function sizeUpdateHandler(payload, itemAddress) {
    return function(item) {
        if (item.itemControlAddress == itemAddress) {
            item.width = payload.value[0];
            item.height = payload.value[1];
        }
    }
};

function flexibleUpdateHandler(payload, itemAddress, parameterName) {
    return function(item) {
        if (item.itemControlAddress == itemAddress) {
            item[parameterName] = payload.value;
        }
    }
};

function moreFlexibleUpdateHandler(payload, itemAddress, parameterName, payloadParameterName) {
    return function(item) {
        if (item.itemControlAddress == itemAddress) {
            item[parameterName] = payload[payloadParameterName];
        }
    }
};



function getControlType(type) {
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
      case "DashboardLinkItem":
        type = "link-control"; break;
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
      case "IFrame":
        type = "iframe-container"; break;
      default:
        type = "control";
      }
      return type;
  }
  
  function devLog(s) {
    if (ENV.environment == 'development') {
        console.log(s);
    }
  }