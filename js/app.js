(function boot(){
  applyTheme();
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  const start = location.hash.slice(1);
  state.view = PAGES[start] ? start : 'home';
  renderShell();
  render();
  UI.mq.addEventListener('change', function(){
    closePanel(true);
    renderShell();
    render();
  });
  window.addEventListener('hashchange', function(){
    const v = location.hash.slice(1);
    if (PAGES[v] && v !== state.view) go(v);
  });
  setInterval(function(){
    if (document.hidden || $('#layer')) return;
    if (state.view === 'home' || state.view === 'timetable') rerender();
  }, 60000);
  startSync();
  loadAcademic();
  if ('serviceWorker' in navigator && location.protocol !== 'file:'){
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(function(){}));
  }
})();
