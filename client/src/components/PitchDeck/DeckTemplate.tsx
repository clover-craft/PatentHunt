import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";

interface SlideProps {
  children: React.ReactNode;
  className?: string;
}

export function Slide({ children, className = "" }: SlideProps) {
  return (
    <div className={`w-full h-full flex flex-col items-center justify-center p-12 ${className}`}>
      {children}
    </div>
  );
}

export function TitleSlide({ 
  title, 
  subtitle, 
  accent 
}: { 
  title: string; 
  subtitle?: string; 
  accent?: string;
}) {
  return (
    <Slide className="bg-gradient-to-br from-background via-background to-muted">
      <div className="max-w-4xl text-center space-y-6">
        <h1 className="text-6xl font-bold tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-2xl text-muted-foreground">
            {subtitle}
          </p>
        )}
        {accent && (
          <p className="text-xl text-accent font-semibold mt-8">
            {accent}
          </p>
        )}
      </div>
    </Slide>
  );
}

export function ContentSlide({ 
  title, 
  children 
}: { 
  title: string; 
  children: React.ReactNode;
}) {
  return (
    <Slide>
      <div className="max-w-5xl w-full space-y-8">
        <h2 className="text-4xl font-bold border-b-4 border-accent pb-4">
          {title}
        </h2>
        <div className="text-lg leading-relaxed">
          {children}
        </div>
      </div>
    </Slide>
  );
}

export function MetricsSlide({ 
  title, 
  metrics 
}: { 
  title: string; 
  metrics: Array<{ label: string; value: string; color?: string }>;
}) {
  return (
    <Slide>
      <div className="max-w-5xl w-full space-y-8">
        <h2 className="text-4xl font-bold text-center mb-12">
          {title}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-8">
          {metrics.map((metric, idx) => (
            <div key={idx} className="text-center p-6 rounded-lg bg-card border">
              <p className={`text-5xl font-bold mb-2 ${metric.color || 'text-accent'}`}>
                {metric.value}
              </p>
              <p className="text-lg text-muted-foreground">
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </Slide>
  );
}

export function BulletSlide({ 
  title, 
  bullets 
}: { 
  title: string; 
  bullets: string[];
}) {
  return (
    <Slide>
      <div className="max-w-5xl w-full space-y-8">
        <h2 className="text-4xl font-bold border-b-4 border-accent pb-4">
          {title}
        </h2>
        <ul className="space-y-6 text-xl">
          {bullets.map((bullet, idx) => (
            <li key={idx} className="flex items-start gap-4">
              <span className="text-accent text-3xl font-bold flex-shrink-0">•</span>
              <span className="pt-1">{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
    </Slide>
  );
}

export function TwoColumnSlide({ 
  title, 
  left, 
  right 
}: { 
  title: string; 
  left: React.ReactNode;
  right: React.ReactNode;
}) {
  return (
    <Slide>
      <div className="max-w-6xl w-full space-y-8">
        <h2 className="text-4xl font-bold border-b-4 border-accent pb-4">
          {title}
        </h2>
        <div className="grid grid-cols-2 gap-12 text-lg">
          <div>{left}</div>
          <div>{right}</div>
        </div>
      </div>
    </Slide>
  );
}

interface DeckNavigatorProps {
  slides: React.ReactNode[];
  deckTitle?: string;
}

export function DeckNavigator({ slides, deckTitle = "Presentation" }: DeckNavigatorProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        nextSlide();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevSlide();
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentSlide]);

  return (
    <div className="relative w-full h-screen bg-background overflow-hidden">
      {/* Slide Container */}
      <div className="w-full h-full">
        {slides[currentSlide]}
      </div>

      {/* Navigation Controls */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-card/95 backdrop-blur-sm border rounded-full px-6 py-3 shadow-lg">
        <Button
          variant="ghost"
          size="icon"
          onClick={prevSlide}
          disabled={currentSlide === 0}
          data-testid="button-prev-slide"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>

        <div className="flex items-center gap-2 min-w-[120px] justify-center">
          <span className="text-sm font-medium">
            {currentSlide + 1} / {slides.length}
          </span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={nextSlide}
          disabled={currentSlide === slides.length - 1}
          data-testid="button-next-slide"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>

        <div className="h-6 w-px bg-border mx-2" />

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleFullscreen}
          data-testid="button-fullscreen"
        >
          {isFullscreen ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Slide Indicators */}
      <div className="absolute top-8 right-8 flex gap-2">
        {slides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentSlide(idx)}
            className={`h-2 rounded-full transition-all ${
              idx === currentSlide 
                ? 'w-8 bg-accent' 
                : 'w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50'
            }`}
            data-testid={`slide-indicator-${idx}`}
          />
        ))}
      </div>

      {/* Deck Title */}
      <div className="absolute top-8 left-8 text-sm text-muted-foreground font-medium">
        {deckTitle}
      </div>
    </div>
  );
}
