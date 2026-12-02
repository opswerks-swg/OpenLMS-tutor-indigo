/**
 * Brief confirmation toast for the LMS theme pages (course About page, /courses), styled and
 * timed like the Paragon Toast the MFEs use (learner dashboard "Add to my list", the header's
 * completion toast): bottom-left, hides itself after TOAST_MS, paused while hovered or focused.
 *
 *   window.lwToast.show(message[, { action: { label, href } }])
 *   window.lwToast.hide()
 *
 * One toast per page: a new message replaces the current one and restarts the timer. The
 * message is a role="status" region, so screen readers hear it (politely) without focus moving.
 * Styles: sass/courseware/_toast.scss.
 */
(function () {
  'use strict';

  var TOAST_MS = 5000;
  var gettext = window.gettext || function (s) { return s; };

  var toast = null;
  var parts = {};
  var hideTimer = null;
  var textTimer = null;
  // Where focus was when the toast opened, so closing it from inside doesn't strand focus.
  var returnFocus = null;

  function build() {
    toast = document.createElement('div');
    toast.className = 'lw-toast';

    parts.message = document.createElement('p');
    parts.message.className = 'lw-toast__message';
    parts.message.setAttribute('role', 'status');

    parts.action = document.createElement('a');
    parts.action.className = 'lw-toast__action';
    parts.action.hidden = true;

    parts.close = document.createElement('button');
    parts.close.type = 'button';
    parts.close.className = 'lw-toast__close';
    parts.close.setAttribute('aria-label', gettext('Close'));
    parts.close.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">'
      + '<path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

    toast.appendChild(parts.message);
    toast.appendChild(parts.action);
    toast.appendChild(parts.close);
    document.body.appendChild(toast);

    parts.close.addEventListener('click', function () { hide(); });
    toast.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { hide(); }
    });
    toast.addEventListener('mouseenter', function () { window.clearTimeout(hideTimer); });
    toast.addEventListener('focusin', function () { window.clearTimeout(hideTimer); });
    toast.addEventListener('mouseleave', function () {
      if (!toast.contains(document.activeElement)) { startTimer(); }
    });
    toast.addEventListener('focusout', function (event) {
      if (toast.classList.contains('is-visible') && !toast.contains(event.relatedTarget)) {
        startTimer();
      }
    });
  }

  function startTimer() {
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hide, TOAST_MS);
  }

  function hide() {
    if (!toast) { return; }
    window.clearTimeout(hideTimer);
    window.clearTimeout(textTimer);
    // The hidden toast can't keep focus: return it to where it was (if that is still on the
    // page; a re-rendered card list may have replaced it).
    if (toast.contains(document.activeElement)) {
      if (returnFocus && returnFocus.isConnected) {
        returnFocus.focus();
      } else {
        document.activeElement.blur();
      }
    }
    toast.classList.remove('is-visible');
  }

  function show(message, options) {
    if (!toast) { build(); }
    var action = options && options.action;
    window.clearTimeout(textTimer);
    if (!toast.contains(document.activeElement)) { returnFocus = document.activeElement; }

    parts.action.hidden = !action;
    if (action) {
      parts.action.textContent = action.label;
      parts.action.href = action.href;
    }
    parts.message.textContent = '';
    toast.classList.add('is-visible');
    // Set once the toast is visible, so the status region announces it (repeats included).
    textTimer = window.setTimeout(function () { parts.message.textContent = message; }, 50);
    startTimer();
  }

  window.lwToast = { show: show, hide: hide };
}());
