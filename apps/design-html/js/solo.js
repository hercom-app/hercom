(function () {
  var params = new URLSearchParams(window.location.search);
  var solo = params.has("solo") || window.location.hash === "#solo";
  if (solo) {
    document.body.classList.add("solo");
  }
})();
