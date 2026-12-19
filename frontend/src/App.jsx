import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { Navbar } from './components/common/Navbar';
import { AppRoutes } from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CityProvider>
          <div className="min-h-screen bg-slate-50">
            <Navbar />
            <main>
              <AppRoutes />
            </main>
          </div>
        </CityProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

