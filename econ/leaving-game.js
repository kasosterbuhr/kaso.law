(() => {
  const params = new URLSearchParams(location.search);
  if (params.has('play') || params.has('present')) {
    location.replace('/econ/play.html' + location.search + location.hash);
  } else if (params.get('from') === 'play' || params.has('embed')) {
    location.replace('/econ/explorer.html' + location.search + location.hash);
  }
})();
