import React, { useState } from 'react';
import {
  Box,
  TextField,
  MenuItem,
  Button,
  CircularProgress,
  Stack,
  Alert,
  Typography,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { useFeedback } from '../hooks/useFeedback';
import type { FeedbackField } from '../types';

// navigator.clipboard.write + ClipboardItem(image/png): Chromium & recent
// Safari only; Firefox lacks write() entirely. Gate the button on support.
const canCopyImage = () =>
  typeof navigator !== 'undefined' &&
  !!navigator.clipboard &&
  'write' in navigator.clipboard &&
  typeof ClipboardItem !== 'undefined';

const collectInitialData = (fields: FeedbackField[]): Record<string, string> =>
  fields.reduce<Record<string, string>>((acc, field) => {
    acc[field.id] = field.initialValue ?? '';
    return acc;
  }, {});

export const FeedbackForm = () => {
  const {
    config,
    setStage,
    setIsOpen,
    submitFeedback,
    submitError,
    setSubmitError,
    annotationEnabled,
    screenshot,
  } = useFeedback();
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formData, setFormData] = useState<Record<string, string>>(() =>
    collectInitialData(config.fields)
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    config.fields.forEach((field) => {
      const value = formData[field.id] ?? '';
      if (field.required && !value.trim()) {
        errors[field.id] = `${field.label} is required`;
        return;
      }
      if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        errors[field.id] = `${field.label} must be a valid email address`;
        return;
      }
      if (field.validation) {
        const result = field.validation(value);
        if (typeof result === 'string') errors[field.id] = result;
        else if (result === false) errors[field.id] = `${field.label} is invalid`;
      }
    });
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await submitFeedback(formData);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: FeedbackField, value: string) => {
    setFormData((prev) => ({ ...prev, [field.id]: value }));
    if (fieldErrors[field.id]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field.id];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  const handleBack = () => {
    if (annotationEnabled) {
      setStage('ANNOTATING');
    } else {
      setStage('IDLE');
      setIsOpen(false);
    }
  };

  const handleCopyScreenshot = async () => {
    if (!screenshot) return;
    try {
      const blob = await (await fetch(screenshot)).blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('dev-feedback-banner: clipboard copy failed', err);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Stack spacing={3}>
        {submitError && <Alert severity="error">{submitError}</Alert>}

        {config.fields.map((field: FeedbackField) => (
          <TextField
            key={field.id}
            label={field.label}
            name={field.id}
            type={field.type === 'email' ? 'email' : 'text'}
            required={field.required}
            select={field.type === 'select'}
            multiline={field.type === 'textarea'}
            rows={field.type === 'textarea' ? 4 : 1}
            placeholder={field.placeholder}
            value={formData[field.id] ?? ''}
            error={Boolean(fieldErrors[field.id])}
            helperText={fieldErrors[field.id]}
            fullWidth
            variant="outlined"
            onChange={(e) => handleChange(field, e.target.value)}
          >
            {field.type === 'select' &&
              field.options?.map((opt) => (
                <MenuItem key={opt} value={opt}>
                  {opt}
                </MenuItem>
              ))}
          </TextField>
        ))}

        {screenshot && config.submissionEndpoint?.startsWith('mailto:') && (
          <Typography variant="caption" color="text.secondary">
            Email drafts can&apos;t embed images — copy the screenshot below and paste it into the
            email (Ctrl/Cmd+V).
          </Typography>
        )}

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2,
            mt: 2,
          }}
        >
          {screenshot && canCopyImage() ? (
            <Button
              variant="outlined"
              size="small"
              onClick={handleCopyScreenshot}
              startIcon={<ContentCopyIcon />}
              disabled={loading || copied}
            >
              {copied ? 'Copied!' : 'Copy screenshot'}
            </Button>
          ) : (
            <span />
          )}
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button variant="text" onClick={handleBack} disabled={loading}>
              {annotationEnabled ? 'Back' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{ bgcolor: config.primaryColor, '&:hover': { opacity: 0.9 } }}
              startIcon={loading && <CircularProgress size={20} color="inherit" />}
            >
              {loading ? 'Sending...' : 'Submit Feedback'}
            </Button>
          </Box>
        </Box>
      </Stack>
    </Box>
  );
};
