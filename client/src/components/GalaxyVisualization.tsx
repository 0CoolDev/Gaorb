import { useEffect, useRef } from 'react';

interface GalaxyVisualizationProps {
  className?: string;
}

export default function GalaxyVisualization({ className = '' }: GalaxyVisualizationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<any>(null);
  const animationIdRef = useRef<number | null>(null);

  useEffect(() => {
    let THREE: any;
    let OrbitControls: any;
    let EffectComposer: any;
    let RenderPass: any;
    let UnrealBloomPass: any;

    const initThreeJS = async () => {
      // Dynamically import Three.js modules
      const [
        threeModule,
        orbitControlsModule,
        effectComposerModule,
        renderPassModule,
        unrealBloomPassModule
      ] = await Promise.all([
        import('three'),
        import('three/examples/jsm/controls/OrbitControls.js'),
        import('three/examples/jsm/postprocessing/EffectComposer.js'),
        import('three/examples/jsm/postprocessing/RenderPass.js'),
        import('three/examples/jsm/postprocessing/UnrealBloomPass.js')
      ]);

      THREE = threeModule;
      OrbitControls = orbitControlsModule.OrbitControls;
      EffectComposer = effectComposerModule.EffectComposer;
      RenderPass = renderPassModule.RenderPass;
      UnrealBloomPass = unrealBloomPassModule.UnrealBloomPass;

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
      controls.autoRotateSpeed = 0.6;

      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.9, 0.6, 0.0);
      composer.addPass(bloom);

      function circleTexture() {
        const s = 256;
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

      function galaxyColor(t: number) {
        const stops = [
          new THREE.Color('#c8a6ff'),
          new THREE.Color('#7aa2ff'),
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

      const count = 6000;
      const radius = 1.05;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        const r = radius + (Math.random() - 0.5) * 0.06;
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
        sizes[i] = 6 + Math.pow(Math.random(), 2) * 16;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

      const mat = new THREE.PointsMaterial({
        size: 0.02,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        map: circleTexture(),
        sizeAttenuation: true
      });

      const points = new THREE.Points(geo, mat);
      sphereGroup.add(points);

      function makeRing(r: number, tiltX: number, tiltY: number, density: number, sizeMult: number, speed: number) {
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
          sz[i] = 10 * sizeMult + Math.random() * 18 * sizeMult;
        }
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        g.setAttribute('size', new THREE.BufferAttribute(sz, 1));
        const m = new THREE.PointsMaterial({
          size: 0.028 * sizeMult,
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          map: circleTexture(),
          sizeAttenuation: true
        });
        const p = new THREE.Points(g, m);
        p.rotation.x = tiltX;
        p.rotation.y = tiltY;
        p.userData.speed = speed;
        return p;
      }

      const ring1 = makeRing(1.5, Math.PI * 0.25, 0.2, 1400, 1.0, 0.25);
      const ring2 = makeRing(1.8, -Math.PI * 0.15, 0.9, 1200, 0.9, -0.18);
      const ring3 = makeRing(2.1, Math.PI * 0.35, -0.6, 900, 0.8, 0.12);
      root.add(ring1, ring2, ring3);

      const ambient = new THREE.AmbientLight(0xffffff, 0.6);
      scene.add(ambient);
      const key = new THREE.PointLight(0x88aaff, 8, 10);
      key.position.set(3, 2, 2);
      scene.add(key);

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
        t += 0.0025;
        sphereGroup.rotation.y += 0.0025;
        sphereGroup.rotation.x = Math.sin(t * 0.7) * 0.12;
        root.position.x = mouse.x * 0.06;
        root.position.y = -mouse.y * 0.04;
        ring1.rotation.z += ring1.userData.speed * 0.01;
        ring2.rotation.z += ring2.userData.speed * 0.01;
        ring3.rotation.z += ring3.userData.speed * 0.01;
        controls.update();
        composer.render();
      };

      resize();
      animate();

      // Store scene for cleanup
      sceneRef.current = {
        renderer,
        scene,
        camera,
        controls,
        handlePointerMove,
        resize
      };
    };

    initThreeJS().catch(console.error);

    return () => {
      // Cleanup
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
      
      if (sceneRef.current) {
        const { renderer, handlePointerMove, resize } = sceneRef.current;
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('resize', resize);
        
        if (containerRef.current && renderer?.domElement) {
          containerRef.current.removeChild(renderer.domElement);
        }
        
        renderer?.dispose();
      }
    };
  }, []);

  return (
    <div 
      ref={containerRef}
      className={`galaxy-canvas-container ${className}`}
      data-testid="galaxy-canvas-container"
    />
  );
}
