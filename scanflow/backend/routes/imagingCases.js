const express = require("express");
const validateId = require("../middleware/validateId");
const ImagingCase = require("../models/imagingCase");

const router = express.Router();

router.get("/", async (req, res) => {
  const cases = await ImagingCase.find().sort({ studyDate: -1 });
  res.send(cases);
});

router.get("/:id", validateId, async (req, res) => {
  const imagingCase = await ImagingCase.findById(req.params.id);
  if (!imagingCase) return res.status(404).send();
  res.send(imagingCase);
});

router.post("/", async (req, res) => {
  const examName = String(req.body.examName || "").trim();
  const site = String(req.body.site || "").trim();
  const note = String(req.body.note || "").trim();
  if (!examName || !site || !note)
    return res.status(400).send("Exam name, site, and note are required.");

  const allowedModalities = ["XR", "CT", "MRI", "US"];
  const allowedPriorities = ["Routine", "Urgent", "Stat"];
  const allowedStatuses = ["Scheduled", "Waiting", "In Review", "Reported"];
  const modality = allowedModalities.includes(req.body.modality)
    ? req.body.modality
    : "XR";
  const priority = allowedPriorities.includes(req.body.priority)
    ? req.body.priority
    : "Routine";
  const status = allowedStatuses.includes(req.body.status)
    ? req.body.status
    : "Scheduled";
  const fallbackImages = {
    XR: "/images/chest.png",
    CT: "/images/abdomen-ct.png",
    MRI: "/images/brain-mri.png",
    US: "/images/thyroid-ultrasound.png",
  };
  const isUploadedImage =
    typeof req.body.image === "string" && req.body.image.startsWith("data:image/");
  const suffix = Date.now().toString().slice(-6);
  const imagingCase = new ImagingCase({
    examName,
    caseId: `${modality}-${suffix}`,
    studyDate: new Date(),
    modality,
    priority,
    status,
    site,
    note: note.slice(0, 80),
    image: isUploadedImage ? req.body.image : fallbackImages[modality],
  });

  await imagingCase.save();
  res.status(201).send(imagingCase);
});

router.delete("/:id", async (req, res) => {
  const imagingCase = await ImagingCase.findByIdAndDelete(req.params.id);

  if (!imagingCase)
    return res.status(404).send("The imaging case was not found.");

  res.status(204).send();
});

module.exports = router;
