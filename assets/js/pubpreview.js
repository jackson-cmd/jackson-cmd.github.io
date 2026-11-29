// Play publication previews only while they are on screen.
(function () {
  var vids = document.querySelectorAll('.pub-preview video');
  if (!vids.length || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { var p = e.target.play(); if (p && p.catch) p.catch(function () {}); }
      else { e.target.pause(); }
    });
  }, { rootMargin: '100px' });
  vids.forEach(function (v) { io.observe(v); });
})();
