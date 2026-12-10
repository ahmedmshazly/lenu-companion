import { createRoot } from 'react-dom/client';
import '@lenu/ledger/base.css';
import './app.css';
import { LangProvider } from './i18n';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <LangProvider>
    <App />
  </LangProvider>
);
