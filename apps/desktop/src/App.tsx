import { BrowserProvider } from './providers/BrowserProvider';
import { AIProvider } from './providers/AIProvider';
import { SecurityProvider } from './providers/SecurityProvider';
import BrowserWindow from './components/BrowserWindow';
import './App.css';

function App() {
  return (
    <SecurityProvider>
      <AIProvider>
        <BrowserProvider>
          <div className="h-screen w-screen overflow-hidden bg-secondary-50">
            <BrowserWindow />
          </div>
        </BrowserProvider>
      </AIProvider>
    </SecurityProvider>
  );
}

export default App;