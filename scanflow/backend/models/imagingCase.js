const mongoose = require("mongoose");

const imagingCaseSchema = new mongoose.Schema({
  examName: { type: String, required: true },
  caseId: { type: String, required: true },
  studyDate: { type: Date, required: true },
  modality: { type: String, required: true },
  priority: { type: String, required: true },
  status: { type: String, required: true },
  site: { type: String, required: true },
  note: { type: String, required: true },
  image: { type: String, required: true },
});

module.exports = mongoose.model("ImagingCase", imagingCaseSchema);
