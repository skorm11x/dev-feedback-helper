import { useState, type CSSProperties } from 'react';
import ReactDOM from 'react-dom/client';
import {
  FeedbackProvider,
  type FeedbackConfig,
  type FeedbackPayload,
} from '@skorm11x/dev-feedback-banner';
import './index.css';

// eslint-disable-next-line react-refresh/only-export-components
function App() {
  const [example, setExample] = useState<'email' | 'api' | 'custom'>('email');

  // Endpoint-only config: the provider opens a pre-filled email for mailto: endpoints.
  const emailConfig: FeedbackConfig = {
    position: 'top-left',
    primaryColor: '#10b981',
    submissionEndpoint: 'mailto:feedback@yourcompany.com',
    fields: [
      {
        id: 'type',
        label: 'Issue Type',
        type: 'select',
        options: ['Bug', 'UI', 'Feature'],
        required: true,
      },
      { id: 'msg', label: 'Message', type: 'textarea', required: true },
    ],
  };

  // Endpoint-only config: the provider POSTs the FeedbackPayload (incl. screenshot + systemInfo) as JSON.
  const apiConfig: FeedbackConfig = {
    position: 'top-right',
    primaryColor: '#dc2626',
    enableAnnotation: true,
    captureConsoleLogs: true,
    submissionEndpoint: 'https://httpbin.org/post',
    fields: [
      {
        id: 'type',
        label: 'Issue Type',
        type: 'select',
        options: ['Bug', 'UI', 'Feature'],
        required: true,
      },
      { id: 'msg', label: 'Message', type: 'textarea', required: true },
    ],
  };

  // Full control: custom onSubmit receives the whole payload.
  const customConfig: FeedbackConfig = {
    position: 'bottom-right',
    primaryColor: '#7c3aed',
    ribbonLabel: 'REPORT BUG',
    enableAnnotation: true,
    theme: 'dark',
    captureConsoleLogs: true,
    maxCapturedLogs: 25,
    keyboardShortcut: 'ctrl+shift+b',
    fields: [
      {
        id: 'email',
        label: 'Contact Email',
        type: 'email',
        placeholder: 'you@example.com',
      },
      {
        id: 'severity',
        label: 'Severity',
        type: 'select',
        options: ['Low', 'Medium', 'High'],
        required: true,
        initialValue: 'Medium',
      },
      {
        id: 'msg',
        label: 'What happened?',
        type: 'textarea',
        required: true,
        validation: (value) =>
          value.length < 10 ? 'Please describe the issue in at least 10 characters' : null,
      },
    ],
    onSubmit: async (payload: FeedbackPayload) => {
      // Replace with your own API call, SDK, etc.
      console.log('Feedback payload:', payload);
      alert(
        `Payload captured!\n\n` +
          `URL: ${payload.systemInfo?.url}\n` +
          `Resolution: ${payload.systemInfo?.resolution}\n` +
          `Logs captured: ${payload.systemInfo?.logs?.length ?? 0}\n` +
          `Screenshot attached: ${payload.screenshot ? 'yes' : 'no'}\n\n` +
          `See console for the full payload.`
      );
    },
  };

  const configs = { email: emailConfig, api: apiConfig, custom: customConfig };
  const config = configs[example];

  const navButton = (key: keyof typeof configs, label: string, color: string) => (
    <button
      className={`demo-nav-btn${example === key ? ' active' : ''}`}
      style={{ '--btn-c': color } as CSSProperties}
      onClick={() => setExample(key)}
    >
      {label}
    </button>
  );

  return (
    <div style={{ minHeight: '100vh' }}>
      <nav className="demo-nav">
        {navButton('email', 'Email Example', '#10b981')}
        {navButton('api', 'API + Annotation', '#dc2626')}
        {navButton('custom', 'Custom onSubmit', '#7c3aed')}
      </nav>
      <div style={{ padding: '40px', maxWidth: '800px', margin: '0 auto' }}>
        <FeedbackProvider config={config}>
          <h1 style={{ color: config.primaryColor }}>
            {example === 'email' && 'Email Feedback Test'}
            {example === 'api' && 'Annotation + API Test'}
            {example === 'custom' && 'Custom Handler Test'}
          </h1>
          <p>
            {example === 'email' && 'Submit → opens email client with pre-filled details!'}
            {example === 'api' && 'Annotate screenshot → POST to API → check Network tab!'}
            {example === 'custom' &&
              'Dark theme + validation + console log capture + full payload → console!'}
          </p>
          <p>
            <strong>Try:</strong> Click the ribbon or press{' '}
            <b>{example === 'custom' ? 'Ctrl+Shift+B' : 'Ctrl+Shift+F'}</b>
          </p>
        </FeedbackProvider>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
