import { Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ReadingListProvider } from './context/ReadingListContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import BookDetail from './pages/BookDetail.jsx';
import ReadingListPage from './pages/ReadingListPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import SpaceBookingPage from './pages/SpaceBookingPage.jsx';
import MyRequestsPage from './pages/MyRequestsPage.jsx';
import AdminBorrowRequestsPage from './pages/AdminBorrowRequestsPage.jsx';
import AdminBookingsPage from './pages/AdminBookingsPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <ReadingListProvider>
        <Navbar />
        <main className="container">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/books/:id" element={<BookDetail />} />
            <Route path="/reading-list" element={<ReadingListPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/book-space"
              element={
                <ProtectedRoute>
                  <SpaceBookingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-requests"
              element={
                <ProtectedRoute>
                  <MyRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/borrow-requests"
              element={
                <ProtectedRoute roles={['LIBRARIAN']}>
                  <AdminBorrowRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <ProtectedRoute roles={['LIBRARIAN']}>
                  <AdminBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="*"
              element={
                <div className="state-box">
                  <h2>Page not found</h2>
                  <Link to="/">Back to the catalog</Link>
                </div>
              }
            />
          </Routes>
        </main>
      </ReadingListProvider>
    </AuthProvider>
  );
}