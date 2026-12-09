import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import store from './store';
import App from './App';
import LocaleRoot from './i18n/LocaleRoot';
import { applyDocumentLocale } from './i18n/locale';
import { registerServiceWorker } from './utils/pwa/registerServiceWorker';

const THEME_KEY = 'centrafx.theme';
const storedTheme = localStorage.getItem(THEME_KEY);
// tikker.trade defaults to dark (P1 Ultraviolet); light is one toggle away.
const initialTheme = storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : 'dark';
document.documentElement.setAttribute('data-theme', initialTheme);
applyDocumentLocale();
registerServiceWorker();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <LocaleRoot>
        <App />
      </LocaleRoot>
    </Provider>
  </StrictMode>
);