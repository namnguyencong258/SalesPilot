import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedLayout } from "./layouts/ProtectedLayout";
import { ContactsPage } from "./pages/ContactsPage";
import { AuditLogsPage } from "./pages/AuditLogsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DealsPage } from "./pages/DealsPage";
import { LeadsPage } from "./pages/LeadsPage";
import { LoginPage } from "./pages/LoginPage";

function App() {
  return (
    <Routes>
      <Route element={<LoginPage />} path="/login" />
      <Route element={<ProtectedLayout />} path="/">
        <Route element={<DashboardPage />} index />
        <Route element={<LeadsPage />} path="leads" />
        <Route element={<ContactsPage />} path="contacts" />
        <Route element={<DealsPage />} path="deals" />
        <Route element={<AuditLogsPage />} path="audit-logs" />
      </Route>
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  );
}

export default App;
