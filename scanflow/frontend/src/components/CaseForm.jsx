import React, { useState } from "react";

const initialValues = {
  examName: "",
  modality: "XR",
  priority: "Routine",
  status: "Scheduled",
  site: "",
  note: "",
};

function CaseForm({ onAddCase }) {
  const [values, setValues] = useState(initialValues);
  const [imagePreview, setImagePreview] = useState("");
  const [imageName, setImageName] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const updateValue = ({ target }) => {
    const { name, value } = target;
    setValues((currentValues) => ({
      ...currentValues,
      [name]: value,
    }));
  };

  const selectImage = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(URL.createObjectURL(file) || "/images/chest.png");
    setImageName(file.name);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    selectImage(event.dataTransfer.files[0]);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const examName = values.examName.trim();
    const site = values.site.trim();
    const note = values.note.trim();
    if (!examName || !site || !note) return;

    onAddCase({ ...values, examName, site, note, imagePreview });
    setValues(initialValues);
    setImagePreview("");
    setImageName("");
  };

  return (
    <section className="AddCasePanel" aria-labelledby="add-case-title">
      <div className="AddCasePanel__Header">
        <div className="AddCasePanel__Icon" aria-hidden="true">+</div>
        <div>
          <h3 id="add-case-title">Add new imaging case</h3>
          <p>Enter fictional workflow details for this demo.</p>
        </div>
      </div>

      <form className="CaseForm" onSubmit={handleSubmit}>
        <label
          className={`ImageDrop ${isDragging ? "ImageDrop--active" : ""}`}
          onDragEnter={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          {imagePreview ? (
            <img src={imagePreview} alt="New case preview" />
          ) : (
            <span className="ImageDrop__Placeholder" aria-hidden="true">IMG</span>
          )}
          <span>
            <strong>{imageName || "Upload scan image"}</strong>
            <small>Drop an image or browse</small>
          </span>
          <input
            aria-label="Imaging case image"
            type="file"
            accept="image/*"
            onChange={(event) => selectImage(event.target.files[0])}
          />
        </label>

        <div className="CaseForm__Fields">
          <label className="FormField FormField--wide">
            <span>Exam name</span>
            <input
              aria-label="Exam name"
              name="examName"
              onChange={updateValue}
              placeholder="Example: Shoulder X-ray"
              required
              value={values.examName}
            />
          </label>

          <label className="FormField">
            <span>Modality</span>
            <select aria-label="Modality" name="modality" onChange={updateValue} value={values.modality}>
              <option>XR</option>
              <option>CT</option>
              <option>MRI</option>
              <option>US</option>
            </select>
          </label>

          <label className="FormField">
            <span>Priority</span>
            <select aria-label="Priority" name="priority" onChange={updateValue} value={values.priority}>
              <option>Routine</option>
              <option>Urgent</option>
              <option>Stat</option>
            </select>
          </label>

          <label className="FormField">
            <span>Status</span>
            <select aria-label="Status" name="status" onChange={updateValue} value={values.status}>
              <option>Scheduled</option>
              <option>Waiting</option>
              <option>In Review</option>
              <option>Reported</option>
            </select>
          </label>

          <label className="FormField">
            <span>Site</span>
            <input
              aria-label="Site"
              name="site"
              onChange={updateValue}
              placeholder="Example: Main Hospital"
              required
              value={values.site}
            />
          </label>

          <label className="FormField FormField--note">
            <span>Short note</span>
            <input
              aria-label="Short note"
              maxLength="80"
              name="note"
              onChange={updateValue}
              placeholder="Short fictional indication"
              required
              value={values.note}
            />
          </label>
        </div>

        <button className="CaseForm__Submit" type="submit">Save case</button>
      </form>
    </section>
  );
}

export default CaseForm;
