'use strict';

var HS_KEY = 'superCobra_highScore';

function loadHighScore() {
  try {
    if (typeof localStorage === 'undefined') return 0;
    var val = localStorage.getItem(HS_KEY);
    if (val === null) return 0;
    var n = parseInt(val, 10);
    return isNaN(n) ? 0 : n;
  } catch (e) {
    return 0;
  }
}

function saveHighScore(score) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(HS_KEY, String(score));
  } catch (e) {}
}

module.exports = { loadHighScore, saveHighScore, HS_KEY };
