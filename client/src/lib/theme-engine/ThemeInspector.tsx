/**
 * ThemeInspector - Dev-only component for debugging seasonal liquid glass themes
 * Shows current theme state, classes, and CSS variables
 */
import { useEffect, useState } from 'react';
import { usePreferences } from '@/contexts/PreferencesContext';

export function ThemeInspector() {
  const { uiStyle } = usePreferences();
  const [themeState, setThemeState] = useState({
    hasLiquidGlassClass: false,
    hasSeasonClass: false,
    seasonClass: '',
    hasEffectsRoot: false,
    dataSeason: '',
    dataMode: '',
    allClasses: '',
    cssVars: {
      lgBlur: '',
      lgOpacity: '',
      glassPrimary: '',
      lgBorderGlow: '',
    },
  });

  useEffect(() => {
    // Only render in development
    if (!import.meta.env.DEV) {
      return;
    }

    const updateState = () => {
      const root = document.documentElement;
      const seasonClasses = ['amber-drift', 'frosted-silence', 'petal-bloom', 'solar-wave'];
      const activeSeasonClass = seasonClasses.find(cls => root.classList.contains(cls)) || '';

      const effectsRoot = document.getElementById('lg-effects-root');

      // Get computed CSS variables with better detection
      const computedStyle = getComputedStyle(root);
      
      // Try multiple CSS var names for each property
      const lgBlur = computedStyle.getPropertyValue('--lg-blur').trim() 
        || computedStyle.getPropertyValue('--glass-blur').trim()
        || 'not set';
        
      const lgOpacity = computedStyle.getPropertyValue('--lg-opacity').trim()
        || computedStyle.getPropertyValue('--glass-opacity').trim()
        || 'not set';
        
      const glassPrimary = computedStyle.getPropertyValue('--glass-primary').trim()
        || computedStyle.getPropertyValue('--lg-primary').trim()
        || 'not set';
        
      const lgBorderGlow = computedStyle.getPropertyValue('--lg-border-glow').trim()
        || computedStyle.getPropertyValue('--glass-border-glow').trim()
        || 'not set';

      // Get all classes on html element
      const allClasses = Array.from(root.classList).join(', ');

      setThemeState({
        hasLiquidGlassClass: root.classList.contains('liquidglass-style'),
        hasSeasonClass: !!activeSeasonClass,
        seasonClass: activeSeasonClass,
        hasEffectsRoot: !!effectsRoot,
        dataSeason: root.dataset.lgSeason || '',
        dataMode: root.dataset.lgMode || '',
        allClasses,
        cssVars: {
          lgBlur,
          lgOpacity,
          glassPrimary,
          lgBorderGlow,
        },
      });
    };

    // Initial update
    updateState();

    // Watch for changes
    const observer = new MutationObserver(updateState);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-lg-season', 'data-lg-mode'],
      subtree: false,
    });

    // Watch for effects root changes
    const bodyObserver = new MutationObserver(updateState);
    bodyObserver.observe(document.body, {
      childList: true,
      subtree: false,
    });

    // Update periodically to catch CSS variable changes (500ms max)
    const interval = setInterval(updateState, 500);

    return () => {
      observer.disconnect();
      bodyObserver.disconnect();
      clearInterval(interval);
    };
  }, [uiStyle]);

  // Only render in development
  if (!import.meta.env.DEV) {
    return null;
  }

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '16px',
        right: '16px',
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        color: '#fff',
        padding: '12px 16px',
        borderRadius: '8px',
        fontSize: '12px',
        fontFamily: 'monospace',
        zIndex: 9999,
        maxWidth: '320px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid rgba(255,255,255,0.2)', paddingBottom: '4px' }}>
        🎨 Theme Inspector
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div>
          <strong>uiStyle:</strong> <span style={{ color: '#4ade80' }}>{uiStyle}</span>
        </div>
        
        <div>
          <strong>.liquidglass-style:</strong>{' '}
          <span style={{ color: themeState.hasLiquidGlassClass ? '#4ade80' : '#f87171' }}>
            {themeState.hasLiquidGlassClass ? '✓' : '✗'}
          </span>
        </div>
        
        <div>
          <strong>Season Class:</strong>{' '}
          <span style={{ color: themeState.hasSeasonClass ? '#4ade80' : '#f87171' }}>
            {themeState.hasSeasonClass ? themeState.seasonClass : 'none'}
          </span>
        </div>
        
        <div>
          <strong>#lg-effects-root:</strong>{' '}
          <span style={{ color: themeState.hasEffectsRoot ? '#4ade80' : '#f87171' }}>
            {themeState.hasEffectsRoot ? '✓' : '✗'}
          </span>
        </div>
        
        <div>
          <strong>data-lg-season:</strong>{' '}
          <span style={{ color: themeState.dataSeason ? '#4ade80' : '#f87171' }}>
            {themeState.dataSeason || 'not set'}
          </span>
        </div>
        
        <div>
          <strong>data-lg-mode:</strong>{' '}
          <span style={{ color: themeState.dataMode ? '#4ade80' : '#f87171' }}>
            {themeState.dataMode || 'not set'}
          </span>
        </div>
        
        <div>
          <strong>HTML Classes:</strong>{' '}
          <span style={{ color: '#60a5fa', fontSize: '11px', wordBreak: 'break-word' }}>
            {themeState.allClasses || 'none'}
          </span>
        </div>
        
        <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.2)' }}>
          <strong>CSS Variables:</strong>
        </div>
        
        <div style={{ paddingLeft: '8px', fontSize: '11px' }}>
          <div>--lg-blur: <span style={{ color: '#60a5fa' }}>{themeState.cssVars.lgBlur}</span></div>
          <div>--lg-opacity: <span style={{ color: '#60a5fa' }}>{themeState.cssVars.lgOpacity}</span></div>
          <div>--glass-primary: <span style={{ color: '#60a5fa' }}>{themeState.cssVars.glassPrimary}</span></div>
          <div>--lg-border-glow: <span style={{ color: '#60a5fa' }}>{themeState.cssVars.lgBorderGlow}</span></div>
        </div>
      </div>
    </div>
  );
}
