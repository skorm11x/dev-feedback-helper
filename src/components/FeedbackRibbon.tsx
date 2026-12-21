import React, { useEffect } from 'react';
import FeedbackOutlinedIcon from '@mui/icons-material/FeedbackOutlined';
import { useFeedback } from '../hooks/useFeedback';
import { useIsMobile } from '../hooks/useIsMobile';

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

// env() insets keep the trigger clear of notches and home indicators.
const safe = (side: 'top' | 'right' | 'bottom' | 'left') => `env(safe-area-inset-${side}, 0px)`;

export const FeedbackRibbon = () => {
  const { config, triggerFeedback } = useFeedback();
  const isMobile = useIsMobile(config.mobileBreakpoint);

  const getPositionStyles = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      position: 'fixed',
      padding: '8px 40px',
      cursor: 'pointer',
      color: 'white',
      fontWeight: 'bold',
      fontSize: '14px',
      zIndex: config.ribbonZIndex ?? 1200,
      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      userSelect: 'none',
      transition: 'filter 0.2s',
      backgroundColor: config.primaryColor || '#dc2626',
    };

    switch (config.position) {
      case 'top-left':
        return {
          ...base,
          top: `calc(25px + ${safe('top')})`,
          left: `calc(-35px + ${safe('left')})`,
          transform: 'rotate(-45deg)',
        };
      case 'bottom-right':
        return {
          ...base,
          bottom: `calc(25px + ${safe('bottom')})`,
          right: `calc(-35px + ${safe('right')})`,
          transform: 'rotate(-45deg)',
        };
      case 'bottom-left':
        return {
          ...base,
          bottom: `calc(25px + ${safe('bottom')})`,
          left: `calc(-35px + ${safe('left')})`,
          transform: 'rotate(45deg)',
        };
      case 'top-right':
      default:
        return {
          ...base,
          top: `calc(25px + ${safe('top')})`,
          right: `calc(-35px + ${safe('right')})`,
          transform: 'rotate(45deg)',
        };
    }
  };

  const getFabStyles = (): React.CSSProperties => {
    const edge = `calc(20px + ${safe('top')})`;
    const sideInset = `calc(20px + ${safe('right')})`;
    const base: React.CSSProperties = {
      position: 'fixed',
      width: 52,
      height: 52,
      borderRadius: '50%',
      border: 'none',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      zIndex: config.ribbonZIndex ?? 1200,
      boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
      backgroundColor: config.primaryColor || '#dc2626',
    };

    switch (config.position) {
      case 'top-left':
        return { ...base, top: edge, left: `calc(20px + ${safe('left')})` };
      case 'bottom-right':
        return { ...base, bottom: `calc(20px + ${safe('bottom')})`, right: sideInset };
      case 'bottom-left':
        return {
          ...base,
          bottom: `calc(20px + ${safe('bottom')})`,
          left: `calc(20px + ${safe('left')})`,
        };
      case 'top-right':
      default:
        return { ...base, top: edge, right: sideInset };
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

  const mobileTrigger = config.mobileTrigger ?? 'ribbon';
  if (isMobile && mobileTrigger === 'hidden') return null;

  if (isMobile && mobileTrigger === 'fab') {
    return (
      <button
        type="button"
        data-html2canvas-ignore="true"
        aria-label="Open feedback"
        onClick={triggerFeedback}
        style={getFabStyles()}
      >
        <FeedbackOutlinedIcon />
      </button>
    );
  }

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
