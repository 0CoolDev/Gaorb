import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

interface EnhancedGalaxyVisualizationProps {
  className?: string;
  theme?: {
    primaryColor: string;
    secondaryColor: string;
    particleDensity: number;
    rotationSpeed: number;
    bloomIntensity: number;
  };
  onParticleInteraction?: (x: number, y: number) => void;
  gravityWells?: Array<{ x: number; y: number; strength: number }>;
  timeOfDay?: 'dawn' | 'day' | 'dusk' | 'night';
}

export default function EnhancedGalaxyVisualization({ 
  className = '', 
  theme,
  onParticleInteraction,
  gravityWells = [],
  timeOfDay = 'night'
}: EnhancedGalaxyVisualizationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<any>(null);
  const animationIdRef = useRef<number | null>(null);
  const [cursorTrails, setCursorTrails] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [showMeteors, setShowMeteors] = useState(false);

  const lastTrailRef = useRef<number>(0);
  
  const createCursorTrail = useCallback((x: number, y: number) => {
    const now = Date.now();
    if (now - lastTrailRef.current < 100) return;
    lastTrailRef.current = now;
    
    const id = now + Math.random();
    requestAnimationFrame(() => {
      setCursorTrails(prev => {
        if (prev.length > 10) return prev;
        const newTrails = [...prev, { id, x, y }];
        setTimeout(() => {
          setCursorTrails(current => current.filter(trail => trail.id !== id));
        }, 1000);
        return newTrails;
      });
    });
  }, []);

  const triggerMeteorShower = useCallback(() => {
    setShowMeteors(true);
    setTimeout(() => setShowMeteors(false), 3000);
  }, []);

  useEffect(() => {
    const lastInteractionRef = { current: 0 };
    const mouseMoveQueue = { current: [] as { x: number, y: number }[] };
    let frameId: number;

    const processMouseEvents = () => {
      if (mouseMoveQueue.current.length === 0) {
        frameId = requestAnimationFrame(processMouseEvents);
        return;
      }

      const now = Date.now();
      if (now - lastInteractionRef.current < 50) {
        frameId = requestAnimationFrame(processMouseEvents);
        return;
      }

      const event = mouseMoveQueue.current[mouseMoveQueue.current.length - 1];
      mouseMoveQueue.current = [];
      lastInteractionRef.current = now;

      if (Math.random() < 0.05) {
        createCursorTrail(event.x, event.y);
      }
      
      if (onParticleInteraction) {
        onParticleInteraction(event.x, event.y);
      }

      frameId = requestAnimationFrame(processMouseEvents);
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouseMoveQueue.current.push({ x: e.clientX, y: e.clientY });
    };

    frameId = requestAnimationFrame(processMouseEvents);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [createCursorTrail, onParticleInteraction]);

  useEffect(() => {
    if (!containerRef.current) return;

    const dispose = new Set<() => void>();
    let isActive = true;

    useEffect(() => {
    if (!containerRef.current) return;

    const dispose = new Set<() => void>();
    let isActive = true;
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true,
      powerPreference: 'high-performance'
    });

    const initThreeJS = async () => {
      const modules = await Promise.all([
        import('three/examples/jsm/controls/OrbitControls.js'),
        import('three/examples/jsm/postprocessing/EffectComposer.js'),
        import('three/examples/jsm/postprocessing/RenderPass.js'),
        import('three/examples/jsm/postprocessing/UnrealBloomPass.js')
      ]);

      const [
        { OrbitControls },
        { EffectComposer },
        { RenderPass },
        { UnrealBloomPass }
      ] = modules;

      if (!containerRef.current) return;

      const holder = containerRef.current;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      holder.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
      camera.position.set(0, 0.2, 3.6);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.enablePan = false;
      controls.enableZoom = false;
      controls.autoRotate = true;
      controls.autoRotateSpeed = theme?.rotationSpeed || 0.6;

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      // Professional-grade bloom with multiple passes for cinematic quality
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight), 
        theme?.bloomIntensity || 2.2, // Cinematic bloom intensity
        1.2, // Wide radius for atmospheric glow
        0.05  // Low threshold for maximum glow
      );
      composer.addPass(bloom);

      // Time-based color adjustments
      const getTimeColors = () => {
        switch (timeOfDay) {
          case 'dawn':
            return {
              ambient: 0xffddaa,
              key: 0xffeedd,
              intensity: 0.7
            };
          case 'day':
            return {
              ambient: 0xffffff,
              key: 0xaaccff,
              intensity: 0.8
            };
          case 'dusk':
            return {
              ambient: 0xffaa88,
              key: 0xff6644,
              intensity: 0.6
            };
          default: // night
            return {
              ambient: 0x8888ff,
              key: 0x88aaff,
              intensity: 0.6
            };
        }
      };

      function circleTexture() {
        const s = 512; // Higher resolution for 4K
        const c = document.createElement('canvas');
        c.width = s; 
        c.height = s;
        const g = c.getContext('2d');
        if (!g) return null;
        
        const grd = g.createRadialGradient(s/2, s/2, 0, s/2, s/2, s/2);
        grd.addColorStop(0.0, 'rgba(255,255,255,1)');
        grd.addColorStop(0.3, 'rgba(255,255,255,0.85)');
        grd.addColorStop(0.6, 'rgba(255,255,255,0.25)');
        grd.addColorStop(1.0, 'rgba(255,255,255,0)');
        g.fillStyle = grd;
        g.beginPath();
        g.arc(s/2, s/2, s/2, 0, Math.PI*2);
        g.fill();
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }

      function galaxyColor(t: number, customPrimary?: string, customSecondary?: string) {
        const stops = [
          new THREE.Color(customPrimary || theme?.primaryColor || '#c8a6ff'),
          new THREE.Color(customSecondary || theme?.secondaryColor || '#7aa2ff'),
          new THREE.Color('#2dd4ff'),
          new THREE.Color('#6ef3c1'),
          new THREE.Color('#ff7ad9'),
          new THREE.Color('#ffd166')
        ];
        const n = stops.length - 1;
        const i = Math.floor(t * n);
        const f = t * n - i;
        return stops[i].clone().lerp(stops[i+1] || stops[n], f);
      }

      const root = new THREE.Group();
      scene.add(root);

      const sphereGroup = new THREE.Group();
      root.add(sphereGroup);

      // Ultra-high particle count for cinematic galaxy visualization
      const count = theme?.particleDensity || 25000; // Cinematic particle density
      const radius = 1.5;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        const r = radius + (Math.random() - 0.5) * 0.15; // More depth variation
        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = r * Math.cos(phi);
        const z = r * Math.sin(phi) * Math.sin(theta);
        positions[i*3] = x;
        positions[i*3+1] = y;
        positions[i*3+2] = z;
        const col = galaxyColor(Math.random());
        colors[i*3] = col.r;
        colors[i*3+1] = col.g;
        colors[i*3+2] = col.b;
        // Ultra-realistic particle size distribution mimicking stellar formation
        const sizeType = Math.random();
        if (sizeType < 0.6) {
          sizes[i] = 2 + Math.pow(Math.random(), 4) * 15; // Dust particles
        } else if (sizeType < 0.85) {
          sizes[i] = 8 + Math.pow(Math.random(), 3) * 25; // Gas clouds
        } else if (sizeType < 0.95) {
          sizes[i] = 15 + Math.pow(Math.random(), 2) * 40; // Proto-stars
        } else {
          sizes[i] = 25 + Math.random() * 60; // Massive stars
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

      // Premium PointsMaterial with advanced features for stunning nebula effect
      const mat = new THREE.PointsMaterial({
        size: 0.012,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        map: (() => {
          // Create advanced procedural nebula texture
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 128;
          const ctx = canvas.getContext('2d')!;
          
          // Create radial gradient with multiple color stops for nebula effect
          const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
          gradient.addColorStop(0, 'rgba(255,255,255,1)');
          gradient.addColorStop(0.2, 'rgba(255,200,255,0.8)');
          gradient.addColorStop(0.4, 'rgba(150,100,255,0.6)');
          gradient.addColorStop(0.6, 'rgba(100,150,255,0.4)');
          gradient.addColorStop(0.8, 'rgba(50,100,200,0.2)');
          gradient.addColorStop(1, 'rgba(0,50,100,0)');
          
          ctx.fillStyle = gradient;
          ctx.fillRect(0, 0, 128, 128);
          
          // Add noise for texture
          const imageData = ctx.getImageData(0, 0, 128, 128);
          for (let i = 0; i < imageData.data.length; i += 4) {
            const noise = Math.random() * 0.1;
            imageData.data[i] *= (1 - noise);
            imageData.data[i + 1] *= (1 - noise);
            imageData.data[i + 2] *= (1 - noise);
          }
          ctx.putImageData(imageData, 0, 0);
          
          const texture = new THREE.CanvasTexture(canvas);
          texture.needsUpdate = true;
          return texture;
        })(),
        sizeAttenuation: true,
        opacity: 0.95
      });

      const points = new THREE.Points(geo, mat);
      sphereGroup.add(points);

      function makeRing(r: number, tiltX: number, tiltY: number, density: number, sizeMult: number, speed: number, opacity = 1.0) {
        const g = new THREE.BufferGeometry();
        const n = density;
        const pos = new Float32Array(n * 3);
        const col = new Float32Array(n * 3);
        const sz = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2 + Math.random() * 0.02;
          const x = r * Math.cos(a);
          const y = (Math.random() - 0.5) * 0.06;
          const z = r * Math.sin(a);
          pos[i*3] = x;
          pos[i*3+1] = y;
          pos[i*3+2] = z;
          const c = galaxyColor(0.6 + 0.4 * Math.random());
          col[i*3] = c.r;
          col[i*3+1] = c.g;
          col[i*3+2] = c.b;
          sz[i] = 12 * sizeMult + Math.random() * 24 * sizeMult;
        }
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        g.setAttribute('size', new THREE.BufferAttribute(sz, 1));
        // Premium ring material with enhanced visual effects
        const m = new THREE.PointsMaterial({
          size: 0.018 * sizeMult,
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          map: (() => {
            // Create advanced ring texture with energy patterns
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 64;
            const ctx = canvas.getContext('2d')!;
            
            // Multi-layer gradient for cosmic ring effect
            const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
            gradient.addColorStop(0, 'rgba(255,255,255,1)');
            gradient.addColorStop(0.1, 'rgba(255,150,255,0.9)');
            gradient.addColorStop(0.3, 'rgba(200,100,255,0.7)');
            gradient.addColorStop(0.5, 'rgba(150,200,255,0.5)');
            gradient.addColorStop(0.7, 'rgba(100,150,255,0.3)');
            gradient.addColorStop(0.9, 'rgba(50,100,255,0.1)');
            gradient.addColorStop(1, 'rgba(0,0,0,0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 64, 64);
            
            // Add energy patterns
            ctx.globalCompositeOperation = 'screen';
            ctx.strokeStyle = 'rgba(255,255,255,0.3)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 8; i++) {
              const angle = (i / 8) * Math.PI * 2;
              ctx.beginPath();
              ctx.moveTo(32 + Math.cos(angle) * 10, 32 + Math.sin(angle) * 10);
              ctx.lineTo(32 + Math.cos(angle) * 25, 32 + Math.sin(angle) * 25);
              ctx.stroke();
            }
            
            const texture = new THREE.CanvasTexture(canvas);
            texture.needsUpdate = true;
            return texture;
          })(),
          sizeAttenuation: true,
          opacity: opacity
        });
        const p = new THREE.Points(g, m);
        p.rotation.x = tiltX;
        p.rotation.y = tiltY;
        p.userData.speed = speed;
        return p;
      }

      // Ultra-cinematic multi-layer nebula with cosmic dust clouds
      const ring1 = makeRing(1.8, Math.PI * 0.25, 0.2, 4500, 1.6, 0.25, 0.95); // Core nebula
      const ring2 = makeRing(2.4, -Math.PI * 0.15, 0.9, 4000, 1.4, -0.18, 0.85); // Inner spiral
      const ring3 = makeRing(3.0, Math.PI * 0.35, -0.6, 3500, 1.2, 0.12, 0.75); // Mid-layer
      const ring4 = makeRing(3.8, Math.PI * 0.45, 0.4, 3000, 1.0, -0.08, 0.65); // Outer spiral
      const ring5 = makeRing(4.6, -Math.PI * 0.55, -0.3, 2500, 0.9, 0.05, 0.55); // Dust lane
      const ring6 = makeRing(5.4, Math.PI * 0.65, 0.7, 2000, 0.8, -0.03, 0.45); // Stellar nursery
      const ring7 = makeRing(6.2, -Math.PI * 0.75, -0.5, 1600, 0.7, 0.02, 0.35); // Outer halo
      const ring8 = makeRing(7.0, Math.PI * 0.85, 0.8, 1200, 0.6, -0.01, 0.25); // Cosmic edge
      root.add(ring1, ring2, ring3, ring4, ring5, ring6, ring7, ring8);

      // Enhanced lighting based on time of day with more atmospheric depth
      const timeColors = getTimeColors();
      const ambient = new THREE.AmbientLight(timeColors.ambient, timeColors.intensity * 0.8);
      scene.add(ambient);
      const key = new THREE.PointLight(timeColors.key, 12, 15);
      key.position.set(4, 3, 3);
      scene.add(key);

      // Ultra-cinematic lighting system with dynamic stellar phenomena
      const dynamicLights: THREE.PointLight[] = [];
      const lightConfigs = [
        { color: 0x6644ff, intensity: 10, distance: 18, pos: [-5, -4, 6], type: 'pulsar' },
        { color: 0xff44aa, intensity: 9, distance: 16, pos: [4, -5, -4], type: 'nebula' },
        { color: 0x44ffaa, intensity: 8, distance: 14, pos: [-3, 6, 3], type: 'stellar' },
        { color: 0xffaa44, intensity: 7, distance: 12, pos: [5, 3, -5], type: 'giant' },
        { color: 0xaa44ff, intensity: 6, distance: 10, pos: [-4, -2, 4], type: 'binary' },
        { color: 0x44aaff, intensity: 8, distance: 13, pos: [2, -4, 5], type: 'nursery' },
        { color: 0xff6644, intensity: 5, distance: 8, pos: [6, 1, -2], type: 'dwarf' },
        { color: 0x66ff44, intensity: 4, distance: 7, pos: [-1, -5, 2], type: 'cluster' }
      ];
      
      lightConfigs.forEach((config, index) => {
        const pointLight = new THREE.PointLight(config.color, config.intensity, config.distance);
        pointLight.position.set(...config.pos);
        pointLight.userData = { type: config.type, originalIntensity: config.intensity, index };
        scene.add(pointLight);
        dynamicLights.push(pointLight);
      });

      const mouse = new THREE.Vector2(0, 0);
      const handlePointerMove = (e: PointerEvent) => {
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener('pointermove', handlePointerMove);

      const resize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer.setSize(w, h);
        bloom.setSize(w, h);
      };
      window.addEventListener('resize', resize);

      let t = 0;
      const animate = () => {
        animationIdRef.current = requestAnimationFrame(animate);
        t += 0.003 * (theme?.rotationSpeed || 1.0);
        
        sphereGroup.rotation.y += 0.003 * (theme?.rotationSpeed || 1.0);
        sphereGroup.rotation.x = Math.sin(t * 0.7) * 0.12;
        
        // Enhanced mouse interaction with gravity wells
        root.position.x = mouse.x * 0.08;
        root.position.y = -mouse.y * 0.06;
        
        // Apply gravity well effects
        gravityWells.forEach(well => {
          const force = well.strength * 0.01;
          root.position.x += Math.sin(t + well.x) * force;
          root.position.y += Math.cos(t + well.y) * force;
        });
        
        // Update all rings with dynamic rotation
        [ring1, ring2, ring3, ring4, ring5, ring6, ring7, ring8].forEach(ring => {
          ring.rotation.z += ring.userData.speed * 0.012;
        });
        
        // Dynamic size pulsing for living nebula effect
        if (points.material instanceof THREE.PointsMaterial) {
          const pulse = Math.sin(t * 0.5) * 0.003 + 0.012;
          points.material.size = pulse;
        }
        
        // Dynamic ring effects with enhanced cosmic behavior
        [ring1, ring2, ring3, ring4, ring5, ring6, ring7, ring8].forEach((ring, index) => {
          if (ring.material instanceof THREE.PointsMaterial) {
            const ringPulse = Math.sin(t * 0.8 + index * 0.5) * 0.007 + 0.020;
            ring.material.size = ringPulse * (1.6 - index * 0.12);
            
            // Enhanced opacity pulsing with cosmic breathing effect
            const breathingRate = 0.2 + index * 0.05;
            const opacityPulse = Math.sin(t * breathingRate + index * 0.8) * 0.15;
            const baseOpacity = 0.95 - index * 0.08;
            ring.material.opacity = Math.max(0.15, baseOpacity + opacityPulse);
            
            // Color temperature shifting for stellar evolution effect
            const colorShift = Math.sin(t * 0.1 + index * 1.2) * 0.02;
            ring.material.opacity = Math.max(0.15, baseOpacity + opacityPulse + colorShift);
          }
        });
        
        // Dynamic stellar phenomena lighting effects
        dynamicLights.forEach((light, index) => {
          const time = t + index * 0.5;
          switch (light.userData.type) {
            case 'pulsar':
              // Rapid pulsing like a neutron star
              light.intensity = light.userData.originalIntensity * (0.3 + Math.sin(time * 8) * 0.7);
              break;
            case 'nebula':
              // Slow breathing nebula glow
              light.intensity = light.userData.originalIntensity * (0.7 + Math.sin(time * 0.3) * 0.3);
              break;
            case 'binary':
              // Binary star system flicker
              light.intensity = light.userData.originalIntensity * (0.5 + Math.sin(time * 2) * Math.sin(time * 3.7) * 0.5);
              break;
            case 'giant':
              // Red giant variable brightness
              light.intensity = light.userData.originalIntensity * (0.6 + Math.sin(time * 0.7) * 0.4);
              break;
            case 'stellar':
              // Young stellar object fluctuation
              light.intensity = light.userData.originalIntensity * (0.4 + Math.random() * 0.3 + Math.sin(time * 1.5) * 0.3);
              break;
            case 'nursery':
              // Star-forming region activity
              light.intensity = light.userData.originalIntensity * (0.5 + Math.sin(time * 0.8) * Math.sin(time * 1.3) * 0.5);
              break;
            default:
              // Standard stellar variation
              light.intensity = light.userData.originalIntensity * (0.8 + Math.sin(time * 0.5 + index) * 0.2);
          }
        });
        
        // Add cosmic dust clouds with procedural generation
        if (Math.random() < 0.003) {
          const dustCloud = new THREE.Group();
          const dustCount = 200 + Math.random() * 300;
          const dustGeo = new THREE.BufferGeometry();
          const dustPositions = new Float32Array(dustCount * 3);
          const dustColors = new Float32Array(dustCount * 3);
          
          for (let i = 0; i < dustCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 0.5 + Math.random() * 2;
            dustPositions[i * 3] = Math.cos(angle) * radius;
            dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 0.3;
            dustPositions[i * 3 + 2] = Math.sin(angle) * radius;
            
            // Dust cloud colors - browns and oranges
            const dustBrightness = 0.3 + Math.random() * 0.4;
            dustColors[i * 3] = dustBrightness * (0.6 + Math.random() * 0.4);
            dustColors[i * 3 + 1] = dustBrightness * (0.4 + Math.random() * 0.3);
            dustColors[i * 3 + 2] = dustBrightness * (0.2 + Math.random() * 0.2);
          }
          
          dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
          dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
          
          const dustMat = new THREE.PointsMaterial({
            size: 0.008,
            vertexColors: true,
            transparent: true,
            opacity: 0.3,
            blending: THREE.AdditiveBlending
          });
          
          const dustPoints = new THREE.Points(dustGeo, dustMat);
          dustCloud.add(dustPoints);
          dustCloud.position.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 10);
          root.add(dustCloud);
          
          // Remove dust cloud after some time
          setTimeout(() => {
            root.remove(dustCloud);
            dustCloud.clear();
          }, 15000 + Math.random() * 10000);
        }
        
        controls.update();
        composer.render();
      };

      resize();
      animate();

      sceneRef.current = {
        renderer,
        scene,
        camera,
        controls,
        handlePointerMove,
        resize,
        triggerMeteorShower
      };
    };

    initThreeJS().catch(console.error);

    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
      
      if (sceneRef.current) {
        const { renderer, handlePointerMove, resize } = sceneRef.current;
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('resize', resize);
        
        if (containerRef.current && renderer?.domElement) {
          try {
            containerRef.current.removeChild(renderer.domElement);
          } catch (e) {
            // Element might already be removed
          }
        }
        
        renderer?.dispose();
      }
    };
  }, [theme, gravityWells, timeOfDay]);

  // Expose meteor shower trigger
  useEffect(() => {
    if (sceneRef.current && showMeteors) {
      sceneRef.current.triggerMeteorShower?.();
    }
  }, [showMeteors]);

  return (
    <>
      <div 
        ref={containerRef}
        className={`galaxy-canvas-container ${className}`}
        data-testid="enhanced-galaxy-canvas"
      />
      
      {/* Cursor trails */}
      {cursorTrails.map(trail => (
        <div
          key={trail.id}
          className="cosmic-cursor-trail"
          style={{ left: trail.x - 3, top: trail.y - 3 }}
        />
      ))}
      
      {/* Constellation points for UI interaction hints */}
      <div className="constellation-points">
        {Array.from({ length: 20 }, (_, i) => (
          <div
            key={i}
            className="constellation-point"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`
            }}
          />
        ))}
      </div>
    </>
  );
}