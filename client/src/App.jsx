import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import { fetchMe } from "./store/slices/authSlice";
import { SocketProvider } from "./context/SocketContext";

import Layout from "./components/layout/Layout";
import ProtectedRoute from "./components/common/ProtectedRoute";

// Pages
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import GigListPage from "./pages/gigs/GigListPage";
import GigDetailPage from "./pages/gigs/GigDetailPage";
import CreateGigPage from "./pages/gigs/CreateGigPage";
import ClientDashboard from "./pages/dashboard/ClientDashboard";
import FreelancerDashboard from "./pages/dashboard/FreelancerDashboard";
import OrderDetailPage from "./pages/orders/OrderDetailPage";
import ChatPage from "./pages/chat/ChatPage";
import ProfilePage from "./pages/profile/ProfilePage";
import EditProfilePage from "./pages/profile/EditProfilePage";
import AdminPanel from "./pages/admin/AdminPanel";
import NotFoundPage from "./pages/NotFoundPage";

function App() {
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector((s) => s.auth);

  useEffect(() => {
    dispatch(fetchMe());
  }, [dispatch]);

  const getDashboard = () => {
    if (!user) return <Navigate to="/login" replace />;
    return user.role === "freelancer" ? (
      <Navigate to="/dashboard/freelancer" replace />
    ) : user.role === "admin" ? (
      <Navigate to="/admin" replace />
    ) : (
      <Navigate to="/dashboard/client" replace />
    );
  };

  return (
    <BrowserRouter>
      <SocketProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#24242f",
              color: "#f4f4f6",
              border: "1px solid rgba(255,255,255,0.08)",
            },
          }}
        />
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<LandingPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="gigs" element={<GigListPage />} />
            <Route path="gigs/:id" element={<GigDetailPage />} />
            <Route path="profile/:id" element={<ProfilePage />} />

            {/* Protected Routes */}
            <Route
              path="dashboard"
              element={<ProtectedRoute>{getDashboard()}</ProtectedRoute>}
            />
            <Route
              path="dashboard/client"
              element={
                <ProtectedRoute roles={["client"]}>
                  <ClientDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="dashboard/freelancer"
              element={
                <ProtectedRoute roles={["freelancer"]}>
                  <FreelancerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="gigs/create"
              element={
                <ProtectedRoute roles={["freelancer"]}>
                  <CreateGigPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="orders/:id"
              element={
                <ProtectedRoute>
                  <OrderDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="chat/:id"
              element={
                <ProtectedRoute>
                  <ChatPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="profile/edit"
              element={
                <ProtectedRoute>
                  <EditProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/*"
              element={
                <ProtectedRoute roles={["admin"]}>
                  <AdminPanel />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </SocketProvider>
    </BrowserRouter>
  );
}

export default App;
