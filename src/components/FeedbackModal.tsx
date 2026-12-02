import React from 'react';
import { Modal, Box, Typography, IconButton, Divider } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useFeedback } from '../hooks/useFeedback';

interface ModalProps {
  title: string;
  children: React.ReactNode;
}

const style = {
  position: 'absolute' as const,
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: '90%',
  maxWidth: 900,
  maxHeight: '90vh',
  bgcolor: 'background.paper',
  color: 'text.primary',
  borderRadius: 4,
  boxShadow: 24,
  display: 'flex',
  flexDirection: 'column',
  outline: 'none',
  overflow: 'hidden',
};

export const FeedbackModal = ({ title, children }: ModalProps) => {
  const { isOpen, setIsOpen, setStage, setScreenshot, setSubmitError } = useFeedback();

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
            fontWeight="bold"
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
