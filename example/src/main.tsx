import { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { FeedbackProvider, type FeedbackConfig, type FeedbackPayload } from 'dev-feedback-banner';

// eslint-disable-next-line react-refresh/only-export-components
function App() {
  const [example, setExample] = useState<'email' | 'api'>('email');

  const emailConfig: FeedbackConfig = {
    position: 'top-left',
    primaryColor: '#10b981',
    submissionEndpoint: 'mailto:feedback@yourcompany.com',
    fields: [
      { id: 'type', label: 'Issue Type', type: 'select', options: ['Bug', 'UI', 'Feature'], required: true },
      { id: 'msg', label: 'Message', type: 'textarea', required: true }
    ],
    onSubmit: async (payload: FeedbackPayload) => {
      const subject = encodeURIComponent(`[Feedback] ${payload.formData.type}`);
      const body = encodeURIComponent([
        `Type: ${payload.formData.type}`,
        `Message: ${payload.formData.msg}`,
      ].join('\n'));
      
      window.location.href = `mailto:feedback@yourcompany.com?subject=${subject}&body=${body}`;
      return new Promise(res => setTimeout(res, 500));
    }
  };

  const apiConfig: FeedbackConfig = {
    position: 'top-right',
    primaryColor: '#dc2626',
    enableAnnotation: true,
    submissionEndpoint: 'https://httpbin.org/post',
    fields: [
      { id: 'type', label: 'Issue Type', type: 'select', options: ['Bug', 'UI', 'Feature'], required: true },
      { id: 'msg', label: 'Message', type: 'textarea', required: true }
    ],
    onSubmit: async (payload: FeedbackPayload) => {      
      const response = await fetch('https://httpbin.org/post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      console.log('API Response:', await response.json());
      return new Promise(res => setTimeout(res, 1000));
    }
  };

  const config = example === 'email' ? emailConfig : apiConfig;

  return (
    <div style={{ minHeight: '100vh', fontFamily: 'sans-serif' }}>
      <nav style={{ 
        background: '#f8fafc', 
        padding: '1rem', 
        borderBottom: '1px solid #e2e8f0',
        display: 'flex', 
        gap: '1rem',
        justifyContent: 'center'
      }}>
        <button 
          onClick={() => setExample('email')}
          style={{
            padding: '0.5rem 1rem',
            border: '2px solid #10b981',
            background: example === 'email' ? '#10b981' : 'white',
            color: example === 'email' ? 'white' : '#10b981',
            borderRadius: '6px',
            cursor: 'pointer'
          }}
        >
          📧 Email Example
        </button>
        <button 
          onClick={() => setExample('api')}
          style={{
            padding: '0.5rem 1rem',
            border: '2px solid #dc2626',
            background: example === 'api' ? '#dc2626' : 'white',
            color: example === 'api' ? 'white' : '#dc2626',
            borderRadius: '6px',
            cursor: 'pointer'
          }}
        >
          🖼️ API + Annotation
        </button>
      </nav>
      <div style={{ padding: '40px', maxWidth: '800px', margin: '0 auto' }}>
        <FeedbackProvider config={config}>
          <h1 style={{ color: config.primaryColor }}>
            {example === 'email' ? '📧 Email Feedback Test' : '🖼️ Annotation + API Test'}
          </h1>
          <p>
            {example === 'email' 
              ? 'Submit → opens email client with pre-filled details!' 
              : 'Annotate screenshot → POST to API → check Network tab!'
            }
          </p>
          <p><strong>Try:</strong> Click ribbon or <b>Ctrl+Shift+F</b></p>
        </FeedbackProvider>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
