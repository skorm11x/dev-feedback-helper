import {
  createContext,
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import { FeedbackRibbon } from '../components/FeedbackRibbon';
import { FeedbackModal } from '../components/FeedbackModal';
import { FeedbackCanvas } from '../components/FeedbackCanvas';
import { FeedbackForm } from '../components/FeedbackForm';
import { Box, CircularProgress, ThemeProvider, Typography } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { useFeedback } from '../hooks/useFeedback';
import { useScreenshot } from '../hooks/useScreenshot';
import { createFeedbackTheme, resolveThemeMode } from '../utils/theme';
import {
  clearCapturedLogs,
  getCapturedLogs,
  startLogCapture,
  stopLogCapture,
} from '../utils/logCapture';
import type { Base64Image, FeedbackConfig, FeedbackPayload, FeedbackStage } from '../types';

export interface FeedbackContextValue {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  stage: FeedbackStage;
  setStage: (stage: FeedbackStage) => void;
  screenshot: Base64Image;
  setScreenshot: (img: string | null) => void;
  submitError: string | null;
  setSubmitError: (error: string | null) => void;
  config: FeedbackConfig;
  triggerFeedback: () => Promise<void>;
  submitFeedback: (formData: Record<string, string>) => Promise<void>;
}

export const FeedbackContext = createContext<FeedbackContextValue | null>(null);

const submitToEndpoint = async (endpoint: string, payload: FeedbackPayload) => {
  if (endpoint.startsWith('mailto:')) {
    const subject = encodeURIComponent(
      `[Feedback] ${payload.formData.type ?? payload.formData.subject ?? 'New feedback'}`
    );
    const body = encodeURIComponent(
      Object.entries(payload.formData)
        .map(([key, value]) => `${key}: ${value}`)
        .join('\n')
    );
    window.location.href = `${endpoint}?subject=${subject}&body=${body}`;
    return;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Feedback submission failed with status ${response.status}`);
  }
};

export const FeedbackUI = () => {
  const { stage, config } = useFeedback();

  const getTitle = () => {
    if (config.modalTitle) return config.modalTitle;
    switch (stage) {
      case 'CAPTURING':
        return 'Taking Screenshot...';
      case 'ANNOTATING':
        return 'Highlight Issues';
      case 'SUBMITTING':
        return 'Sending Feedback...';
      case 'SUCCESS':
        return 'Feedback Sent';
      case 'FORM':
      default:
        return 'Send Feedback';
    }
  };

  return (
    <>
      <FeedbackRibbon />
      <FeedbackModal title={getTitle()}>
        {(stage === 'CAPTURING' || stage === 'SUBMITTING') && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        )}
        {stage === 'SUCCESS' && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1,
              p: 4,
            }}
          >
            <CheckCircleOutlineIcon sx={{ fontSize: 56, color: 'success.main' }} />
            <Typography variant="body1" color="text.primary">
              Thanks for your feedback!
            </Typography>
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

export const FeedbackProvider = ({
  children,
  config,
}: {
  children: ReactNode;
  config: FeedbackConfig;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [stage, setStage] = useState<FeedbackStage>('IDLE');
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { capture } = useScreenshot();

  const finalConfig = useMemo(
    (): FeedbackConfig => ({
      position: 'top-right',
      primaryColor: '#dc2626',
      ribbonLabel: 'Feedback',
      enableKeyboard: true,
      enableAnnotation: false,
      keyboardShortcut: 'ctrl+shift+f',
      theme: 'auto',
      captureConsoleLogs: false,
      maxCapturedLogs: 100,
      ...config,
    }),
    [config]
  );

  // Recomputed when the modal opens so 'auto' picks up OS theme changes.
  const muiTheme = useMemo(
    () => createFeedbackTheme(resolveThemeMode(finalConfig.theme), finalConfig.primaryColor!),
    [finalConfig.theme, finalConfig.primaryColor, isOpen]
  );

  useEffect(() => {
    if (!finalConfig.onSubmit && !finalConfig.submissionEndpoint) {
      console.warn(
        'dev-feedback-banner: no `onSubmit` handler or `submissionEndpoint` configured. ' +
          'Submissions will be dropped.'
      );
    }
    return () => {
      if (successTimer.current) clearTimeout(successTimer.current);
    };
  }, [finalConfig]);

  useEffect(() => {
    if (!finalConfig.captureConsoleLogs) return;
    clearCapturedLogs();
    startLogCapture(finalConfig.maxCapturedLogs);
    return () => stopLogCapture();
  }, [finalConfig.captureConsoleLogs, finalConfig.maxCapturedLogs]);

  const handleStartCapture = useCallback(async () => {
    if (isOpen) return;
    setIsOpen(true);
    setSubmitError(null);

    if (finalConfig.enableAnnotation) {
      setStage('CAPTURING');
      const img = await capture();
      if (img) {
        setScreenshot(img);
        setStage('ANNOTATING');
        return;
      }
      console.warn('dev-feedback-banner: screenshot capture failed, skipping to form.');
    }
    setStage('FORM');
  }, [isOpen, capture, finalConfig.enableAnnotation]);

  const submitFeedback = useCallback(
    async (formData: Record<string, string>) => {
      const payload: FeedbackPayload = {
        formData,
        screenshot,
        submissionEndpoint: finalConfig.submissionEndpoint,
        systemInfo: {
          url: window.location.href,
          userAgent: navigator.userAgent,
          resolution: `${window.screen.width}x${window.screen.height}`,
          timestamp: new Date().toISOString(),
          logs: finalConfig.captureConsoleLogs ? getCapturedLogs() : undefined,
        },
      };

      setStage('SUBMITTING');
      setSubmitError(null);
      try {
        if (finalConfig.onSubmit) {
          await finalConfig.onSubmit(payload);
        } else if (finalConfig.submissionEndpoint) {
          await submitToEndpoint(finalConfig.submissionEndpoint, payload);
        }
        setStage('SUCCESS');
        successTimer.current = setTimeout(() => {
          setIsOpen(false);
          setStage('IDLE');
          setScreenshot(null);
        }, 1500);
      } catch (error) {
        setSubmitError(error instanceof Error ? error.message : 'Feedback submission failed.');
        setStage('FORM');
      }
    },
    [finalConfig, screenshot]
  );

  const value: FeedbackContextValue = useMemo(
    () => ({
      isOpen,
      setIsOpen,
      stage,
      setStage,
      screenshot,
      setScreenshot,
      submitError,
      setSubmitError,
      config: finalConfig,
      triggerFeedback: handleStartCapture,
      submitFeedback,
    }),
    [isOpen, stage, screenshot, submitError, finalConfig, handleStartCapture, submitFeedback]
  );

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <ThemeProvider theme={muiTheme}>
        <FeedbackUI />
      </ThemeProvider>
    </FeedbackContext.Provider>
  );
};
