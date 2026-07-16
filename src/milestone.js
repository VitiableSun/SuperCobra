'use strict';

var sound = require('./sound');

var MILESTONE_INTERVAL = 3000;
var MESSAGE_DURATION = 2.0;

function createMilestone() {
  return { lastMileage: 0, message: '', messageTimer: 0 };
}

function formatMileage(px) {
  var s = String(px);
  if (s.length > 3) {
    return s.slice(0, s.length - 3) + ',' + s.slice(s.length - 3);
  }
  return s;
}

function updateMilestone(milestone, worldX, dt) {
  var mileage = Math.floor(worldX / MILESTONE_INTERVAL) * MILESTONE_INTERVAL;
  if (mileage > milestone.lastMileage) {
    milestone.lastMileage = mileage;
    milestone.message = formatMileage(mileage) + ' Miles Cleared';
    milestone.messageTimer = MESSAGE_DURATION;
    sound.play('milestone');
  }
  if (milestone.messageTimer > 0) {
    milestone.messageTimer = Math.max(0, milestone.messageTimer - dt);
    if (milestone.messageTimer === 0) {
      milestone.message = '';
    }
  }
}

function getMilestoneMessage(milestone) {
  return milestone.messageTimer > 0 ? milestone.message : '';
}

module.exports = {
  createMilestone,
  updateMilestone,
  getMilestoneMessage,
  formatMileage,
  MILESTONE_INTERVAL,
  MESSAGE_DURATION,
};
