import { useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';

export default function TerminalPanel() {
  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalInstance = useRef<Terminal | null>(null);

  useEffect(() => {
    if (!terminalRef.current || terminalInstance.current) return;

    // Initialize terminal
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'MonoLisa, Menlo, monospace',
      theme: {
        background: '#000000',
        foreground: '#ffffff',
        cursor: '#ffffff',
        selection: 'rgba(255, 255, 255, 0.3)',
      }
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    
    // Open terminal in the container
    term.open(terminalRef.current);
    fitAddon.fit();

    // TODO: Set up WebSocket connection to backend SSH proxy
    // This will handle actual SSH connections to your server
    
    // For now, just show a welcome message
    term.writeln('Welcome to Galactic Terminal');
    term.writeln('SSH connection will be implemented soon...');
    term.writeln('');
    term.write('$ ');

    // Basic input handling
    term.onData(data => {
      term.write(data);
    });

    terminalInstance.current = term;

    // Cleanup on unmount
    return () => {
      term.dispose();
      terminalInstance.current = null;
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (terminalInstance.current) {
        const fitAddon = new FitAddon();
        terminalInstance.current.loadAddon(fitAddon);
        fitAddon.fit();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <Card className="bg-black/50 border-white/10 text-white p-6 h-[calc(100vh-4rem)]">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Terminal</h2>
      </div>
      <div 
        ref={terminalRef} 
        className="h-[calc(100%-4rem)] rounded-lg overflow-hidden"
      />
    </Card>
  );
}
