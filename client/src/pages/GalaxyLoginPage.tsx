import { useState, useEffect } from 'react';
import EnhancedGalaxyVisualization from '@/components/EnhancedGalaxyVisualization';
import ConstellationLoginForm from '@/components/ConstellationLoginForm';

export default function GalaxyLoginPage() {
  const [user, setUser] = useState(null);
  const [gravityWells, setGravityWells] = useState<Array<{ x: number; y: number; strength: number }>>([]);
  const [showMeteorShower, setShowMeteorShower] = useState(false);
  const [galaxyTheme, setGalaxyTheme] = useState({
    primaryColor: "#d4b3ff", // Enhanced nebula purple
    secondaryColor: "#8fb4ff", // Stellar blue
    particleDensity: 25000, // Cinematic particle density
    rotationSpeed: 0.8, // Slower, more majestic rotation
    bloomIntensity: 2.4 // Ultra-cinematic bloom
  });

  // Time of day based theme
  const [timeOfDay, setTimeOfDay] = useState<'dawn' | 'day' | 'dusk' | 'night'>('night');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 8) setTimeOfDay('dawn');
    else if (hour >= 8 && hour < 17) setTimeOfDay('day');
    else if (hour >= 17 && hour < 20) setTimeOfDay('dusk');
    else setTimeOfDay('night');
  }, []);

  const handleLoginSuccess = (userData: any) => {
    setUser(userData as any);
    
    // Update theme based on user preferences
    if (userData.galaxyTheme) {
      setGalaxyTheme(userData.galaxyTheme);
    }
  };

  const handleTwoFactorRequired = () => {
    // Could show additional 2FA setup UI
  };

  const handleMeteorShower = () => {
    setShowMeteorShower(true);
    setTimeout(() => setShowMeteorShower(false), 3000);
  };

  const handleParticleInteraction = (x: number, y: number) => {
    // Create temporary gravity wells on interaction
    const normalizedX = x / window.innerWidth;
    const normalizedY = y / window.innerHeight;
    
    setGravityWells(prev => [
      ...prev.filter(well => well.strength > 0.1),
      { x: normalizedX, y: normalizedY, strength: 0.5 }
    ]);
    
    // Remove after a short time
    setTimeout(() => {
      setGravityWells(prev => prev.filter(well => 
        Math.abs(well.x - normalizedX) > 0.01 || 
        Math.abs(well.y - normalizedY) > 0.01
      ));
    }, 2000);
  };

  if (user) {
    return (
      <div className="galaxy-background">
        <EnhancedGalaxyVisualization 
          theme={galaxyTheme}
          gravityWells={gravityWells}
          timeOfDay={timeOfDay}
          onParticleInteraction={handleParticleInteraction}
        />
        <div className="galaxy-login-overlay">
          <div className="constellation-form text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-green-600 to-blue-600 rounded-full mb-4">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Access Granted</h1>
            <p className="text-gray-400 mb-4">Welcome back, {(user as any)?.username}</p>
            <p className="text-sm text-gray-500">Redirecting to your dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="w-full h-screen galaxy-background"
      data-testid="galaxy-login-page"
    >
      <EnhancedGalaxyVisualization 
        theme={galaxyTheme}
        gravityWells={gravityWells}
        timeOfDay={timeOfDay}
        onParticleInteraction={handleParticleInteraction}
      />
      
      <ConstellationLoginForm
        onSuccess={handleLoginSuccess}
        onTwoFactorRequired={handleTwoFactorRequired}
        onMeteorShower={handleMeteorShower}
        gravityWells={gravityWells}
        setGravityWells={setGravityWells}
      />
    </div>
  );
}