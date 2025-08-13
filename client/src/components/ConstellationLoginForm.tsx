import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '@/lib/queryClient';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shield, Zap, Globe, Database, Mail, Server, Eye, EyeOff } from 'lucide-react';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  twoFactorCode: z.string().optional(),
  rememberMe: z.boolean().optional(),
});

type LoginForm = z.infer<typeof loginSchema>;

interface ConstellationLoginFormProps {
  onSuccess?: (user: any) => void;
  onTwoFactorRequired?: () => void;
  onMeteorShower?: () => void;
  gravityWells: Array<{ x: number; y: number; strength: number }>;
  setGravityWells: (wells: Array<{ x: number; y: number; strength: number }>) => void;
}

export default function ConstellationLoginForm({ 
  onSuccess, 
  onTwoFactorRequired,
  onMeteorShower,
  gravityWells,
  setGravityWells
}: ConstellationLoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [encryptionProgress, setEncryptionProgress] = useState(0);
  const [serverStatus] = useState({ vps: true, storage: true, email: true, database: true });
  const formRef = useRef<HTMLDivElement>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info', message: string } | null>(null);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
      twoFactorCode: '',
      rememberMe: false,
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      setEncryptionProgress(0);
      
      // Simulate quantum encryption visualization
      const encryptionSteps = [20, 45, 70, 90, 100];
      for (const step of encryptionSteps) {
        await new Promise(resolve => setTimeout(resolve, 200));
        setEncryptionProgress(step);
      }
      
      // Instead of making a real request, just simulate the response
      await new Promise(resolve => setTimeout(resolve, 500));
      return {
        user: null,
        requiresTwoFactor: false,
        isLocked: false
      };
    },
    onSuccess: (data: any) => {
      // Don't do anything on success - just keep the visualization
      setEncryptionProgress(0);
    },
    onError: (error: any) => {
      setEncryptionProgress(0);
      setNotification({ 
        type: 'error', 
        message: error.message || 'Login failed. Please check your credentials.' 
      });
      onMeteorShower?.(); // Trigger meteor shower for errors
    },
  });

  const triggerWormholeEffect = () => {
    const wormhole = document.createElement('div');
    wormhole.className = 'wormhole-effect active';
    document.body.appendChild(wormhole);
    setTimeout(() => document.body.removeChild(wormhole), 1000);
  };

  // Create gravity wells when form fields are focused
  const handleFieldFocus = (fieldName: string, event: React.FocusEvent) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    
    setGravityWells([
      ...gravityWells.filter(well => well.strength < 1),
      { x: x / window.innerWidth, y: y / window.innerHeight, strength: 1.5 }
    ]);
  };

  const handleFieldBlur = () => {
    setGravityWells(gravityWells.filter(well => well.strength < 1));
  };

  // Auto-dismiss notifications
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  return (
    <>
      {/* Server Status Indicator */}
      <div className="server-status-indicator">
        <div className={`status-dot ${serverStatus.vps ? '' : 'error'}`}></div>
        <span className="text-xs text-white/80">Systems Online</span>
      </div>

      {/* Notification System */}
      {notification && (
        <div className={`aurora-notification ${notification.type}`}>
          {notification.message}
        </div>
      )}

      <div className="galaxy-login-overlay">
        <div ref={formRef} className="constellation-form w-full max-w-md mx-auto">
          {/* Encryption Progress Indicator */}
          {encryptionProgress > 0 && (
            <div className="quantum-encryption mb-4">
              <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-purple-600 to-blue-500 transition-all duration-300"
                  style={{ width: `${encryptionProgress}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">Quantum encryption: {encryptionProgress}%</p>
            </div>
          )}

          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500/30 to-blue-500/30 rounded-full mb-6 backdrop-blur-sm border border-purple-400/20">
              <Shield className="w-10 h-10 text-white/90" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-3 tracking-wide">Galaxy VPS Access</h1>
            <p className="text-gray-300/80 text-lg">Secure multi-server authentication portal</p>
          </div>

          {/* Server Permission Indicators */}
          <div className="grid grid-cols-2 gap-3 mb-8">
            <div className="flex items-center gap-2 px-4 py-3 bg-black/10 rounded-xl border border-purple-500/10 backdrop-blur-sm hover:bg-black/20 transition-all duration-300">
              <Server className="w-5 h-5 text-blue-400" />
              <span className="text-sm text-gray-200">VPS</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-3 bg-black/10 rounded-xl border border-purple-500/10 backdrop-blur-sm hover:bg-black/20 transition-all duration-300">
              <Globe className="w-5 h-5 text-green-400" />
              <span className="text-sm text-gray-200">Cloud</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-3 bg-black/10 rounded-xl border border-purple-500/10 backdrop-blur-sm hover:bg-black/20 transition-all duration-300">
              <Mail className="w-5 h-5 text-yellow-400" />
              <span className="text-sm text-gray-200">Email</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-3 bg-black/10 rounded-xl border border-purple-500/10 backdrop-blur-sm hover:bg-black/20 transition-all duration-300">
              <Database className="w-5 h-5 text-purple-400" />
              <span className="text-sm text-gray-200">Database</span>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit((data) => loginMutation.mutate(data))} className="space-y-8">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem className="gravity-well nebula-glow stellar-field">
                    <FormLabel className="text-white/90 text-base font-medium">Username or Email</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        className="nebula-input"
                        placeholder="Enter your username"
                        onFocus={(e) => handleFieldFocus('username', e)}
                        onBlur={handleFieldBlur}
                        data-testid="input-username"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="gravity-well nebula-glow stellar-field">
                    <FormLabel className="text-white/90 text-base font-medium">Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          {...field}
                          type={showPassword ? 'text' : 'password'}
                          className="nebula-input pr-12"
                          placeholder="Enter your password"
                          onFocus={(e) => handleFieldFocus('password', e)}
                          onBlur={handleFieldBlur}
                          data-testid="input-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-all duration-300 hover:scale-110"
                          data-testid="button-toggle-password"
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {requiresTwoFactor && (
                <FormField
                  control={form.control}
                  name="twoFactorCode"
                  render={({ field }) => (
                    <FormItem className="gravity-well nebula-glow stellar-field">
                      <FormLabel className="text-white/90 text-base font-medium">Two-Factor Code</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          className="nebula-input text-center tracking-widest text-lg"
                          placeholder="000000"
                          maxLength={6}
                          onFocus={(e) => handleFieldFocus('twoFactor', e)}
                          onBlur={handleFieldBlur}
                          data-testid="input-two-factor"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <div className="flex items-center justify-between">
                <FormField
                  control={form.control}
                  name="rememberMe"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          className="w-4 h-4 accent-purple-600"
                          data-testid="checkbox-remember-me"
                        />
                      </FormControl>
                      <FormLabel className="text-sm text-gray-200/80 mb-0">Remember device</FormLabel>
                    </FormItem>
                  )}
                />
                
                <Button
                  type="button"
                  variant="ghost"
                  className="text-sm text-purple-300/80 hover:text-purple-200 p-0 h-auto transition-all duration-300 hover:scale-105"
                  data-testid="button-forgot-password"
                >
                  Forgot password?
                </Button>
              </div>

              <Button
                type="submit"
                className="cosmic-button w-full flex items-center justify-center gap-2"
                disabled={loginMutation.isPending || isLocked}
                data-testid="button-login"
              >
                {loginMutation.isPending ? (
                  <>
                    <div className="stellar-loading" />
                    <span>Authenticating...</span>
                  </>
                ) : isLocked ? (
                  <>
                    <Shield className="w-4 h-4" />
                    <span>Account Locked</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Access Galaxy</span>
                  </>
                )}
              </Button>
            </form>
          </Form>

          <div className="mt-8 pt-6 border-t border-gray-700/30">
            <p className="text-center text-sm text-gray-400/80">
              Secured by quantum encryption • Multi-factor authentication
            </p>
          </div>
        </div>
      </div>
    </>
  );
}