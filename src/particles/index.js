import * as THREE from 'three';

const vertexShader = `
  attribute float size;
  attribute vec3 customColor;
  attribute float highlight;
  varying vec3 vColor;
  varying float vHighlight;
  
  void main() {
    vColor = customColor;
    vHighlight = highlight;
    
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    
    float finalSize = size * (1.0 + highlight * 2.0);
    gl_PointSize = finalSize * (300.0 / -mvPosition.z);
    
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vHighlight;
  
  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    
    if (dist > 0.5) discard;
    
    float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
    
    vec3 finalColor = vColor;
    if (vHighlight > 0.5) {
      finalColor = mix(vColor, vec3(1.0, 1.0, 0.5), 0.5);
    }
    
    gl_FragColor = vec4(finalColor, alpha * 0.9);
  }
`;

export class ParticleSystem {
  constructor(scene, particleCount = 2000) {
    this.scene = scene;
    this.particleCount = particleCount;
    this.particles = null;
    this.geometry = null;
    this.material = null;
    this.originalPositions = [];
    this.animationData = [];
    this.ripples = [];
    this.hoveredIndex = -1;
    
    this.init();
  }
  
  init() {
    this.createParticles();
  }
  
  createParticles() {
    this.geometry = new THREE.BufferGeometry();
    
    const positions = new Float32Array(this.particleCount * 3);
    const colors = new Float32Array(this.particleCount * 3);
    const sizes = new Float32Array(this.particleCount);
    const highlights = new Float32Array(this.particleCount);
    
    const sphereRadius = 30;
    
    for (let i = 0; i < this.particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = sphereRadius * Math.cbrt(Math.random());
      
      const randomOffset = (Math.random() - 0.5) * 5;
      
      const x = r * Math.sin(phi) * Math.cos(theta) + randomOffset;
      const y = r * Math.sin(phi) * Math.sin(theta) + randomOffset;
      const z = r * Math.cos(phi) + randomOffset;
      
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      
      this.originalPositions.push({ x, y, z });
      
      const distance = Math.sqrt(x * x + y * y + z * z);
      const normalizedDistance = Math.min(distance / sphereRadius, 1);
      
      const color = this.getGradientColor(normalizedDistance);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      sizes[i] = Math.random() * 3 + 3;
      highlights[i] = 0;
      
      this.animationData.push({
        phase: Math.random() * Math.PI * 2,
        frequency: 0.5 + Math.random() * 1.5,
        amplitude: 0.5 + Math.random() * 1.5,
        baseSize: sizes[i]
      });
    }
    
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('customColor', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('highlight', new THREE.BufferAttribute(highlights, 1));
    
    this.material = new THREE.ShaderMaterial({
      uniforms: {},
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    
    this.particles = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.particles);
  }
  
  getGradientColor(t) {
    const warmColor = new THREE.Color(0xff4500);
    const midColor = new THREE.Color(0xff69b4);
    const coldColor = new THREE.Color(0x4169e1);
    
    let color = new THREE.Color();
    
    if (t < 0.5) {
      color.lerpColors(warmColor, midColor, t * 2);
    } else {
      color.lerpColors(midColor, coldColor, (t - 0.5) * 2);
    }
    
    return color;
  }
  
  update(time) {
    const positions = this.geometry.attributes.position.array;
    const sizes = this.geometry.attributes.size.array;
    
    for (let i = 0; i < this.particleCount; i++) {
      const data = this.animationData[i];
      const original = this.originalPositions[i];
      
      const offset = Math.sin(time * data.frequency + data.phase) * data.amplitude;
      
      positions[i * 3] = original.x + offset * 0.3;
      positions[i * 3 + 1] = original.y + Math.cos(time * data.frequency * 0.7 + data.phase) * data.amplitude * 0.3;
      positions[i * 3 + 2] = original.z + Math.sin(time * data.frequency * 0.5 + data.phase) * data.amplitude * 0.3;
      
      const breathe = 1 + Math.sin(time * 2 + data.phase) * 0.2;
      sizes[i] = data.baseSize * breathe;
    }
    
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.size.needsUpdate = true;
    
    this.updateRipples(time);
  }
  
  setHoveredIndex(index) {
    const highlights = this.geometry.attributes.highlight.array;
    
    if (this.hoveredIndex !== -1 && this.hoveredIndex !== index) {
      highlights[this.hoveredIndex] = 0;
    }
    
    this.hoveredIndex = index;
    
    if (index !== -1) {
      highlights[index] = 1;
    }
    
    this.geometry.attributes.highlight.needsUpdate = true;
  }
  
  createRipple(position) {
    const rippleParticleCount = 80;
    const rippleGeometry = new THREE.BufferGeometry();
    const ripplePositions = new Float32Array(rippleParticleCount * 3);
    const rippleColors = new Float32Array(rippleParticleCount * 3);
    
    const color = new THREE.Color(0x00ffff);
    
    for (let i = 0; i < rippleParticleCount; i++) {
      ripplePositions[i * 3] = position.x;
      ripplePositions[i * 3 + 1] = position.y;
      ripplePositions[i * 3 + 2] = position.z;
      
      rippleColors[i * 3] = color.r;
      rippleColors[i * 3 + 1] = color.g;
      rippleColors[i * 3 + 2] = color.b;
    }
    
    rippleGeometry.setAttribute('position', new THREE.BufferAttribute(ripplePositions, 3));
    rippleGeometry.setAttribute('color', new THREE.BufferAttribute(rippleColors, 3));
    
    const rippleMaterial = new THREE.PointsMaterial({
      size: 6,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    
    const ripple = new THREE.Points(rippleGeometry, rippleMaterial);
    this.scene.add(ripple);
    
    const directions = [];
    for (let i = 0; i < rippleParticleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      directions.push({
        x: Math.sin(phi) * Math.cos(theta),
        y: Math.sin(phi) * Math.sin(theta),
        z: Math.cos(phi)
      });
    }
    
    this.ripples.push({
      mesh: ripple,
      origin: position.clone(),
      directions: directions,
      age: 0,
      maxAge: 1.5,
      speed: 30
    });
  }
  
  updateRipples(deltaTime) {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const ripple = this.ripples[i];
      ripple.age += deltaTime;
      
      if (ripple.age >= ripple.maxAge) {
        this.scene.remove(ripple.mesh);
        ripple.mesh.geometry.dispose();
        ripple.mesh.material.dispose();
        this.ripples.splice(i, 1);
        continue;
      }
      
      const positions = ripple.mesh.geometry.attributes.position.array;
      const progress = ripple.age / ripple.maxAge;
      const radius = progress * ripple.speed;
      
      for (let j = 0; j < ripple.directions.length; j++) {
        const dir = ripple.directions[j];
        positions[j * 3] = ripple.origin.x + dir.x * radius;
        positions[j * 3 + 1] = ripple.origin.y + dir.y * radius;
        positions[j * 3 + 2] = ripple.origin.z + dir.z * radius;
      }
      
      ripple.mesh.geometry.attributes.position.needsUpdate = true;
      ripple.mesh.material.opacity = 1 - progress;
    }
  }
  
  getParticles() {
    return this.particles;
  }
  
  getGeometry() {
    return this.geometry;
  }
  
  getParticleCount() {
    return this.particleCount;
  }
  
  dispose() {
    if (this.particles) {
      this.scene.remove(this.particles);
      this.geometry.dispose();
      this.material.dispose();
    }
    
    this.ripples.forEach(ripple => {
      this.scene.remove(ripple.mesh);
      ripple.mesh.geometry.dispose();
      ripple.mesh.material.dispose();
    });
    this.ripples = [];
  }
}
