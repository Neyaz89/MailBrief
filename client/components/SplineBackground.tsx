import * as React from 'react';
import { Suspense, lazy } from 'react';

// Lazy load Spline component to improve initial load time
const Spline = lazy(() => import('@splinetool/react-spline'));

interface SplineBackgroundProps {
  className?: string;
  opacity?: number;
}

export function SplineBackground({ className = "", opacity = 0.3 }: SplineBackgroundProps) {
  return (
    <div className={`absolute inset-0 ${className}`} style={{ opacity }}>
      <Suspense fallback={<SplineFallback />}>
        <Spline
          scene="" // No scene URL - component will use fallback
          style={{
            width: '100%',
            height: '100%',
            pointerEvents: 'auto'
          }}
          onLoad={() => console.log('Spline scene loaded')}
          onError={(error) => console.log('Spline scene not available, using fallback:', error)}
        />
      </Suspense>
    </div>
  );
}

// Fallback component while Spline loads
function SplineFallback() {
  return (
    <div className="absolute inset-0 bg-gradient-to-br from-blue-100 via-purple-50 to-indigo-100">
      {/* Animated geometric shapes as fallback */}
      <div className="absolute top-20 left-10 w-32 h-32 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full blur-xl animate-float opacity-30"></div>
      <div className="absolute top-40 right-20 w-24 h-24 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full blur-lg animate-float opacity-30" style={{ animationDelay: '1s' }}></div>
      <div className="absolute bottom-40 left-1/3 w-40 h-40 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full blur-2xl animate-float opacity-30" style={{ animationDelay: '2s' }}></div>
      <div className="absolute top-1/2 right-1/4 w-20 h-20 bg-gradient-to-br from-indigo-400 to-purple-600 rounded-full blur-lg animate-float opacity-30" style={{ animationDelay: '3s' }}></div>
      
      {/* Loading indicator */}
      <div className="absolute top-4 right-4 text-xs text-slate-400 animate-pulse">
        Loading 3D scene...
      </div>
    </div>
  );
}

// Alternative simplified 3D background using CSS transforms
export function SimpleSplineBackground({ className = "", opacity = 0.3 }: SplineBackgroundProps) {
  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} style={{ opacity }}>
      {/* 3D-looking geometric shapes with CSS transforms */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        {/* Floating 3D-style cubes */}
        <div 
          className="absolute top-20 left-20 w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 transform rotate-12 animate-spin-slow opacity-20"
          style={{ 
            clipPath: 'polygon(0% 0%, 70% 0%, 100% 30%, 100% 100%, 30% 100%, 0% 70%)',
            transformStyle: 'preserve-3d'
          }}
        ></div>
        
        <div 
          className="absolute top-60 right-32 w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 transform -rotate-45 animate-bounce-subtle opacity-20"
          style={{ 
            clipPath: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)',
            transformStyle: 'preserve-3d'
          }}
        ></div>
        
        <div 
          className="absolute bottom-32 left-1/4 w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-600 transform rotate-45 animate-float opacity-20"
          style={{ 
            borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%',
            transformStyle: 'preserve-3d'
          }}
        ></div>
        
        <div 
          className="absolute top-1/3 right-20 w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-700 transform -rotate-12 animate-pulse opacity-20"
          style={{ 
            clipPath: 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)',
            transformStyle: 'preserve-3d'
          }}
        ></div>
        
        {/* Floating particles */}
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-blue-400 rounded-full animate-float opacity-30"
            style={{
              top: `${Math.random() * 80 + 10}%`,
              left: `${Math.random() * 80 + 10}%`,
              animationDelay: `${Math.random() * 4}s`,
              animationDuration: `${3 + Math.random() * 2}s`
            }}
          ></div>
        ))}
      </div>
    </div>
  );
}
