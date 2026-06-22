const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {
  res.send("<h1>ScanFlow API is running!</h1>");
});

module.exports = router;
