import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class InteractionController {
  constructor(sceneManager, particleSystem) {
    this.sceneManager = sceneManager;
    this.particleSystem = particleSystem;
    this.camera = sceneManager.getCamera();
    this.renderer = sceneManager.getRenderer();
    this.scene = sceneManager.getScene();
    
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.hoveredParticleIndex = -1;
    this.raycaster.params.Points.threshold = 3;
    
    this.infoPanel = document.getElementById('info-panel');
    this.particleIndexEl = document.getElementById('particle-index');
    this.particlePositionEl = document.getElementById('particle-position');
    
    this.init();
  }
  
  init() {
    this.setupOrbitControls();
    this.setupMouseEvents();
  }
  
  setupOrbitControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    
    this.controls.enableZoom = true;
    this.controls.zoomSpeed = 1.0;
    this.controls.minDistance = 20;
    this.controls.maxDistance = 150;
    
    this.controls.enablePan = true;
    this.controls.panSpeed = 1.0;
    
    this.controls.rotateSpeed = 0.8;
    
    this.controls.autoRotate = false;
  }
  
  setupMouseEvents() {
    this.renderer.domElement.addEventListener('mousemove', (event) => {
      this.onMouseMove(event);
    });
    
    this.renderer.domElement.addEventListener('click', (event) => {
      this.onClick(event);
    });
    
    this.renderer.domElement.style.cursor = 'crosshair';
  }
  
  onMouseMove(event) {
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    
    this.checkIntersection(event.clientX, event.clientY);
  }
  
  checkIntersection(mouseX, mouseY) {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    const particles = this.particleSystem.getParticles();
    const intersects = this.raycaster.intersectObject(particles);
    
    if (intersects.length > 0) {
      const intersect = intersects[0];
      const index = intersect.index;
      
      if (index !== this.hoveredParticleIndex) {
        this.hoveredParticleIndex = index;
        this.particleSystem.setHoveredIndex(index);
        this.showInfoPanel(index, intersect.point, mouseX, mouseY);
      }
      
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      if (this.hoveredParticleIndex !== -1) {
        this.particleSystem.setHoveredIndex(-1);
        this.hoveredParticleIndex = -1;
        this.hideInfoPanel();
      }
      
      this.renderer.domElement.style.cursor = 'crosshair';
    }
  }
  
  showInfoPanel(index, position, mouseX, mouseY) {
    this.particleIndexEl.textContent = index;
    this.particlePositionEl.textContent = 
      `X: ${position.x.toFixed(2)}, Y: ${position.y.toFixed(2)}, Z: ${position.z.toFixed(2)}`;
    
    this.infoPanel.classList.remove('hidden');
    
    const panelWidth = this.infoPanel.offsetWidth;
    const panelHeight = this.infoPanel.offsetHeight;
    
    let left = mouseX + 15;
    let top = mouseY + 15;
    
    if (left + panelWidth > window.innerWidth) {
      left = mouseX - panelWidth - 15;
    }
    
    if (top + panelHeight > window.innerHeight) {
      top = mouseY - panelHeight - 15;
    }
    
    this.infoPanel.style.left = `${left}px`;
    this.infoPanel.style.top = `${top}px`;
  }
  
  hideInfoPanel() {
    this.infoPanel.classList.add('hidden');
  }
  
  onClick(event) {
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    const particles = this.particleSystem.getParticles();
    const intersects = this.raycaster.intersectObject(particles);
    
    let clickPosition;
    
    if (intersects.length > 0) {
      clickPosition = intersects[0].point;
    } else {
      const targetPoint = new THREE.Vector3();
      const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
      const planeX = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
      const planeY = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      
      if (this.raycaster.ray.intersectPlane(planeZ, targetPoint)) {
        clickPosition = targetPoint;
      } else if (this.raycaster.ray.intersectPlane(planeX, targetPoint)) {
        clickPosition = targetPoint;
      } else if (this.raycaster.ray.intersectPlane(planeY, targetPoint)) {
        clickPosition = targetPoint;
      } else {
        clickPosition = new THREE.Vector3(0, 0, 0);
      }
    }
    
    this.particleSystem.createRipple(clickPosition);
  }
  
  update() {
    this.controls.update();
  }
  
  dispose() {
    this.controls.dispose();
  }
}
