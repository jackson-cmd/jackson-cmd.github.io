// Sidebar avatar carousel: arrows, dots, left/right keys, swipe, and a click on the picture
// all move between the anime portrait(s) and the real photo, wrapping around.
(function () {
  var root = document.querySelector('.avatar-carousel');
  if (!root) return;
  var viewport = root.querySelector('.avatar-carousel__viewport');
  var track = root.querySelector('.avatar-carousel__track');
  var slides = Array.prototype.slice.call(track.children);
  var dots = Array.prototype.slice.call(root.querySelectorAll('.avatar-carousel__dot'));
  var n = slides.length;
  var i = 0;

  function go(k) {
    i = (k + n) % n;
    track.style.transform = 'translateX(' + (-100 * i) + '%)';
    slides.forEach(function (s, j) { s.setAttribute('aria-hidden', j === i ? 'false' : 'true'); });
    dots.forEach(function (d, j) { d.setAttribute('aria-current', j === i ? 'true' : 'false'); });
  }

  root.querySelector('.avatar-carousel__arrow--prev').addEventListener('click', function () { go(i - 1); });
  root.querySelector('.avatar-carousel__arrow--next').addEventListener('click', function () { go(i + 1); });
  dots.forEach(function (d, j) { d.addEventListener('click', function () { go(j); }); });
  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { go(i - 1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { go(i + 1); e.preventDefault(); }
  });

  var x0 = null, swiped = false;
  viewport.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; swiped = false; }, { passive: true });
  viewport.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 30) { swiped = true; go(dx < 0 ? i + 1 : i - 1); }
  });
  viewport.addEventListener('click', function () {
    if (swiped) { swiped = false; return; }
    go(i + 1);
  });

  go(0);
})();
