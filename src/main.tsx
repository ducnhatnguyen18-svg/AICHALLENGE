import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary';
import {AppPreferencesProvider} from './contexts/AppContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary
    title="Ứng dụng vừa gặp sự cố hiển thị"
    description="Bạn có thể thử đặt lại hoặc tải lại trang để tiếp tục sử dụng MathHelp."
    resetLabel="Thử lại"
    onReset={() => window.location.reload()}
  >
    <AppPreferencesProvider>
      <App />
    </AppPreferencesProvider>
  </ErrorBoundary>,
);
