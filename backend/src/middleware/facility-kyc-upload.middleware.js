import multer from "multer";

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, callback) => {
    if (file.mimetype !== "application/pdf") {
      callback(new Error("Choose a searchable PDF document."));
      return;
    }
    callback(null, true);
  },
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1
  }
});

export function facilityKycUpload(req, res, next) {
  upload.single("document")(req, res, (error) => {
    if (error) {
      const tooLarge = error instanceof multer.MulterError &&
        error.code === "LIMIT_FILE_SIZE";
      res.status(tooLarge ? 413 : 400).json({
        success: false,
        message: tooLarge
          ? "PDF documents must be 10 MB or smaller."
          : error.message || "Unable to process the PDF document."
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "Choose a PDF document to extract facility details."
      });
      return;
    }

    if (req.file.buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
      res.status(400).json({
        success: false,
        message: "Upload a valid PDF document."
      });
      return;
    }

    next();
  });
}
