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
   * Extra headers merged into the POST to `submissionEndpoint` — e.g. an
   * auth token for a serverless feedback backend. Ignored for `mailto:`
   * endpoints and when `onSubmit` is provided.
   */
  submissionHeaders?: Record<string, string>;

  /**
   * z-index of the fixed feedback trigger. Defaults to 1200, just below
   * MUI's modal layer (1300). Raise it if the trigger sits under the host
   * app's own overlays.
   */
  ribbonZIndex?: number;

  /**
   * Viewport width (px) at or below which mobile behavior kicks in:
   * the modal becomes full-screen and `mobileTrigger` /
   * `enableMobileAnnotation` apply. Defaults to 768.
   */
  mobileBreakpoint?: number;

  /**
   * Which trigger to render on mobile viewports: 'ribbon' keeps the corner
   * ribbon, 'fab' shows a small circular button, 'hidden' renders no trigger
   * (the keyboard shortcut still fires where a keyboard exists).
   * Defaults to 'ribbon'.
   */
  mobileTrigger?: 'ribbon' | 'fab' | 'hidden';

  /**
   * Whether screenshot capture/annotation is allowed on mobile viewports.
   * html2canvas is slow and memory-heavy on phones, so this defaults to
   * false — mobile users go straight to the form.
   */
  enableMobileAnnotation?: boolean;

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
