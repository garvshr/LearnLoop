import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import AdminDashboard from "./admin/AdminDashboard.jsx";
import "./index.css";

// The admin dashboard lives at /admin and keeps its own layout,
// separate from the student-facing app shell.
const pathname = window.location.pathname.toLowerCase();
const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {isAdminRoute ? <AdminDashboard /> : <App />}
  </React.StrictMode>
);
