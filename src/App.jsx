import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/layout/Navbar';
import Home from './pages/Home';
import Products from './pages/Products';
import Categories from './pages/Categories';
import Cart from './pages/Cart';
import Login from './pages/Login';
import Register from './pages/Register';
import Sellers from './pages/Sellers';
import Support from './pages/Support';
import Legal from './pages/Legal';
import Profile from './pages/Profile';
import Orders from './pages/Orders';
import SellerDashboard from './pages/SellerDashboard';
import SellerWallet from './pages/SellerWallet';
import AdminDisputes from './pages/AdminDisputes';
import AdminDashboard from './pages/AdminDashboard';
import ProductDetails from './pages/ProductDetails';

function AppContent() {
  const location = useLocation();
  const hideNavbarPaths = ['/login', '/register'];
  const showNavbar = !hideNavbarPaths.includes(location.pathname);

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      {showNavbar && <Navbar />}
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/sellers" element={<Sellers />} />
          <Route path="/support" element={<Support />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/legal" element={<Legal />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/seller/dashboard" element={<SellerDashboard />} />
          <Route path="/seller/wallet" element={<SellerWallet />} />
          <Route path="/wallet" element={<SellerWallet />} />
          <Route path="/admin/disputes" element={<AdminDisputes />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          {/* Other routes will go here: /dashboard */}
          <Route path="*" element={<div className="pt-24 text-center">404 - Not Found</div>} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <AppContent />
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
