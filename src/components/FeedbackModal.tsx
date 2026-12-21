import React from 'react';
import { Modal, Box, Typography, IconButton, Divider } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useFeedback } from '../hooks/useFeedback';
import { useIsMobile } from '../hooks/useIsMobile';

interface ModalProps {
  title: string;
  children: React.ReactNode;
}

export const FeedbackModal = ({ title, children }: ModalProps) => {
  const { isOpen, setIsOpen, setStage, setScreenshot, setSubmitError, config } = useFeedback();
  const isMobile = useIsMobile(config.mobileBreakpoint);

  // On phones the modal becomes a full-screen sheet: the corner ribbon
  // pattern leaves no room for a floating dialog, and a sheet survives the
  // virtual keyboard better. dvh tracks the *dynamic* viewport so iOS
  // Safari's collapsing toolbar can't clip the content.
  const style = {
    position: 'absolute' as const,
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: isMobile ? '100%' : '90%',
    maxWidth: isMobile ? 'none' : 900,
    height: isMobile ? '100%' : 'auto',
    maxHeight: isMobile ? '100dvh' : '90dvh',
    bgcolor: 'background.paper',
    color: 'text.primary',
    borderRadius: isMobile ? 0 : 4,
    boxShadow: 24,
    display: 'flex',
    flexDirection: 'column',
    outline: 'none',
    overflow: 'hidden',
    paddingTop: 'env(safe-area-inset-top, 0px)',
    paddingBottom: 'env(safe-area-inset-bottom, 0px)',
    '@supports not (height: 1dvh)': {
      maxHeight: isMobile ? '100vh' : '90vh',
    },
  };

  const handleClose = () => {
    setIsOpen(false);
    setStage('IDLE');
    setScreenshot(null);
    setSubmitError(null);
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      aria-labelledby="feedback-modal-title"
      closeAfterTransition
      slotProps={{
        backdrop: {
          sx: { backdropFilter: 'blur(4px)', backgroundColor: 'rgba(0,0,0,0.6)' },
        },
      }}
    >
      <Box sx={style}>
        <Box
          sx={{
            p: 2,
            px: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography
            id="feedback-modal-title"
            variant="h6"
            component="h2"
            sx={{ fontWeight: 'bold' }}
            color="text.primary"
          >
            {title}
          </Typography>
          <IconButton onClick={handleClose} size="small" aria-label="close">
            <CloseIcon />
          </IconButton>
        </Box>

        <Divider />
        <Box sx={{ p: 3, overflowY: 'auto', flex: 1 }}>{children}</Box>
      </Box>
    </Modal>
  );
};
