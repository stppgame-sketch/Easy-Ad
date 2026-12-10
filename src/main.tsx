import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import AdDraftProvider from './features/ads/AdDraftProvider';
import AuthProvider from './features/auth/AuthProvider';
import PointsProvider from './features/points/PointsProvider';
import RegionProvider from './features/region/RegionProvider';
import './styles/tokens.css';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PointsProvider>
          <RegionProvider>
            <AdDraftProvider>
              <App />
            </AdDraftProvider>
          </RegionProvider>
        </PointsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
