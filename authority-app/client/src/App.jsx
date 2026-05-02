import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Tourists from "./pages/Tourists";
import TouristDetails from "./pages/TouristDetails";
import Incidents from "./pages/Incidents";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

function App() {
  return (
    <BrowserRouter>
      <div className="flex h-screen bg-slate-900">
        <Sidebar />

        <div className="flex-1 flex flex-col">
          <Topbar />

          <div className="p-6 overflow-auto flex-1">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/tourists" element={<Tourists />} />
              <Route path="/tourists/:id" element={<TouristDetails />} />
              <Route path="/incidents" element={<Incidents />} />
            </Routes>
          </div>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
