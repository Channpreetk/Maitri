import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css'
import '@fortawesome/fontawesome-free/css/all.min.css'
import './App.css'

// Import components
import HomeNavbar from './components/HomeNavbar'
import NavigationNavbar from './components/NavigationNavbar'
import Home from './components/Home'
import Chatbot from './components/Chatbot'
import DietPlanner from './components/DietPlanner'
import Doctors from './components/Doctors'
import Community from './components/Community'
import Login from './components/Login'
import Footer from './components/Footer'
import Profile from './components/Profile'

// Admin components
import AdminLayout from './components/admin/AdminLayout'
import AdminDashboard from './components/admin/AdminDashboard'
import UserManagement from './components/admin/UserManagement'
import AppointmentManagement from './components/admin/AppointmentManagement'
import CommunityManagement from './components/admin/CommunityManagement'

import NotFound from './components/NotFound'

// Import contexts
import { UserProvider } from './context/UserContext'
import { ErrorProvider } from './context/ErrorContext'

function AppContent() {
  const location = useLocation()
  const hiddenFooterRoutes = ['/chatbot']
  const definedRoutes = ['/', '/home', '/chatbot', '/diet-planner', '/doctors', '/community', '/login', '/profile', '/admin', '/admin/dashboard', '/admin/users', '/admin/appointments', '/admin/community']
  const is404Page = !definedRoutes.some(route => location.pathname.startsWith(route))
  const shouldHideFooter = hiddenFooterRoutes.includes(location.pathname) || is404Page
  const shouldHideNavbar = is404Page
  
  // Use HomeNavbar for home page, NavigationNavbar for all other pages
  // Hide navbar for admin pages
  const isHomePage = location.pathname === '/' || location.pathname === '/home'
  const isAdminPage = location.pathname.startsWith('/admin')

  return (
    <div className="App">
      {!shouldHideNavbar && !isAdminPage && (isHomePage ? <HomeNavbar /> : <NavigationNavbar />)}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/chatbot" element={<Chatbot />} />
        <Route path="/diet-planner" element={<DietPlanner />} />
        <Route path="/doctors" element={<Doctors />} />
        <Route path="/community" element={<Community />} />
        <Route path="/login" element={<Login />} />
        <Route path="/profile" element={<Profile />} />
        
        {/* Admin Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="appointments" element={<AppointmentManagement />} />
          <Route path="community" element={<CommunityManagement />} />
        </Route>
        
        {/* 404 Catch-all route - must be last */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!shouldHideFooter && !isAdminPage && <Footer />}
    </div>
  )
}

function App() {
  console.log('🚀 Maitri App Loading...');
  
  return (
    <Router>
      <ErrorProvider>
        <UserProvider>
          <AppContent />
        </UserProvider>
      </ErrorProvider>
    </Router>
  )
}

export default App
