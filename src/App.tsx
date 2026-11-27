
import AppRouter from './app/router';
import PwaUpdate from './features/pwa-update/PwaUpdate';

import './App.css';

export default function App() {
  return (
    <>
      <AppRouter />
      <PwaUpdate />
    </>
  );
}
