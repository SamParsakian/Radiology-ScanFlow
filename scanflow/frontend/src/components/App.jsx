import React, { useEffect, useRef, useState } from "react";
import CaseForm from "./CaseForm";
import CaseList from "./CaseList";
import api from "../services/api";
import "./App.css";

function App() {
  const casesEndpoint = "/cases";
  const [cases, setCases] = useState([]);
  const [error, setError] = useState();
  const previewUrls = useRef(new Set());

  const fetchCases = async () => {
    try {
      const { data } = await api.get(casesEndpoint);
      setCases(data);
    } catch (requestError) {
      setError("Could not fetch the imaging cases.");
    }
  };

  const handleAddCase = async ({ imagePreview, ...caseDetails }) => {
    const temporaryCase = {
      _id: `new-${Date.now()}`,
      ...caseDetails,
      caseId: "Creating...",
      studyDate: new Date().toISOString(),
      image: imagePreview || "/images/chest.png",
    };

    if (imagePreview) previewUrls.current.add(imagePreview);

    setError();
    setCases((currentCases) => [temporaryCase, ...currentCases]);

    try {
      const { data: savedCase } = await api.create(casesEndpoint, caseDetails);
      setCases((currentCases) =>
        currentCases.map((item) =>
          item._id === temporaryCase._id
            ? { ...savedCase, image: imagePreview || savedCase.image }
            : item
        )
      );
    } catch (requestError) {
      setCases((currentCases) =>
        currentCases.filter((item) => item._id !== temporaryCase._id)
      );
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
        previewUrls.current.delete(imagePreview);
      }
      setError("Could not save the imaging case.");
    }
  };

  const handleDeleteCase = async (imagingCase) => {
    setError();
    setCases((currentCases) =>
      currentCases.filter((item) => item._id !== imagingCase._id)
    );

    try {
      await api.remove(`${casesEndpoint}/${imagingCase._id}`);
      if (imagingCase.image.startsWith("blob:")) {
        URL.revokeObjectURL(imagingCase.image);
        previewUrls.current.delete(imagingCase.image);
      }
    } catch (requestError) {
      setCases((currentCases) => [imagingCase, ...currentCases]);
      setError("Could not delete the imaging case.");
    }
  };

  useEffect(() => {
    fetchCases();

    return () => {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
    };
  }, []);

  return (
    <div className="App">
      <header className="AppHeader">
        <div className="Brand">
          <div className="BrandMark" aria-hidden="true">SF</div>
          <div>
            <h1>ScanFlow</h1>
            <p>Radiology Worklist Demo</p>
          </div>
        </div>
        <div className="DemoSite"><span aria-hidden="true">+</span> Demo Health System</div>
      </header>

      <main className="Worklist">
        <div className="WorklistIntro">
          <div>
            <p className="Eyebrow">Imaging operations</p>
            <h2>Today&apos;s worklist</h2>
          </div>
          <p>{cases.length} active demo cases</p>
        </div>
        <CaseForm onAddCase={handleAddCase} />
        {error && <p role="alert" className="Error">{error}</p>}
        <CaseList cases={cases} onDeleteCase={handleDeleteCase} />
      </main>

      <footer>Fictional data for Docker Compose demonstration only</footer>
    </div>
  );
}

export default App;
