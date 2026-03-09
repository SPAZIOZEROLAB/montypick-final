var window = { scrollTo: function () {}, MONTY_DATA: null };
var console = { log: function () {} };
var store = {};
function MockElement(id) {
  this.id = id;
  this.innerHTML = '';
  this.textContent = '';
  this.disabled = false;
  this.value = '';
  this.style = {};
  this.scrollHeight = 0;
  this.scrollTop = 0;
  this.offsetTop = 0;
  this.children = [];
  this.classList = {
    add: function () {},
    remove: function () {},
    toggle: function () {}
  };
}
MockElement.prototype.appendChild = function (child) { this.children.push(child); };
MockElement.prototype.addEventListener = function () {};
MockElement.prototype.setAttribute = function () {};
MockElement.prototype.getAttribute = function () { return ''; };
var document = {
  body: new MockElement('body'),
  getElementById: function (id) {
    if (!store[id]) {
      store[id] = new MockElement(id);
    }
    return store[id];
  },
  querySelectorAll: function () { return []; },
  createElement: function () { return new MockElement('generated'); }
};
if (!Array.prototype.forEach) {
  Array.prototype.forEach = function (callback) {
    for (var i = 0; i < this.length; i += 1) {
      callback(this[i], i, this);
    }
  };
}
if (!Array.prototype.map) {
  Array.prototype.map = function (callback) {
    var result = [];
    for (var i = 0; i < this.length; i += 1) {
      result.push(callback(this[i], i, this));
    }
    return result;
  };
}
if (!Array.prototype.filter) {
  Array.prototype.filter = function (callback) {
    var result = [];
    for (var i = 0; i < this.length; i += 1) {
      if (callback(this[i], i, this)) {
        result.push(this[i]);
      }
    }
    return result;
  };
}
window.MONTY_DATA = eval((new ActiveXObject('Scripting.FileSystemObject')).OpenTextFile('C:/Users/basfa/Downloads/montypick_updated/montypick/data/montgomery-data.js', 1).ReadAll().replace(/^window\.MONTY_DATA\s*=\s*/, '').replace(/;\s*$/, ''));
eval((new ActiveXObject('Scripting.FileSystemObject')).OpenTextFile('C:/Users/basfa/Downloads/montypick_updated/montypick/app.js', 1).ReadAll());
WScript.Echo('OK');
