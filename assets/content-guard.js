/*
 * Browser-level deterrents for casual copying and image saving.
 * These controls do not secure files already delivered to the browser.
 */
(() => {
  'use strict';

  const selector = '#page-content, #section-modal, #image-viewer';
  const roots = Array.from(document.querySelectorAll(selector));
  if (!roots.length) return;


  // Ask compatible Pinterest tools not to save protected images. This is an
  // opt-out signal, not access control; it also covers newly opened articles.
  function markPinterestImages(node) {
    if (!node || node.nodeType !== 1) return;

    function mark(image) {
      if (image.getAttribute('nopin') !== 'nopin') {
        image.setAttribute('nopin', 'nopin');
      }
      if (image.getAttribute('data-pin-nopin') !== 'true') {
        image.setAttribute('data-pin-nopin', 'true');
      }
    }

    if (node.matches('img')) mark(node);
    node.querySelectorAll('img').forEach(mark);
  }

  const imageObserver = new MutationObserver(records => {
    records.forEach(record => {
      record.addedNodes.forEach(node => {
        if (node.nodeType === 1 && node.closest(selector)) {
          markPinterestImages(node);
        }
      });
    });
  });

  roots.forEach(root => {
    markPinterestImages(root);
    // Observe insertions only, so setting the opt-out attributes cannot loop.
    imageObserver.observe(root, { childList: true, subtree: true });
  });

  function elementFrom(node) {
    return node && (node.nodeType === 1 ? node : node.parentElement);
  }

  function isEditable(node) {
    const element = elementFrom(node);
    return Boolean(element && (
      element.isContentEditable || element.closest('input, textarea, select')
    ));
  }

  function allowsCopy(node) {
    const element = elementFrom(node);
    return Boolean(element && (
      isEditable(element) || element.closest('.allow-copy')
    ));
  }

  function isProtected(node) {
    const element = elementFrom(node);
    return Boolean(element && element.closest(selector) && !allowsCopy(element));
  }

  function cancel(event) {
    if (event.cancelable) event.preventDefault();
  }

  // Delegation also covers article photographs inserted after a card is opened.
  ['contextmenu', 'selectstart', 'dragstart'].forEach(type => {
    document.addEventListener(type, event => {
      if (isProtected(event.target)) cancel(event);
    }, true);
  });

  function selectedContentIsProtected(event) {
    // Editing controls must keep their normal clipboard behavior.
    if (isEditable(event.target)) return false;

    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) {
      for (let index = 0; index < selection.rangeCount; index += 1) {
        const range = selection.getRangeAt(index);
        // A selection entirely inside an explicit exception remains copyable.
        if (allowsCopy(range.commonAncestorContainer)) continue;
        if (roots.some(root => range.intersectsNode(root))) return true;
      }
      return false;
    }

    // Image clipboard commands may not create a text selection.
    return isProtected(event.target);
  }

  ['copy', 'cut'].forEach(type => {
    document.addEventListener(type, event => {
      if (selectedContentIsProtected(event)) cancel(event);
    }, true);
  });
})();
