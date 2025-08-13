import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sidebar } from '@/components/ui/sidebar';
import EnhancedGalaxyVisualization from '@/components/EnhancedGalaxyVisualization';

// Dashboard feature components (to be implemented)
import StoragePanel from './panels/StoragePanel';
import TerminalPanel from './panels/TerminalPanel';
import EmailPanel from './panels/EmailPanel';
import SFTPPanel from './panels/SFTPPanel';

type PanelType = 'storage' | 'terminal' | 'email' | 'sftp';

export default function DashboardLayout() {
  const [activePanel, setActivePanel] = useState<PanelType>('storage');
  const [gravityWells, setGravityWells] = useState<Array<{ x: number; y: number; strength: number }>>([]);
  
  const galaxyTheme = {
    primaryColor: "#d4b3ff",
    secondaryColor: "#8fb4ff",
    particleDensity: 25000,
    rotationSpeed: 0.8,
    bloomIntensity: 2.4
  };

  const handleParticleInteraction = (x: number, y: number) => {
    const normalizedX = x / window.innerWidth;
    const normalizedY = y / window.innerHeight;
    
    setGravityWells(prev => [
      ...prev.filter(well => well.strength > 0.1),
      { x: normalizedX, y: normalizedY, strength: 0.5 }
    ]);

    setTimeout(() => {
      setGravityWells(prev => prev.filter(well => 
        Math.abs(well.x - normalizedX) > 0.01 || 
        Math.abs(well.y - normalizedY) > 0.01
      ));
    }, 2000);
  };

  return (
    <div className="h-screen w-full flex overflow-hidden">
      <Sidebar className="w-64 bg-black/50 backdrop-blur-md border-r border-white/10">
        <div className="p-4">
          <h2 className="text-xl font-bold text-white mb-8">Galactic Dashboard</h2>
          <nav className="space-y-2">
            <Button
              variant={activePanel === 'storage' ? 'default' : 'ghost'}
              className="w-full justify-start"
              onClick={() => setActivePanel('storage')}
            >
              Storage Box
            </Button>
            <Button
              variant={activePanel === 'terminal' ? 'default' : 'ghost'}
              className="w-full justify-start"
              onClick={() => setActivePanel('terminal')}
            >
              Terminal
            </Button>
            <Button
              variant={activePanel === 'email' ? 'default' : 'ghost'}
              className="w-full justify-start"
              onClick={() => setActivePanel('email')}
            >
              Email
            </Button>
            <Button
              variant={activePanel === 'sftp' ? 'default' : 'ghost'}
              className="w-full justify-start"
              onClick={() => setActivePanel('sftp')}
            >
              SFTP
            </Button>
          </nav>
        </div>
      </Sidebar>

      <main className="flex-1 relative">
        <EnhancedGalaxyVisualization 
          theme={galaxyTheme}
          gravityWells={gravityWells}
          timeOfDay="night"
          onParticleInteraction={handleParticleInteraction}
        />
        
        <div className="absolute inset-0 bg-black/30 backdrop-blur-sm">
          <div className="h-full p-6 overflow-auto">
            {activePanel === 'storage' && <StoragePanel />}
            {activePanel === 'terminal' && <TerminalPanel />}
            {activePanel === 'email' && <EmailPanel />}
            {activePanel === 'sftp' && <SFTPPanel />}
          </div>
        </div>
      </main>
    </div>
  );
}
