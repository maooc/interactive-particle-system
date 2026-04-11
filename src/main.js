import { SceneManager } from './scene/index.js';
import { ParticleSystem } from './particles/index.js';
import { InteractionController } from './controls/index.js';

class ParticleVisualizationApp {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.sceneManager = null;
    this.particleSystem = null;
    this.interactionController = null;
    
    this.clock = { startTime: 0, elapsedTime: 0, deltaTime: 0 };
    this.isRunning = false;
    this.animationId = null;
    
    this.init();
  }
  
  init() {
    try {
      this.sceneManager = new SceneManager(this.container);
      
      this.particleSystem = new ParticleSystem(
        this.sceneManager.getScene(),
        2000
      );
      
      this.interactionController = new InteractionController(
        this.sceneManager,
        this.particleSystem
      );
      
      this.clock.startTime = performance.now();
      this.isRunning = true;
      
      this.animate();
      
      console.log('粒子可视化应用已启动');
      console.log('粒子数量:', this.particleSystem.getParticleCount());
      
    } catch (error) {
      console.error('应用初始化失败:', error);
    }
  }
  
  animate() {
    if (!this.isRunning) return;
    
    this.animationId = requestAnimationFrame(() => this.animate());
    
    const currentTime = performance.now();
    const elapsedTime = (currentTime - this.clock.startTime) / 1000;
    this.clock.deltaTime = elapsedTime - this.clock.elapsedTime;
    this.clock.elapsedTime = elapsedTime;
    
    this.update(this.clock.elapsedTime, this.clock.deltaTime);
    this.render();
  }
  
  update(time, deltaTime) {
    this.sceneManager.updateLightPosition(deltaTime);
    
    this.particleSystem.update(time);
    
    this.interactionController.update();
  }
  
  render() {
    this.sceneManager.render();
  }
  
  stop() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
  }
  
  dispose() {
    this.stop();
    
    if (this.interactionController) {
      this.interactionController.dispose();
    }
    
    if (this.particleSystem) {
      this.particleSystem.dispose();
    }
    
    if (this.sceneManager) {
      const renderer = this.sceneManager.getRenderer();
      if (renderer) {
        renderer.dispose();
      }
    }
  }
}

let app = null;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    app = new ParticleVisualizationApp();
  });
} else {
  app = new ParticleVisualizationApp();
}

window.addEventListener('beforeunload', () => {
  if (app) {
    app.dispose();
  }
});

export { ParticleVisualizationApp };
