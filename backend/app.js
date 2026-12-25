import express from "express";
import mongoose from "mongoose";
import authRoute from "./routes/auth.js";
import tutorRoute from "./routes/tutors.js";
import subjectRoute from "./routes/subjects.js";
import slotRoute from "./routes/slots.js";
import bookingRoute from "./routes/bookings.js";
import adminRoute from "./routes/adminAnalytics.js";
import learnerRoute from "./routes/learners.js";
import waitlistRoute from "./routes/waitlist.js";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";

const app = express();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(cors({
    origin: [
        "http://localhost:4200", //Angular
        "http://localhost:8081", //PWA testing
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors : {origin: "http://localhost:4200" },
});

app.set("io", io);

app.use(express.static(path.join(__dirname, "../../studybridge/dist/studybridge/browser")));

const PORT = process.env.PORT || 8080;
const student_id = "36287989";
const base = `/api/${student_id}`

app.use(`${base}/auth`, authRoute);
app.use(`${base}/tutors`, tutorRoute);
app.use(`${base}/subjects`, subjectRoute);
app.use(`${base}/slots`, slotRoute);
app.use(`${base}/bookings`, bookingRoute);
app.use(`${base}/admin`, adminRoute);
app.use(`${base}/learners`, learnerRoute);
app.use(`${base}/waitlist`, waitlistRoute);

app.use((req, res, next) => {
  if (req.path.startsWith(base)) {
    return next();
  }

  res.sendFile(
    path.join(
      __dirname,
      '../../studybridge/dist/studybridge/browser/index.html'
    )
  );
});

app.use((req, res) => {
    res.status(404).json({ error : "Page not found."});
});

mongoose.connect(process.env.MONGODB_URI, {dbName : process.env.DB_NAME})
    .then(() => {
        console.log("MONGODB is connected");
        server.listen(PORT, () => 
            console.log(`Server is running at port ${PORT}`));
    })
    .catch((err) => {
        console.error('MONGODB connection failed: ', err.message);
        process.exit(1);
    });

app.use((err, req, res, next) => {
    if (err.name === "CastError") {
        return res.status(400).json({ error: "Invalid id" });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
});