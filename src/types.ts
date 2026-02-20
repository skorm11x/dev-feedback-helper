export interface FeedbackField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'email';
  placeholder?: string;
  required?: boolean;
  options?: string[];     // Only for type: 'select'
  initialValue?: string;
  validation?: (value: any) => string | boolean | null;
}

export type FeedbackStage = 'IDLE' | 'CAPTURING' | 'ANNOTATING' | 'FORM' | 'SUBMITTING' | 'SUCCESS';

export type Base64Image = string | null;

export interface CanvasProps {
  screenshot: Base64Image;
  onSave: (finalImg: Base64Image) => void;
  onCancel?: () => void;
}

export interface FeedbackConfig {
  // UI Customization
  primaryColor?: string;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  ribbonLabel?: string;
  modalTitle?: string;
  enableAnnotation?: boolean;
  enableKeyboard?: boolean;
  keyboardShortcut?: string;
  fields: Array<{
    id: string;
    label: string;
    type: 'text' | 'textarea' | 'select' | 'email';
    required?: boolean;
    placeholder?: string;
    options?: string[]; // Required if type is 'select'
  }>;

  onSubmit: (data: FeedbackPayload) => Promise<void> | void;
}

export interface FeedbackPayload {
  formData: Record<string, any>;
  submissionEndpoint?: string;
  screenshot?: Base64Image;
  systemInfo?: {
    url: string;
    userAgent: string;
    resolution: string;
    timestamp: string;
    logs: any; 
  };
}