/**
 * Transcend consent manager (airgap.js) for buildwithfern.com/learn (DXE-318).
 *
 * Same bundle and data-sites as the marketing site, so a consent choice made on either
 * carries to the other. The bundle blocks every browser request to a host it hasn't
 * classified, so a new third-party host needs a purpose in Transcend before it ships
 * (see AGENTS.md).
 *
 * Fern runs `beforeInteractive` files from a stub near the end of <head>, and this file
 * inserts airgap.js asynchronously. Fern's GTM snippet sits at the top of <head>, so
 * gtm.js can start loading before airgap. Airgap regulates GTM's tag hits once it's up.
 *
 * Remove this file's `js:` entry in docs.yml to turn consent off. FernFooter.tsx shows
 * the consent controls only when this file has run.
 */
(function () {
  'use strict';

  // A client-side navigation can run this file again and drops the airgap <script> tag
  // from <head>, so the DOM check further down can't catch a second load on its own.
  if (window.__fernTranscendLoader) {
    return;
  }
  window.__fernTranscendLoader = true;

  var bundleId = '1f0cf102-c592-4eb4-834f-e07f2fe68ef1';

  // airgap matches the page's domain against data-sites and scopes its consent cookie to
  // that site and its subdomains, which covers Fern previews (*.docs.buildwithfern.com).
  // `localhost` is added only on localhost, so `fern docs dev` blocks the same
  // unclassified hosts production does.
  var host = location.hostname;
  var sites = 'postman.com buildwithfern.com';
  if (host === 'localhost' || host === '127.0.0.1') {
    sites += ' localhost';
  }

  // Fern's built-in PostHog posts to a first-party proxy (/learn/api/fern-docs/analytics/),
  // which airgap treats as Essential and never gates. `settings.require-analytics-consent`
  // in docs.yml keeps PostHog off until this reports Analytics consent. It stays off if
  // airgap never loads.
  window.fernAnalyticsConsent = false;

  // Transcend's ready-queue stub: airgap.js drains the queue once it initializes.
  var airgap = (self.airgap = self.airgap || {
    readyQueue: [],
    ready: function (callback) {
      this.readyQueue.push(callback);
    }
  });

  airgap.ready(function () {
    var ag = window.airgap;
    var syncAnalyticsConsent = function () {
      var granted = false;
      try {
        // Resolves "Auto" to the visitor's regime default and honors GPC opt-outs.
        granted = ag.isConsented(new Set(['Analytics'])) === true;
      } catch (e) {
        // Leave analytics off.
      }
      if (granted === window.fernAnalyticsConsent) {
        return;
      }
      window.fernAnalyticsConsent = granted;
      window.dispatchEvent(new Event('fern-analytics-consent'));
    };
    syncAnalyticsConsent();
    if (typeof ag.addEventListener === 'function') {
      ag.addEventListener('consent-change', syncAnalyticsConsent);
    }
  });

  // Open the consent manager's Shadow DOM so we can patch layout and hover issues in
  // Postman's shared cm.css (clipped button focus ring, border-color hover flash, and
  // the language list overlapping the footer).
  var CM_STYLE_OVERRIDES = [
    '.modal-container {',
    '  display: flex;',
    '  flex-direction: column;',
    '  overflow: hidden;',
    '  max-width: 460px;',
    '  max-height: 75vh;',
    '  padding: 20px 24px 16px 24px;',
    '  border: 1px solid rgba(0, 0, 0, 0.14);',
    '  border-radius: 12px;',
    '  background-color: #ffffff;',
    '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);',
    '  backdrop-filter: none;',
    '  -webkit-backdrop-filter: none;',
    '}',
    '.modal-container-inner {',
    '  display: flex;',
    '  flex-direction: column;',
    '  min-height: 0;',
    '  max-height: 100%;',
    '  padding-bottom: 0;',
    '  gap: 12px;',
    '}',
    '.inner-container {',
    '  flex: 1 1 auto;',
    '  min-height: 0;',
    '  overflow-y: auto;',
    '  margin-bottom: 0 !important;',
    '  padding: 2px 2px 4px 2px;',
    '}',
    '.footer-container {',
    '  position: relative;',
    '  bottom: auto;',
    '  left: auto;',
    '  flex-shrink: 0;',
    '  height: auto;',
    '  min-height: 20px;',
    '  padding: 4px 28px 0 28px;',
    '}',
    '.language-button {',
    '  top: 50%;',
    '  bottom: auto;',
    '  right: 0;',
    '  transform: translateY(-50%);',
    '}',
    '.language-button svg:hover {',
    '  fill: #111111 !important;',
    '  opacity: 0.7;',
    '}',
    '.accept-or-reject-all-button-row {',
    '  gap: 8px;',
    '  margin-top: 8px;',
    '}',
    '.accept-or-reject-all-button-row button:not(:first-of-type) {',
    '  margin-left: 0;',
    '}',
    '.button {',
    '  min-height: 34px;',
    '  width: auto;',
    '  flex: 1 1 0;',
    '  padding: 6px 10px;',
    '  border-radius: 6px;',
    '  background-color: #111111;',
    '  border: 1px solid #111111;',
    '  transition: none;',
    '}',
    '.button:hover {',
    '  background-color: #2e2e32;',
    '  border: 1px solid #2e2e32;',
    '}',
    '.fern-cm-secondary-button {',
    '  background-color: #ffffff;',
    '  border: 1px solid rgba(0, 0, 0, 0.22);',
    '  color: #111111;',
    '}',
    '.fern-cm-secondary-button .button-base-text {',
    '  color: #111111;',
    '}',
    '.fern-cm-secondary-button:hover {',
    '  background-color: #f3f3f5;',
    '  border: 1px solid rgba(0, 0, 0, 0.32);',
    '}',
    '.button-base-text {',
    '  transition: none;',
    '  white-space: nowrap;',
    '}',
    'button:focus, a:focus {',
    '  outline: none;',
    '}',
    'button:focus-visible, a:focus-visible {',
    '  outline: 2px solid rgba(51, 157, 255, 0.7);',
    '  outline-offset: 2px;',
    '}',
    '.switch.switch-checkbox:focus + .switch.switch-background .switch.switch-button,',
    '.toggle-label input:focus + span {',
    '  outline: none;',
    '}',
    '.switch.switch-checkbox:focus-visible + .switch.switch-background .switch.switch-button {',
    '  outline: 2px solid rgba(51, 157, 255, 0.7);',
    '  outline-offset: 2px;',
    '}',
    '.toggle-label input:focus-visible + span {',
    '  outline: 2px solid rgba(51, 157, 255, 0.7);',
    '  outline-offset: 1px;',
    '}',
    '.language-options-container {',
    '  height: auto;',
    '  gap: 2px;',
    '  padding-top: 8px;',
    '}',
    '.fern-cm-lang-title {',
    '  margin: 0 32px 4px 32px;',
    '  text-align: center;',
    '}',
    '.language-item-container {',
    '  padding: 6px 10px;',
    '}',
    '.complete-options-toggle-close, .do-not-sell-explainer-close {',
    '  top: 14px;',
    '  right: 14px;',
    '  width: 28px;',
    '  height: 28px;',
    '  padding: 0;',
    '  display: inline-flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  border-radius: 6px;',
    '  transition: none;',
    '}',
    '.complete-options-toggle-close:hover, .do-not-sell-explainer-close:hover {',
    '  background: rgba(0, 0, 0, 0.06) !important;',
    '  opacity: 1;',
    '}',
    '.fern-cm-back-button {',
    '  position: absolute;',
    '  top: 14px;',
    '  right: 46px;',
    '  width: 28px;',
    '  height: 28px;',
    '  padding: 0;',
    '  border: none;',
    '  border-radius: 6px;',
    '  background: transparent;',
    '  color: #111111;',
    '  cursor: pointer;',
    '  display: inline-flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  z-index: 2;',
    '}',
    '.fern-cm-back-button:hover {',
    '  background-color: rgba(0, 0, 0, 0.06);',
    '}',
    '.fern-cm-back-button-solo {',
    '  right: 14px;',
    '}',
    '.modal-container.fern-cm-has-back .bottom-menu-container button.bottom-menu-item,',
    '.modal-container.fern-cm-has-more-btn .bottom-menu-container button.bottom-menu-item,',
    '.modal-container.fern-cm-has-back .bottom-menu-container .bottom-menu-item-container:has(> button.bottom-menu-item),',
    '.modal-container.fern-cm-has-more-btn .bottom-menu-container .bottom-menu-item-container:has(> button.bottom-menu-item),',
    '.modal-container.fern-cm-is-lang .language-button {',
    '  display: none;',
    '}',
    '@media (min-width: 640px) {',
    '  .modal-container {',
    '    padding: 24px 28px 18px 28px;',
    '  }',
    '  .button {',
    '    flex: 1 1 0;',
    '    width: auto;',
    '  }',
    '  .accept-or-reject-all-button-row button:not(:first-of-type) {',
    '    margin-left: 0;',
    '  }',
    '}'
  ].join('\n');

  var BACK_ARROW_SVG =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M19 12H5"/>' +
    '<path d="M12 19l-7-7 7-7"/>' +
    '</svg>';

  var syncBackButton = function (root) {
    var tm = window.transcend;
    var viewState = tm && typeof tm.getViewState === 'function' ? tm.getViewState() : null;
    var modal = root.querySelector('.modal-container');
    var existing = root.getElementById('fern-cm-back-button');
    var isLangView = viewState === 'LanguageOptions';
    var showBack =
      viewState === 'CompleteOptionsToggles' ||
      viewState === 'CompleteOptions' ||
      isLangView;
    var showMoreBtn = viewState === 'AcceptOrRejectAll';
    if (modal) {
      modal.classList.toggle('fern-cm-has-back', showBack);
      modal.classList.toggle('fern-cm-has-more-btn', showMoreBtn);
      modal.classList.toggle('fern-cm-is-lang', isLangView);
    }
    var existingLangTitle = root.getElementById('fern-cm-lang-title');
    if (isLangView) {
      var inner = root.querySelector('.inner-container');
      var langBtn = root.querySelector('.language-button');
      var langTitleText =
        (langBtn && (langBtn.getAttribute('aria-label') || '').trim()) || 'Switch language';
      if (inner) {
        if (!existingLangTitle) {
          existingLangTitle = document.createElement('p');
          existingLangTitle.id = 'fern-cm-lang-title';
          existingLangTitle.setAttribute('role', 'heading');
          existingLangTitle.setAttribute('aria-level', '2');
          existingLangTitle.className = 'text-title fern-cm-lang-title';
          existingLangTitle.textContent = langTitleText;
          inner.insertBefore(existingLangTitle, inner.firstChild);
        } else if (existingLangTitle.textContent !== langTitleText) {
          existingLangTitle.textContent = langTitleText;
        }
      }
    } else if (existingLangTitle) {
      existingLangTitle.remove();
    }
    var existingMore = root.getElementById('fern-cm-more-choices-button');
    if (showMoreBtn) {
      var row = root.querySelector('.accept-or-reject-all-button-row');
      var nativeMore = root.querySelector('.bottom-menu-container button.bottom-menu-item');
      var label = (nativeMore && nativeMore.textContent && nativeMore.textContent.trim()) || 'More choices';
      if (row) {
        if (!existingMore) {
          existingMore = document.createElement('button');
          existingMore.id = 'fern-cm-more-choices-button';
          existingMore.type = 'button';
          existingMore.className = 'button fern-cm-secondary-button';
          var span = document.createElement('span');
          span.className = 'button-base-text';
          span.textContent = label;
          existingMore.appendChild(span);
          existingMore.addEventListener('click', function () {
            var target = root.querySelector('.bottom-menu-container button.bottom-menu-item');
            if (target) {
              target.click();
              return;
            }
            if (window.transcend && typeof window.transcend.showConsentManager === 'function') {
              window.transcend.showConsentManager({ viewState: 'CompleteOptionsToggles' });
            }
          });
          row.appendChild(existingMore);
        } else if (existingMore.firstChild && existingMore.firstChild.textContent !== label) {
          existingMore.firstChild.textContent = label;
        }
      }
    } else if (existingMore) {
      existingMore.remove();
    }
    if (!showBack) {
      if (existing) {
        existing.remove();
      }
      return;
    }
    if (!modal) {
      return;
    }
    var hasClose = Boolean(
      root.querySelector('.complete-options-toggle-close, .do-not-sell-explainer-close')
    );
    var btn = existing;
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'fern-cm-back-button';
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Go back');
      btn.title = 'Go back';
      btn.innerHTML = BACK_ARROW_SVG;
      btn.addEventListener('click', function () {
        var nativeBack = root.querySelector('.bottom-menu-container button.bottom-menu-item');
        if (nativeBack) {
          nativeBack.click();
          return;
        }
        if (window.transcend && typeof window.transcend.showConsentManager === 'function') {
          window.transcend.showConsentManager({ viewState: 'AcceptOrRejectAll' });
        }
      });
      modal.appendChild(btn);
    }
    btn.className = hasClose
      ? 'fern-cm-back-button'
      : 'fern-cm-back-button fern-cm-back-button-solo';
  };

  var injectConsentStyles = function () {
    var container = document.getElementById('transcend-consent-manager');
    var root = container && container.shadowRoot;
    if (!root) {
      return;
    }
    if (!root.getElementById('fern-transcend-ui-overrides')) {
      var style = document.createElement('style');
      style.id = 'fern-transcend-ui-overrides';
      style.textContent = CM_STYLE_OVERRIDES;
      root.appendChild(style);
    }
    syncBackButton(root);
    if (!root.__fernBackObserver && typeof MutationObserver === 'function') {
      root.__fernBackObserver = new MutationObserver(function () {
        syncBackButton(root);
      });
      root.__fernBackObserver.observe(root, { childList: true, subtree: true });
    }
  };

  var transcend = (self.transcend = self.transcend || {
    readyQueue: [],
    ready: function (callback) {
      this.readyQueue.push(callback);
    }
  });
  transcend.ready(injectConsentStyles);

  if (document.querySelector('script[src*="transcend-cdn.com"]')) {
    return;
  }

  var script = document.createElement('script');
  script.src = 'https://transcend-cdn.com/cm/' + bundleId + '/airgap.js';
  script.setAttribute('data-cfasync', 'false');
  script.setAttribute('data-local-sync', 'allow-network-observable');
  script.setAttribute('data-more-choices-view', 'CompleteOptionsToggles');
  script.setAttribute('data-ui-shadow-root', 'open');
  script.setAttribute('data-sites', sites);

  var firstScript = document.getElementsByTagName('script')[0];
  if (firstScript && firstScript.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    document.head.appendChild(script);
  }
})();
