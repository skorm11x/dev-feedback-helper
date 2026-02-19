import { useContext } from 'react';
import { FeedbackContext } from '../context/FeedbackProvider';

export const useFeedback = () => {
  const context = useContext(FeedbackContext);
  
  if (!context) {
    throw new Error(
      'useFeedback must be used within a FeedbackProvider. ' +
      'Check if you wrapped your root component.'
    );
  }
  
  return context;
};