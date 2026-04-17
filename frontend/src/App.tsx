import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import AccountDetail from "./pages/AccountDetail";
import Accounts from "./pages/Accounts";
import Dashboard from "./pages/Dashboard";
import SearchResults from "./pages/SearchResults";
import Tickets from "./pages/Tickets";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/accounts" element={<Accounts />} />
        <Route path="/accounts/:id" element={<AccountDetail />} />
        <Route path="/tickets" element={<Tickets />} />
        <Route path="/search" element={<SearchResults />} />
      </Route>
    </Routes>
  );
}
