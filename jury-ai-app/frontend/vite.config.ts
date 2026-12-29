import { loadEnv } from 'vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const allEnv = { ...env, ...process.env };

  const publicKeys = [
    'REACT_APP_TERMS_URL', 'REACT_APP_PRIVACY_URL',
    'REACT_APP_API_URL', 'REACT_APP_CHATBOT_API_URL',
    'REACT_APP_FIREBASE_API_KEY', 'REACT_APP_FIREBASE_AUTH_DOMAIN',
    'REACT_APP_FIREBASE_PROJECT_ID', 'REACT_APP_FIREBASE_APP_ID',
    'REACT_APP_FIREBASE_MESSAGING_SENDER_ID'
  ];
  const injectedEnv = Object.fromEntries(publicKeys.map(key =>
    [`process.env.${key}`, JSON.stringify(allEnv[key] || '')]
  ));

  return {
    plugins: [react()],
    define: {
      ...injectedEnv,
    },
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: true,
        },
      },
    },
  };
});
