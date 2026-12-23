/**
 * Brief confirmation toast for the LMS theme pages (course About page, /courses), styled and
 * timed like the Paragon Toast the MFEs use (learner dashboard "Add to my list", the header's
 * completion toast): bottom-left, hides itself after TOAST_MS, paused while hovered or focused.
 *
 *   window.lwToast.show(message[, { action: { label, href }, error: true }])
 *   window.lwToast.hide()
 *   window.lwToast.shortName(name)  // a course name cut to fit the toast
 *
 * One toast per page: a new message replaces the current one and restarts the timer. A
 * confirmation goes in a role="status" region, so screen readers hear it (politely) without focus
 * moving. An error ({ error: true }) goes in a role="alert" region instead and stays until the
 * learner closes it (or a new message replaces it), so it can't be missed.
 *
 * Both regions are added when the page loads, not on the first show(), and stay in the
 * accessibility tree (empty) while the toast is closed: some screen readers (VoiceOver in
 * particular) don't announce a live region that was only just inserted or revealed.
 * Styles: sass/courseware/_toast.scss.
 */
(function () {
  'use strict';

  var TOAST_MS = 5000;
  // Longest course name shown in a toast; same limit as the search MFE (TOAST_NAME_MAX).
  var NAME_MAX = 40;
  var gettext = window.gettext || function (s) { return s; };

  var toast = null;
  var parts = {};
  var hideTimer = null;
  var textTimer = null;
  // Errors don't hide themselves (see show()).
  var persistent = false;
  // Where focus was when the toast opened, so closing it from inside doesn't strand focus.
  var returnFocus = null;

  // Only the name is cut ("Very long cour… was added to My List"), so what happened stays
  // readable. Array.from counts whole characters, so an emoji is never split.
  function shortName(name) {
    var chars = Array.from(name || '');
    return chars.length > NAME_MAX ? chars.slice(0, NAME_MAX).join('').trim() + '\u2026' : chars.join('');
  }

  function liveRegion(role) {
    var region = document.createElement('p');
    region.className = 'lw-toast__message';
    region.setAttribute('role', role);
    return region;
  }

  function build() {
    if (toast) { return; }
    toast = document.createElement('div');
    toast.className = 'lw-toast';

    // Only one of the two regions has text at a time; the empty one takes no space.
    parts.body = document.createElement('div');
    parts.body.className = 'lw-toast__body';
    parts.status = liveRegion('status');
    parts.alert = liveRegion('alert');
    parts.body.appendChild(parts.status);
    parts.body.appendChild(parts.alert);

    parts.action = document.createElement('a');
    parts.action.className = 'lw-toast__action';
    parts.action.hidden = true;

    parts.close = document.createElement('button');
    parts.close.type = 'button';
    parts.close.className = 'lw-toast__close';
    parts.close.setAttribute('aria-label', gettext('Close'));
    parts.close.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">'
      + '<path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

    toast.appendChild(parts.body);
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
    if (persistent) { return; }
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
    toast.classList.remove('is-visible', 'is-error');
    // The regions stay in the accessibility tree while closed: empty them once the fade-out
    // (0.2s, _toast.scss) is over, so a stale message can't be read later.
    textTimer = window.setTimeout(function () {
      parts.status.textContent = '';
      parts.alert.textContent = '';
    }, 200);
  }

  function show(message, options) {
    build();
    var action = options && options.action;
    var error = Boolean(options && options.error);
    var region = error ? parts.alert : parts.status;
    window.clearTimeout(textTimer);
    if (!toast.contains(document.activeElement)) { returnFocus = document.activeElement; }

    parts.action.hidden = !action;
    if (action) {
      parts.action.textContent = action.label;
      parts.action.href = action.href;
    }
    persistent = error;
    parts.status.textContent = '';
    parts.alert.textContent = '';
    toast.classList.toggle('is-error', error);
    toast.classList.add('is-visible');
    // Set once the toast is visible, so the live region announces it (repeats included).
    textTimer = window.setTimeout(function () { region.textContent = message; }, 50);
    startTimer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }

  window.lwToast = { show: show, hide: hide, shortName: shortName };
}());
