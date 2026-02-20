import { createContext, useState, ReactNode, useMemo, useCallback } from 'react';
import { FeedbackRibbon } from '../components/FeedbackRibbon';
import { FeedbackModal } from '../components/FeedbackModal';
import { FeedbackCanvas } from '../components/FeedbackCanvas';
import { FeedbackForm } from "../components/FeedbackForm";
import { Box, CircularProgress } from '@mui/material';
import { useFeedback } from '../hooks/useFeedback';
import { useScreenshot } from '../hooks/useScreenshot';
import { Base64Image, FeedbackConfig, FeedbackStage } from '../types';

export interface FeedbackContextValue {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  stage: FeedbackStage;
  setStage: (stage: FeedbackStage) => void;
  screenshot: Base64Image;
  setScreenshot: (img: string | null) => void;
  config: FeedbackConfig;
  triggerFeedback: () => Promise<void>;
}

export const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export const FeedbackUI = () => {
  const { stage, config } = useFeedback();

  if (config.modalTitle) return config.modalTitle;

  const getTitle = () => {
    switch (stage) {
      case 'CAPTURING': return 'Taking Screenshot...';
      case 'ANNOTATING': return config.enableAnnotation ? 'Highlight Issues' : 'Send Feedback';
      case 'FORM': return 'Send Feedback';
      default: return 'Feedback';
    }
  };

  return (
    <>
      <FeedbackRibbon />
      <FeedbackModal title={getTitle()}>
        {stage === 'CAPTURING' && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        )}
        {stage === 'ANNOTATING' && config.enableAnnotation && <FeedbackCanvas />}
        {(stage === 'FORM' || (stage === 'ANNOTATING' && !config.enableAnnotation)) && (
          <FeedbackForm />
        )}
      </FeedbackModal>
    </>
  );
};

export const FeedbackProvider = ({ children, config }: { children: ReactNode, config: FeedbackConfig }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [stage, setStage] = useState<FeedbackStage>('IDLE');
  const [screenshot, setScreenshot] = useState<string | null>(null);

  const { capture } = useScreenshot();

  const finalConfig = useMemo((): FeedbackConfig => ({
    position: 'top-right',
    primaryColor: '#dc2626',
    ribbonLabel: 'Feedback',
    modalTitle: undefined,
    enableKeyboard: true,
    enableAnnotation: false,
    keyboardShortcut: 'ctrl+shift+f',
    ...config
  }), [config]);

  const handleStartCapture = useCallback(async () => {
    setIsOpen(true);
    
    if (finalConfig.enableAnnotation) {
      setStage('CAPTURING');
      try {
        const img = await capture();
        if (img) {
          setScreenshot(img);
          setStage('ANNOTATING');
          return;
        }
      } catch (error) {
        console.warn('Screenshot failed, skipping to form:', error);
      }
    }
    setStage('FORM');
  }, [capture, finalConfig.enableAnnotation]);

  const value: FeedbackContextValue = useMemo(() => ({
    isOpen,
    setIsOpen,
    stage,
    setStage,
    screenshot,
    setScreenshot,
    config: finalConfig,
    triggerFeedback: handleStartCapture
  }), [isOpen, stage, screenshot, finalConfig, handleStartCapture]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <FeedbackUI />
    </FeedbackContext.Provider>
  );
};