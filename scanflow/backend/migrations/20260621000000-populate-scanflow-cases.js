const cases = [
  {
    examName: "Chest X-ray",
    caseId: "XR-2026-1001",
    studyDate: new Date("2026-06-21T09:15:00Z"),
    modality: "XR",
    priority: "Urgent",
    status: "Waiting",
    site: "Main Hospital",
    note: "Cough and fever",
    image: "/images/chest.png",
  },
  {
    examName: "Brain MRI",
    caseId: "MR-2026-1002",
    studyDate: new Date("2026-06-21T08:45:00Z"),
    modality: "MRI",
    priority: "Routine",
    status: "In Review",
    site: "Neuro Center",
    note: "Headache follow-up",
    image: "/images/brain-mri.png",
  },
  {
    examName: "Abdomen CT",
    caseId: "CT-2026-1003",
    studyDate: new Date("2026-06-21T07:30:00Z"),
    modality: "CT",
    priority: "Stat",
    status: "Scheduled",
    site: "Emergency Dept",
    note: "Acute abdominal pain",
    image: "/images/abdomen-ct.png",
  },
  {
    examName: "Knee X-ray",
    caseId: "XR-2026-1004",
    studyDate: new Date("2026-06-20T16:20:00Z"),
    modality: "XR",
    priority: "Routine",
    status: "Reported",
    site: "Outpatient Clinic",
    note: "Post-fall pain",
    image: "/images/knee-xray.png",
  },
  {
    examName: "Thyroid Ultrasound",
    caseId: "US-2026-1005",
    studyDate: new Date("2026-06-20T14:10:00Z"),
    modality: "US",
    priority: "Routine",
    status: "Waiting",
    site: "Outpatient Clinic",
    note: "Nodule follow-up",
    image: "/images/thyroid-ultrasound.png",
  },
];

module.exports = {
  async up(db) {
    await db.collection("imagingcases").insertMany(cases);
  },

  async down(db) {
    await db.collection("imagingcases").deleteMany({
      caseId: { $in: cases.map((imagingCase) => imagingCase.caseId) },
    });
  },
};
