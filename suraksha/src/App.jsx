import { Route, Routes } from "react-router-dom"
import LandingPage from "./pages/LandingPage"
import Register from "./pages/Register"
import TouristLayout from "./layout/TouristLayout"
import Home from "./pages/Home"
import MapPage from "./pages/Map"
import SOS from "./pages/SOS"
import Alerts from "./pages/Alerts"
import Account from "./pages/Account"




function App() {
 

  return (
    <>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/register" element={<Register />} />

  {/* Tourist system routes */}
      <Route path="/app" element={<TouristLayout />}>
        <Route index element={<Home />} />
        <Route path="map" element={<MapPage />} />
        <Route path="sos" element={<SOS />} />
        <Route path="alerts" element={<Alerts />} />
        <Route path="account" element={<Account />} />
        </Route>
      

      </Routes>
    </>
  )
}

export default App
