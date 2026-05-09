const express = require("express");
const upload = require("../middleware/upload");
const {
  uploadMedia,
  getAllMedia,
  downloadMedia,
  deleteMedia,
} = require("../controllers/mediaController");

const router = express.Router();

router.post("/upload", upload.single("media"), uploadMedia);
router.get("/", getAllMedia);
router.get("/download/:id", downloadMedia);
router.delete("/:id", deleteMedia);

module.exports = router;
