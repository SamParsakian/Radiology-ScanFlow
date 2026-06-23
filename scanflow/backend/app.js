const express = require("express");
const cors = require("cors");
const homeRoutes = require("./routes/index");
const imagingCaseRoutes = require("./routes/imagingCases");

const app = express();
app.use(cors());
app.use(express.json({ limit: "8mb" }));
app.use("/api/", homeRoutes);
app.use("/api/cases", imagingCaseRoutes);

module.exports = app;
