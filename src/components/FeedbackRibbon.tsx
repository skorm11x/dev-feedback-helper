import React, { useEffect } from "react";
import { useFeedback } from "../hooks/useFeedback";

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
      zIndex: 999999,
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
    const handleKeyDown = (e: KeyboardEvent) => {
      const shortcut = (config.keyboardShortcut || 'ctrl+shift+f').toLowerCase();
      const keys = shortcut.split('+');
      
      const ctrlReq = keys.includes('ctrl');
      const shiftReq = keys.includes('shift');
      const altReq = keys.includes('alt');
      const targetKey = keys[keys.length - 1];

      if (
        e.ctrlKey === ctrlReq &&
        e.shiftKey === shiftReq &&
        e.altKey === altReq &&
        e.key.toLowerCase() === targetKey
      ) {
        e.preventDefault();
        triggerFeedback();
      }
    };

    if (config.enableKeyboard !== false) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [config, triggerFeedback]);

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