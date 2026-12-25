import express from "express";
import cors from "cors";
import multer from "multer";
import { Storage } from "@google-cloud/storage";

const app = express();
app.use(cors());
const upload = multer({ storage: multer.memoryStorage() });
const storage = new Storage();
const bucket = storage.bucket(process.env.BUCKET_NAME);

app.post("/upload", upload.single("photo"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded (field name: photo)" });
  }

  const filename = `${Date.now()}-${req.file.originalname}`;
  const blob = bucket.file(filename);

  await blob.save(req.file.buffer, { contentType: req.file.mimetype });

  res.json({ url: `https://storage.googleapis.com/${bucket.name}/${filename}` });
});

const PORT = process.env.PORT ?? 8080;
app.listen(PORT, () => console.log(`Listening on ${PORT}`));