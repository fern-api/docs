/**
 * Reo.dev tracking beacon (website and docs variant) for buildwithfern.com/learn,
 * gated on Transcend consent (airgap.js, loaded by fern/transcend-loader.js).
 *
 * - Loads reo.js only after Transcend reports Analytics consent (honoring
 *   opt-in regimes and GPC).
 * - Enables enableThirdPartyTracking (Delivr / usbrowserspeed pixels) only
 *   when Advertising and SaleOfInfo are also consented.
 * - Listens to airgap's `consent-change` event and calls `Reo.unload()` on
 *   opt-out to tear down listeners, remove third-party pixels, and clear
 *   Reo's cookies.
 * - If transcend-loader.js is removed from docs.yml (the consent kill switch),
 *   falls back to loading Reo directly. If transcend-loader.js ran but airgap
 *   is blocked (e.g. ad blocker), stays off (fail-closed).
 *
 * Transcend hosts required (Production bundle), each as a plain host entry.
 * airgap.js builds its CSP from host entries only and skips regex entries, so a
 * host entered as a regex stays blocked even with consent:
 *   - static.reo.dev (Analytics)
 *   - api.reo.dev (Analytics)
 *   - cdn.sitelytics.tech (Advertising, Analytics, SaleOfInfo; third-party mode)
 *   - usbrowserspeed.com (already classified in Postman's bundle)
 */
(function () {
  'use strict';

  // Fern can re-run `afterInteractive` scripts on client-side navigation.
  if (window.__fernReoConsentLoader) {
    return;
  }
  window.__fernReoConsentLoader = true;

  var CLIENT_ID = 'dbc3af4bd3df342';
  var SCRIPT_SRC = 'https://static.reo.dev/' + CLIENT_ID + '/reo.js';
  var consentGated =
    window.__fernTranscendLoader === true || typeof window.airgap !== 'undefined';

  var scriptLoading = false;
  var active = false;
  var activeThirdParty = false;

  var startReo = function (allowThirdParty) {
    if (window.Reo && typeof window.Reo.init === 'function') {
      if (active && activeThirdParty === allowThirdParty) {
        return;
      }
      if (active && typeof window.Reo.unload === 'function') {
        window.Reo.unload();
      }
      window.reoScriptInitialised = true;
      window.Reo.init({
        clientID: CLIENT_ID,
        enableThirdPartyTracking: allowThirdParty
      });
      active = true;
      activeThirdParty = allowThirdParty;
      return;
    }
    if (scriptLoading) {
      return;
    }
    scriptLoading = true;
    var s = document.createElement('script');
    s.src = SCRIPT_SRC;
    s.defer = true;
    s.onload = function () {
      scriptLoading = false;
      if (consentGated) {
        sync();
      } else {
        startReo(true);
      }
    };
    s.onerror = function () {
      scriptLoading = false;
    };
    document.head.appendChild(s);
  };

  var stopReo = function () {
    if (!active && !window.reoScriptInitialised) {
      return;
    }
    if (window.Reo && typeof window.Reo.unload === 'function') {
      window.Reo.unload();
    }
    active = false;
    activeThirdParty = false;
  };

  var sync = function () {
    var ag = window.airgap;
    var analyticsGranted = false;
    var thirdPartyGranted = false;
    try {
      analyticsGranted = Boolean(ag) && ag.isConsented(new Set(['Analytics'])) === true;
      thirdPartyGranted =
        analyticsGranted &&
        ag.isConsented(new Set(['Advertising', 'SaleOfInfo'])) === true;
    } catch (e) {
      analyticsGranted = false;
      thirdPartyGranted = false;
    }
    if (analyticsGranted) {
      startReo(thirdPartyGranted);
    } else {
      stopReo();
    }
  };

  if (!consentGated) {
    startReo(true);
    return;
  }

  var airgap = (self.airgap = self.airgap || {
    readyQueue: [],
    ready: function (callback) {
      this.readyQueue.push(callback);
    }
  });

  airgap.ready(function () {
    sync();
    var ag = window.airgap;
    if (ag && typeof ag.addEventListener === 'function') {
      ag.addEventListener('consent-change', sync);
    }
  });
})();

