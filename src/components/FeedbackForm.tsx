import React, { useState } from 'react';
import { 
  Box, 
  TextField, 
  MenuItem, 
  Button, 
  CircularProgress,
  Stack 
} from '@mui/material';
import { useFeedback } from '../hooks/useFeedback';
import { FeedbackField } from '../types';

export const FeedbackForm = () => {
  const { config, setStage, setIsOpen, screenshot } = useFeedback();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Record<string, any>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const payload = { formData, screenshot };
      await config.onSubmit(payload);
      setIsOpen(false);
    } catch (error) {
      console.error("Submission failed", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Stack spacing={3}>
        {config.fields.map((field: FeedbackField) => (
          <TextField
            key={field.id}
            label={field.label}
            required={field.required}
            select={field.type === 'select'}
            multiline={field.type === 'textarea'}
            rows={field.type === 'textarea' ? 4 : 1}
            fullWidth
            variant="outlined"
            onChange={(e) => setFormData({ ...formData, [field.id]: e.target.value })}
          >
            {field.type === 'select' && field.options?.map((opt) => (
              <MenuItem key={opt} value={opt}>{opt}</MenuItem>
            ))}
          </TextField>
        ))}

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 2 }}>
          <Button 
            variant="text" 
            onClick={() => {
              if (config.enableAnnotation) {
                setStage('ANNOTATING');
              } else {
                setStage('IDLE');
                setIsOpen(false);
              }
            }}
            disabled={loading}
          >
            Back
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
      </Stack>
    </Box>
  );
};