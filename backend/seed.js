import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "./models/User.js";
import Subject from "./models/Subject.js";
import TutorProfile from "./models/TutorProfile.js";
import AvailabilitySlot from "./models/AvailabilitySlot.js";
import SessionBooking from "./models/SessionBooking.js";

const adminName = "Jason";
const adminPass = "FullStackDevFIT2095!";
const adminEmail = "JasonFIT2095@gmail.com";

const learnerName = "Alice";
const learnerPass = "Alice123@";
const learnerEmail = "learner1@gmail.com";

const tutorName = "Bob";
const tutorPass = "Bob1234@";
const tutorEmail = "tutor1@gmail.com";

async function runSeed(){
    try{
        await mongoose.connect(process.env.MONGODB_URI, {dbName : process.env.DB_NAME});
        console.log("Connected to MongoDB");
        console.log("Using database:", process.env.DB_NAME);

        //Delete admin
        await User.deleteMany({role : "admin"});
        console.log("Admin deleted");

        //Add admin
        const adminHashPassword = await bcrypt.hash(adminPass, 10);

        await User.create({
            fullName : adminName,
            email : adminEmail,
            passwordHash : adminHashPassword,
            role : "admin",
        });
        console.log("Admin seeded");

        //Add Subjects
        await Subject.deleteMany({});
        console.log("Deleted all subjects");

        const subjects = await Subject.insertMany([
            {name : "Linear Algebra", category : "Mathematics", description : "Learn numbers"},
            {name : "Data Structure and Algorithm", category : "Computer Science", description : "Binary tree and other algorithms"},
            {name : "Organic Chemistry", category : "Science", description : ""},
            {name : "Spanish", category : "Languages", description : "Learn basic conversation"},
            {name : "Intro to Microeconomics", category : "Business", description : ""},
            {name : "Music", category : "Other", description : "Piano course, not anything else"}
        ]);
        console.log("Subjects seeded successfully (6 subjects)");

        const existLearner = await User.findOne({role : "learner"});
        const existTutor = await User.findOne({role : "tutor"});

        if (!existTutor && !existLearner){
            // Create Tutor account
            const tutorHashPassword = await bcrypt.hash(tutorPass, 10);
            const tutor = await User.create({
                fullName : tutorName,
                email : tutorEmail,
                passwordHash : tutorHashPassword,
                role : "tutor",
            });

            console.log("Tutor seeded");

            //Create tutor profile
            const algebra = subjects.find((s) => s.name === "Linear Algebra");
            const DSA = subjects.find((s) => s.name === "Data Structure and Algorithm");

            const tutorProfile = await TutorProfile.create({
                userId : tutor._id,
                bio : "I teach Linear Algebra and Data Structure and Algorithm.",
                hourlyRate : 45,
                subjects : [algebra._id, DSA._id],
            });

            //Create 2 tutor slot
            const tutorSlot = await AvailabilitySlot.create({
                tutorId : tutor._id,
                date : new Date("2026-11-01"),
                startTime : "10:00",
                durationMinutes : 60,
                isBooked : true,
            });

            await AvailabilitySlot.create({
                tutorId : tutor._id,
                date : new Date("2026-11-02"),
                startTime : "10:00",
                durationMinutes : 60,
            });

            //Create learner
            const learnerHashPassword = await bcrypt.hash(learnerPass, 10);
            const learner = await User.create({
                fullName : learnerName,
                email : learnerEmail,
                passwordHash : learnerHashPassword,
                role : "learner",
            });

            console.log("Learner seeded");

            //Books 1 slot
            await SessionBooking.create({
                learnerId : learner._id,
                tutorId : tutor._id,
                subjectId : algebra._id,
                slotId : tutorSlot._id,
                agreedRate : tutorProfile.hourlyRate,
            });
        }

    } catch (err){
        console.log(err);
    } finally {
        await mongoose.disconnect();
        console.log("MongoDB disconnected");
    }
}

runSeed();