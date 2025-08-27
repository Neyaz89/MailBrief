import * as React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  VolumeX, 
  Repeat, 
  Shuffle,
  Settings,
  Download
} from 'lucide-react';

interface AudioPlayerProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  progress: number;
  title?: string;
  subtitle?: string;
  duration?: number;
  className?: string;
}

export function AudioPlayer({ 
  isPlaying, 
  onPlayPause, 
  progress, 
  title = "Playing Daily Brief",
  subtitle = "AI-generated email summary",
  duration = 120,
  className = ""
}: AudioPlayerProps) {
  const [volume, setVolume] = useState(75);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(false);

  // Format time from seconds to mm:ss
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentTime = Math.floor((progress / 100) * duration);

  return (
    <Card className={`bg-white/95 backdrop-blur-sm shadow-xl border-0 transition-all duration-300 ${className}`}>
      <div className="p-4">
        {/* Main Player Row */}
        <div className="flex items-center gap-4">
          {/* Play/Pause Button with Rive-style animation */}
          <Button
            size="icon"
            onClick={onPlayPause}
            className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg transform transition-all duration-200 hover:scale-105 active:scale-95 relative overflow-hidden"
          >
            {/* Ripple effect animation */}
            {isPlaying && (
              <div className="absolute inset-0 rounded-full bg-white opacity-20 animate-pulse"></div>
            )}
            
            <div className="relative z-10">
              {isPlaying ? (
                <Pause className="w-5 h-5 text-white" />
              ) : (
                <Play className="w-5 h-5 text-white ml-0.5" />
              )}
            </div>
          </Button>
          
          {/* Track Info */}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-slate-800 truncate">{title}</h3>
            <p className="text-sm text-slate-600 truncate">{subtitle}</p>
            
            {/* Progress Bar */}
            <div className="mt-2 space-y-1">
              <div className="w-full bg-slate-200 rounded-full h-2 relative overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-blue-600 to-purple-600 h-full rounded-full transition-all duration-100 relative"
                  style={{ width: `${progress}%` }}
                >
                  {/* Animated glow effect */}
                  <div className="absolute inset-0 bg-white opacity-30 animate-pulse rounded-full"></div>
                </div>
              </div>
              
              {/* Time Display */}
              <div className="flex justify-between text-xs text-slate-500">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          </div>
          
          {/* Rive-style Equalizer Animation */}
          <div
            className="flex items-center gap-1 w-16 h-8"
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={`
                  w-1 bg-gradient-to-t from-blue-500 to-purple-500 rounded-full transition-all duration-75
                  ${isPlaying ? 'animate-equalizer' : 'h-2'}
                `}
                style={{
                  height: isPlaying ? undefined : '8px',
                  animationDelay: `${i * 100}ms`,
                  animationDuration: `${800 + Math.random() * 400}ms`
                }}
              ></div>
            ))}
          </div>
          
          {/* Controls Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowControls(!showControls)}
            className="text-slate-600 hover:text-slate-800"
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
        
        {/* Extended Controls (Collapsible) */}
        {showControls && (
          <div className="mt-4 pt-4 border-t border-slate-200 animate-slide-down">
            <div className="grid grid-cols-2 gap-4">
              {/* Playback Controls */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-700">Playback</label>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" className="w-8 h-8">
                    <SkipBack className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="w-8 h-8">
                    <Shuffle className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="w-8 h-8">
                    <Repeat className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="w-8 h-8">
                    <SkipForward className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              {/* Volume Control */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-700">Volume</label>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsMuted(!isMuted)}
                    className="w-8 h-8"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </Button>
                  <Slider
                    value={[isMuted ? 0 : volume]}
                    onValueChange={(value) => {
                      setVolume(value[0]);
                      setIsMuted(false);
                    }}
                    max={100}
                    step={1}
                    className="flex-1"
                  />
                  <span className="text-xs text-slate-500 w-8 text-right">
                    {isMuted ? 0 : volume}%
                  </span>
                </div>
              </div>
            </div>
            
            {/* Additional Actions */}
            <div className="mt-4 flex justify-between items-center">
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="gap-2">
                  <Download className="w-3 h-3" />
                  Download
                </Button>
              </div>
              
              <div className="text-xs text-slate-500">
                High Quality • 128 kbps
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

// Floating mini player variant
export function FloatingAudioPlayer({ 
  isPlaying, 
  onPlayPause, 
  progress, 
  onClose,
  className = ""
}: AudioPlayerProps & { onClose?: () => void }) {
  return (
    <Card className={`bg-white/90 backdrop-blur-sm shadow-xl border-0 transition-all duration-300 hover:shadow-2xl ${className}`}>
      <div className="p-3">
        <div className="flex items-center gap-3">
          <Button
            size="icon"
            onClick={onPlayPause}
            className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-md transform transition-all duration-200 hover:scale-105 active:scale-95 relative overflow-hidden flex-shrink-0"
          >
            {/* Animated ring effect */}
            {isPlaying && (
              <div className="absolute inset-0 rounded-full bg-white opacity-20 animate-pulse-ring"></div>
            )}
            
            <div className="relative z-10">
              {isPlaying ? (
                <Pause className="w-4 h-4 text-white" />
              ) : (
                <Play className="w-4 h-4 text-white ml-0.5" />
              )}
            </div>
          </Button>
          
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 truncate">Playing Daily Brief</p>
            <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1">
              <div 
                className="bg-gradient-to-r from-blue-600 to-purple-600 h-full rounded-full transition-all duration-100"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
          
          {/* Mini Equalizer */}
          <div className="flex items-center gap-0.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className={`
                  w-0.5 bg-gradient-to-t from-blue-500 to-purple-500 rounded-full transition-all duration-75
                  ${isPlaying ? 'animate-equalizer' : 'h-1'}
                `}
                style={{
                  height: isPlaying ? undefined : '4px',
                  animationDelay: `${i * 150}ms`,
                  animationDuration: `${600 + Math.random() * 300}ms`
                }}
              ></div>
            ))}
          </div>
          
          {onClose && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="w-8 h-8 text-slate-500 hover:text-slate-700 flex-shrink-0"
            >
              ×
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
