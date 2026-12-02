import React, { useEffect } from 'react';
import { useFeedback } from '../hooks/useFeedback';

const matchesShortcut = (e: KeyboardEvent, shortcut: string): boolean => {
  const keys = shortcut
    .toLowerCase()
    .split('+')
    .map((k) => k.trim());
  const targetKey = keys[keys.length - 1];

  const ctrlReq = keys.includes('ctrl') || keys.includes('control');
  const metaReq = keys.includes('cmd') || keys.includes('meta');
  const shiftReq = keys.includes('shift');
  const altReq = keys.includes('alt') || keys.includes('option');

  return (
    e.ctrlKey === ctrlReq &&
    e.metaKey === metaReq &&
    e.shiftKey === shiftReq &&
    e.altKey === altReq &&
    e.key.toLowerCase() === targetKey
  );
};

export const FeedbackRibbon = () => {
  const { config, triggerFeedback } = useFeedback();

  const getPositionStyles = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      position: 'fixed',
      padding: '8px 40px',
      cursor: 'pointer',
      color: 'white',
      fontWeight: 'bold',
      fontSize: '14px',
      zIndex: 1200,
      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      userSelect: 'none',
      transition: 'filter 0.2s',
      backgroundColor: config.primaryColor || '#dc2626',
    };

    switch (config.position) {
      case 'top-left':
        return { ...base, top: '25px', left: '-35px', transform: 'rotate(-45deg)' };
      case 'bottom-right':
        return { ...base, bottom: '25px', right: '-35px', transform: 'rotate(-45deg)' };
      case 'bottom-left':
        return { ...base, bottom: '25px', left: '-35px', transform: 'rotate(45deg)' };
      case 'top-right':
      default:
        return { ...base, top: '25px', right: '-35px', transform: 'rotate(45deg)' };
    }
  };

  useEffect(() => {
    const shortcut = config.keyboardShortcut || 'ctrl+shift+f';
    if (config.enableKeyboard === false) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (matchesShortcut(e, shortcut)) {
        e.preventDefault();
        triggerFeedback();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [config.enableKeyboard, config.keyboardShortcut, triggerFeedback]);

  return (
    <div
      data-html2canvas-ignore="true"
      onClick={triggerFeedback}
      style={getPositionStyles()}
      onMouseEnter={(e) => (e.currentTarget.style.filter = 'brightness(1.1)')}
      onMouseLeave={(e) => (e.currentTarget.style.filter = 'brightness(1.0)')}
    >
      {config.ribbonLabel || 'FEEDBACK'}
    </div>
  );
};
