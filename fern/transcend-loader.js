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

  if (document.querySelector('script[src*="transcend-cdn.com"]')) {
    return;
  }

  var script = document.createElement('script');
  script.src = 'https://transcend-cdn.com/cm/' + bundleId + '/airgap.js';
  script.setAttribute('data-cfasync', 'false');
  script.setAttribute('data-local-sync', 'allow-network-observable');
  script.setAttribute('data-more-choices-view', 'CompleteOptionsToggles');
  script.setAttribute('data-sites', sites);

  var firstScript = document.getElementsByTagName('script')[0];
  if (firstScript && firstScript.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    document.head.appendChild(script);
  }
})();
