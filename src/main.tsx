
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './index.css';
import App from './App.tsx';

import { initializeApp } from './app/initialize';
import UserProvider from './app/providers/UserProvider';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

const root = createRoot(rootElement);

root.render(<p>Загрузка My Training...</p>);

initializeApp()
  .then(({ currentUser }) => {
    root.render(
      <StrictMode>
        <UserProvider currentUser={currentUser}>
          <App />
        </UserProvider>
      </StrictMode>,
    );
  })
  .catch((error: unknown) => {
    console.error(
      'Application initialization failed',
      error,
    );

    root.render(
      <div role="alert">
        <h1>Не удалось запустить My Training</h1>
        <p>Ошибка инициализации локальной базы данных.</p>
        <button onClick={() => window.location.reload()}>
          Повторить
        </button>
      </div>,
    );
  });
