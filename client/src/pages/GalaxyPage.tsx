import GalaxyVisualization from '@/components/GalaxyVisualization';

export default function GalaxyPage() {
  return (
    <div 
      className="w-full h-screen galaxy-background"
      data-testid="galaxy-page"
    >
      <GalaxyVisualization />
    </div>
  );
}
