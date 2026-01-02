import React, { useContext, lazy, Suspense } from "react";
import {
  HashRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "@fontsource/poppins";

import { AppContent } from "./context/appContext";
import CloseButton from "./components/closeButton";
import SplashScreen from "./pages/splashScreen";
import Loading from "./components/loading";

const Home = lazy(() => import("./pages/home"));
const Login = lazy(() => import("./pages/login"));
const Register = lazy(() => import("./pages/register"));
const ForgotPassword = lazy(() => import("./pages/forgotPassword"));
const VerifyEmail = lazy(() => import("./pages/verifyEmail"));
const Profile = lazy(() => import("./pages/profile"));
const Settings = lazy(() => import("./pages/settings"));
const ShowData = lazy(() => import("./pages/showData"));
const Visitor = lazy(() => import("./pages/visitor"));
const PageNotFound = lazy(() => import("./pages/404"));

/**
 * Main App component that handles routing and authentication
 * @returns {React.JSX.Element} The App component
 */
export default function App() {
  const { isLoggedin, loading } = useContext(AppContent);

  if (loading) return <SplashScreen />;

  return (
    <div className="font-sans">
      <Router>
        <CloseButton />
        <ToastContainer />
        <Routes>
          <Suspense fallback={<Loading />}>
            <Route
              path="/"
              element={
                isLoggedin ? <Navigate to="/home" /> : <Navigate to="/login" />
              }
            />

            <Route path="/register" element={<Register />} />
            <Route
              path="/login"
              element={isLoggedin ? <Navigate to="/home" /> : <Login />}
            />

            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />

            <Route
              path="/home"
              element={isLoggedin ? <Home /> : <Navigate to="/login" />}
            />
            <Route path="/visitor-count" element={<Visitor />} />
            <Route path="/show-data" element={<ShowData />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/profile" element={<Profile />} />

            <Route path="*" element={<PageNotFound />} />
          </Suspense>
        </Routes>
      </Router>
    </div>
  );
}
