import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public guest page */}
        <Route path="/" element={<Home />} />

        {/* Robin's login page */}
        <Route path="/robin-login" element={<Login />} />

        {/* Private pages */}
        <Route element={<ProtectedRoute />}>
          <Route path="/robin-dashboard" element={<Dashboard />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
