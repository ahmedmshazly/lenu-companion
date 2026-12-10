import React from 'react'; import {createRoot} from 'react-dom/client'; import App from './App'; import './tokens.css'; import './base.css'; import './components.css'; import './motion.css';
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
