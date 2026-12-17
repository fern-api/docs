// The canvas card grows with its content, so the page scrolls instead of the card
// (styles.css: "One scroll container"). Fern tracks the reader's position from the card's own
// scroll, which no longer moves. This script tracks it from the page scroll instead:
//   - it claims each "On this page" list with data-canvas-toc and marks the current item
//     (data-canvas-toc="current" | "passed" | "ahead"), and keeps that item in view;
//   - it keeps the contents bar shown at 1024-1279px in step (label and progress ring);
//   - it scrolls to the target when a TOC link for the current hash is clicked again.
// When the card scrolls on its own (below 1024px) it hands everything back to Fern.
(function () {
  if (window.__fernCanvasScroll) {
    return;
  }
  window.__fernCanvasScroll = true;

  var queued = false;
  var original = null; // what Fern rendered in the contents bar before this script wrote to it
  var lastCurrent = null;

  function canvasEl() {
    return document.querySelector('[data-body-theme="canvas"] .canvas-wrapper');
  }

  function cardScrollsItself(canvas) {
    return !canvas || canvas.scrollHeight - canvas.clientHeight > 1;
  }

  function hashTarget() {
    try {
      return document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    } catch (e) {
      return null;
    }
  }

  function headingFor(item) {
    var link = item.querySelector('a[href^="#"]');
    if (!link) {
      return null;
    }
    try {
      return document.getElementById(decodeURIComponent(link.getAttribute("href").slice(1)));
    } catch (e) {
      return null;
    }
  }

  function barParts() {
    var bar = document.querySelector(".toc-mobile-bar");
    if (!bar) {
      return null;
    }
    return {
      bar: bar,
      label: bar.querySelector("button span.truncate"),
      ring: bar.querySelector("svg circle[stroke-dasharray]"),
    };
  }

  function release(roots) {
    roots.forEach(function (root) {
      root.removeAttribute("data-canvas-toc");
      root.querySelectorAll(".toc-item[data-canvas-toc]").forEach(function (item) {
        item.removeAttribute("data-canvas-toc");
      });
    });
    var parts = barParts();
    if (original && parts) {
      if (parts.label && original.label !== null) {
        parts.label.textContent = original.label;
      }
      if (parts.ring && original.offset !== null) {
        parts.ring.setAttribute("stroke-dashoffset", original.offset);
      }
    }
    original = null;
    lastCurrent = null;
  }

  // Keep the current item inside the TOC's own scroll area, as Fern does for long lists.
  function reveal(item) {
    var viewport = item.closest("[data-radix-scroll-area-viewport]");
    if (!viewport) {
      return;
    }
    var box = viewport.getBoundingClientRect();
    var rect = item.getBoundingClientRect();
    if (rect.top < box.top + box.height * 0.2 || rect.bottom > box.bottom - box.height * 0.2) {
      viewport.scrollTop += rect.top - box.top - box.height / 3;
    }
  }

  function update() {
    queued = false;
    var canvas = canvasEl();
    var roots = Array.prototype.slice.call(document.querySelectorAll(".toc-root"));
    if (cardScrollsItself(canvas)) {
      release(roots);
      return;
    }

    var header = document.getElementById("fern-header");
    var parts = barParts();
    var barShown = parts && parts.bar.offsetParent !== null;
    // The reading line sits below the fixed header, and below the contents bar when it is shown.
    var top = Math.max(
      header ? header.getBoundingClientRect().bottom : 0,
      barShown ? parts.bar.getBoundingClientRect().bottom : 0,
    );
    var line = top + 32;
    var scrollable = document.documentElement.scrollHeight - window.innerHeight;
    var atEnd = window.scrollY > 0 && window.scrollY >= scrollable - 1;
    var currentItem = null;
    var currentText = null;

    roots.forEach(function (root) {
      var items = Array.prototype.slice.call(root.querySelectorAll(".toc-item"));
      var current = 0;
      items.forEach(function (item, i) {
        var heading = headingFor(item);
        if (heading && heading.getBoundingClientRect().top <= line) {
          current = i;
        }
      });
      if (atEnd && items.length > 0) {
        current = items.length - 1;
      }
      items.forEach(function (item, i) {
        var state = i === current ? "current" : i < current ? "passed" : "ahead";
        if (item.getAttribute("data-canvas-toc") !== state) {
          item.setAttribute("data-canvas-toc", state);
        }
      });
      if (!root.hasAttribute("data-canvas-toc")) {
        root.setAttribute("data-canvas-toc", "");
      }
      if (currentItem === null && items[current]) {
        currentItem = items[current];
        var link = currentItem.querySelector("a");
        currentText = link ? link.textContent : null;
      }
    });

    if (currentItem && currentItem !== lastCurrent) {
      lastCurrent = currentItem;
      reveal(currentItem);
    }

    if (parts) {
      if (original === null) {
        original = {
          label: parts.label ? parts.label.textContent : null,
          offset: parts.ring ? parts.ring.getAttribute("stroke-dashoffset") : null,
        };
      }
      if (parts.label && currentText && parts.label.textContent !== currentText) {
        parts.label.textContent = currentText;
      }
      if (parts.ring) {
        var length = parseFloat(parts.ring.getAttribute("stroke-dasharray")) || 0;
        // Progress runs to the end of the card, not the footer below it.
        var end = canvas.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
        var progress = end > 0 ? Math.min(1, Math.max(0, window.scrollY / end)) : 0;
        parts.ring.setAttribute("stroke-dashoffset", String(length * (1 - progress)));
      }
    }
  }

  function schedule() {
    if (!queued) {
      queued = true;
      window.requestAnimationFrame(update);
    }
  }

  // Fern answers a click on the TOC link for the current hash with a synthetic hashchange and
  // scrolls the card, which no longer scrolls. Real hash changes are scrolled by the browser.
  window.addEventListener("hashchange", function (event) {
    if (event.isTrusted || cardScrollsItself(canvasEl())) {
      return;
    }
    var target = hashTarget();
    if (target) {
      target.scrollIntoView({ block: "start", behavior: "instant" });
    }
  });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  // Client-side navigation swaps the page content without a load event.
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  schedule();
})();
