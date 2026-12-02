export interface FeedbackField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'email';
  placeholder?: string;
  required?: boolean;
  options?: string[]; // Required if type is 'select'
  initialValue?: string;
  validation?: (value: string) => string | boolean | null;
}

export type FeedbackStage = 'IDLE' | 'CAPTURING' | 'ANNOTATING' | 'FORM' | 'SUBMITTING' | 'SUCCESS';

export type Base64Image = string | null;

export type FeedbackTheme = 'light' | 'dark' | 'auto';

export type FeedbackLogLevel = 'log' | 'info' | 'warn' | 'error' | 'debug';

export interface FeedbackLogEntry {
  level: FeedbackLogLevel;
  message: string;
  timestamp: string;
}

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
  fields: FeedbackField[];

  /**
   * Palette mode for the feedback UI. 'auto' follows the OS
   * `prefers-color-scheme` setting. Defaults to 'auto'.
   */
  theme?: FeedbackTheme;

  /**
   * When true, console.* calls are recorded while the provider is mounted
   * and the most recent entries are attached to `payload.systemInfo.logs`.
   * Defaults to false.
   */
  captureConsoleLogs?: boolean;

  /**
   * Maximum number of console entries kept in the rolling buffer.
   * Defaults to 100.
   */
  maxCapturedLogs?: number;

  /**
   * Where feedback is sent when `onSubmit` is not provided.
   * Supports `mailto:` addresses (opens the user's email client) and
   * HTTP(S) URLs (POSTs the FeedbackPayload as JSON).
   */
  submissionEndpoint?: string;

  /**
   * Custom submission handler. Overrides `submissionEndpoint` when provided.
   * Throw or reject to keep the modal open and show an error.
   */
  onSubmit?: (data: FeedbackPayload) => Promise<void> | void;
}

export interface FeedbackSystemInfo {
  url: string;
  userAgent: string;
  resolution: string;
  timestamp: string;
  logs?: FeedbackLogEntry[];
}

export interface FeedbackPayload {
  formData: Record<string, string>;
  submissionEndpoint?: string;
  screenshot?: Base64Image;
  systemInfo?: FeedbackSystemInfo;
}
