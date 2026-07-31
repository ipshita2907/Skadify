import { Routes, Route } from "react-router-dom";
import Editor from "./pages/Editor";
import Gallery from "./pages/Gallery";
import ViewBoard from "./pages/ViewBoard";
import { LoadingScreen } from "./components/LoadingScreen";

export default function App() {
  return (
    <>
      <LoadingScreen />
      <Routes>
        <Route path="/" element={<Editor />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/b/:id" element={<ViewBoard />} />
      </Routes>
    </>
  );
}
