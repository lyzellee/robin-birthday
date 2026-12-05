import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import API from "../services/api";

function ProtectedRoute() {
  const [authenticated, setAuthenticated] = useState(null);

  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        const response = await API.get("/auth/check");
        setAuthenticated(response.data.authenticated === true);
      } catch {
        setAuthenticated(false);
      }
    };

    checkAuthentication();
  }, []);

  if (authenticated === null) {
    return <div className="auth-loading">Checking authentication...</div>;
  }

  return authenticated ? <Outlet /> : <Navigate to="/robin-login" replace />;
}

export default ProtectedRoute;
