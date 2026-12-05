// jsdom does not implement the browser's native dialog lifecycle. Keep this
// minimal shim in tests only; real browsers provide focus trapping and top layer.
HTMLDialogElement.prototype.showModal ??= function () {
  this.setAttribute('open', '');
};

HTMLDialogElement.prototype.close ??= function () {
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};

// Popovers use the browser top layer in production; jsdom only needs visibility.
HTMLElement.prototype.showPopover ??= function () {
  this.hidden = false;
};
HTMLElement.prototype.hidePopover ??= function () {
  this.hidden = true;
};
