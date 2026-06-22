import React from "react";
import "./CaseListItem.css";

const formatStudyDate = (value) =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));

function Detail({ label, children }) {
  return (
    <div className="CaseDetail">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  );
}

function CaseListItem({ imagingCase, onDeleteCase }) {
  const statusClass = imagingCase.status.toLowerCase().replace(" ", "-");

  return (
    <li className="CaseListItem">
      <img
        className="CaseThumbnail"
        src={imagingCase.image}
        alt={`${imagingCase.examName} demo scan`}
      />

      <div className="CaseIdentity">
        <h3>{imagingCase.examName}</h3>
        <p>{imagingCase.caseId}</p>
        <time dateTime={imagingCase.studyDate}>{formatStudyDate(imagingCase.studyDate)}</time>
      </div>

      <Detail label="Modality">
        <span className={`Badge Modality Modality--${imagingCase.modality.toLowerCase()}`}>
          {imagingCase.modality}
        </span>
      </Detail>
      <Detail label="Priority">
        <span className={`Badge Priority Priority--${imagingCase.priority.toLowerCase()}`}>
          {imagingCase.priority}
        </span>
      </Detail>
      <Detail label="Status">
        <span className={`Badge Status Status--${statusClass}`}>
          {imagingCase.status}
        </span>
      </Detail>
      <Detail label="Site">{imagingCase.site}</Detail>
      <Detail label="Indication / note">{imagingCase.note}</Detail>

      <button
        className="CaseDelete"
        onClick={onDeleteCase}
        aria-label={`Delete ${imagingCase.examName}`}
      >
        <img src="/images/delete.svg" alt="" />
      </button>
    </li>
  );
}

export default CaseListItem;
