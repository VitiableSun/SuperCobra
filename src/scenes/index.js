'use strict';

function createSceneManager() {
  const scenes = {};
  let currentScene = null;

  function register(name, scene) {
    scenes[name] = scene;
  }

  function switchTo(name, state) {
    if (!scenes[name]) {
      throw new Error('Scene "' + name + '" is not registered');
    }
    currentScene = scenes[name];
    if (state) {
      state.scene = name;
    }
  }

  function getCurrent() {
    return currentScene;
  }

  function update(state, dt) {
    const prevScene = state.scene;
    if (currentScene && currentScene.update) {
      currentScene.update(state, dt);
    }
    if (state.scene !== prevScene && scenes[state.scene]) {
      currentScene = scenes[state.scene];
    }
  }

  function render(ctx, state) {
    if (currentScene && currentScene.render) {
      currentScene.render(ctx, state);
    }
  }

  return { register, switchTo, getCurrent, update, render };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createSceneManager };
} else {
  window.createSceneManager = createSceneManager;
}
