import React, { useState, useCallback } from 'react';
import ImportDashboard from './pages/ImportDashboard';
import CategoryManagement from './pages/CategoryManagement';
import InventoryManagement from './pages/InventoryManagement';
import StockRemainingPage from './pages/StockRemainingPage';
import SalesByTypePage from './pages/SalesByTypePage';
import SalesSparePartsPage from './pages/SalesSparePartsPage';
import StockMonthPage from './pages/StockMonthPage';
import StorefrontManagement from './pages/StorefrontManagement';
import ServiceManagement from './pages/ServiceManagement';
import './styles/Globals.css';

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [dashboardFocusTab, setDashboardFocusTab] = useState(null);

  const clearDashboardFocusTab = useCallback(() => setDashboardFocusTab(null), []);

  const handleStandaloneNav = useCallback((tabId) => {
    if (tabId === 'stock_remaining') {
      setCurrentPage('stockRemaining');
      return;
    }
    if (tabId === 'sales_by_type') {
      setCurrentPage('salesByType');
      return;
    }
    if (tabId === 'sales') {
      setCurrentPage('salesSpare');
      return;
    }
    if (tabId === 'stock_month') {
      setCurrentPage('stockMonth');
      return;
    }
    setDashboardFocusTab(tabId);
    setCurrentPage('dashboard');
  }, []);

  return (
    <div className="App">
      {currentPage === 'dashboard' ? (
        <ImportDashboard 
          focusTab={dashboardFocusTab}
          onFocusTabConsumed={clearDashboardFocusTab}
          onNavigateToInventory={() => setCurrentPage('inventory')}
          onNavigateToStockRemaining={() => setCurrentPage('stockRemaining')}
          onNavigateToSalesByType={() => setCurrentPage('salesByType')}
          onNavigateToSalesSpareParts={() => setCurrentPage('salesSpare')}
          onNavigateToStockMonth={() => setCurrentPage('stockMonth')}
          onNavigateToStorefront={() => setCurrentPage('storefront')} 
          onNavigateToService={() => setCurrentPage('service')}
        />
      ) : currentPage === 'stockRemaining' ? (
        <StockRemainingPage onSelectMainTab={handleStandaloneNav} />
      ) : currentPage === 'salesByType' ? (
        <SalesByTypePage onSelectMainTab={handleStandaloneNav} />
      ) : currentPage === 'salesSpare' ? (
        <SalesSparePartsPage onSelectMainTab={handleStandaloneNav} />
      ) : currentPage === 'stockMonth' ? (
        <StockMonthPage onSelectMainTab={handleStandaloneNav} />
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
