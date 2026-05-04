import React, { useState } from 'react';
import ImportDashboard from './pages/ImportDashboard';
import CategoryManagement from './pages/CategoryManagement';
import InventoryManagement from './pages/InventoryManagement';
import StorefrontManagement from './pages/StorefrontManagement';
import ServiceManagement from './pages/ServiceManagement';
import './styles/Globals.css';

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');

  return (
    <div className="App">
      {currentPage === 'dashboard' ? (
        <ImportDashboard 
          onNavigateToInventory={() => setCurrentPage('inventory')} 
          onNavigateToStorefront={() => setCurrentPage('storefront')} 
          onNavigateToService={() => setCurrentPage('service')}
        />
      ) : currentPage === 'inventory' ? (
        <InventoryManagement onBack={() => setCurrentPage('dashboard')} />
      ) : currentPage === 'categories' ? (
        <CategoryManagement 
          onBack={() => setCurrentPage('dashboard')} 
        />
      ) : currentPage === 'storefront' ? (
        <StorefrontManagement 
          onBack={() => setCurrentPage('dashboard')} 
        />
      ) : (
        <ServiceManagement 
          onBack={() => setCurrentPage('dashboard')} 
        />
      )}
    </div>
  );
}

export default App;
