/* TerraLedger bootstrap + hash router */
(function (g) {
  'use strict';
  var AGRO = g.AGRO, U = AGRO.U, UI = AGRO.UI;

  function route() {
    var token = ++UI.token;
    var p = U.parseHash(), parts = p.parts;
    UI.markActive(p.path || '/');
    var run;
    try {
      if (!parts.length) run = UI.dashboard();
      else if (parts[0] === 'm') {
        var id = parts[1], second = parts[2] ? decodeURIComponent(parts[2]) : '';
        if (!id || !AGRO.modules[id]) run = UI.notFound(id ? 'Unknown module "' + id + '"' : 'Choose a module');
        else if (parts.length > 4) run = UI.notFound();
        else if (!second) run = UI.listView(id, p.query);
        else if (second === 'new') run = UI.formView(id, null);
        else if (second === 'analytics') run = UI.analyticsView(id);
        else if (parts[3] === 'edit') run = UI.formView(id, second);
        else if (parts[3]) run = UI.notFound();
        else run = UI.detailView(id, second);
      }
      else if (parts[0] === 'reports' && parts.length === 1) run = UI.reportsView();
      else if (parts[0] === 'search' && parts.length === 1) run = UI.searchView(p.query);
      else if (parts[0] === 'settings' && parts.length === 1) run = UI.settingsView();
      else if (parts[0] === 'about' && parts.length === 1) run = UI.aboutView();
      else run = UI.notFound();
    } catch (e) { run = Promise.reject(e); }
    Promise.resolve(run).then(function () {
      if (token === UI.token) { var v = U.qs('#view'); if (v && document.activeElement === document.body) v.focus({ preventScroll: true }); }
    }).catch(function (err) { if (token === UI.token) UI.error(err); });
  }

  function init() {
    var theme = U.storageGet('terraledger:theme', null);
    if (!theme) theme = g.matchMedia && g.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-density', U.storageGet('terraledger:density', 'comfortable'));
    UI.buildShell();
    UI.bindEvents();
    g.addEventListener('hashchange', route);
    g.addEventListener('unhandledrejection', function (e) { console.error(e.reason); });
    route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
