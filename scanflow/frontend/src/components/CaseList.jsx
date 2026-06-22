import React from "react";
import CaseListItem from "./CaseListItem";
import "./CaseList.css";

function CaseList({ cases, onDeleteCase }) {
  return (
    <ul className="CaseList">
      {cases.map((imagingCase) => (
        <CaseListItem
          key={imagingCase._id}
          imagingCase={imagingCase}
          onDeleteCase={() => onDeleteCase(imagingCase)}
        />
      ))}
    </ul>
  );
}

export default CaseList;
