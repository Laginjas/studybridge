import express from "express";
import TutorProfile from "../models/TutorProfile.js";
import AvailabilitySlot from "../models/AvailabilitySlot.js";
import WaitlistEntry from "../models/WaitlistEntry.js";
import {verifyToken} from "../middleware/verifyToken.js";
import {requireRole} from "../middleware/requireRole.js";
import {checkOverlap} from "../utils/overlapCheck.js";

const router = express.Router();

router.post(`/`, verifyToken, requireRole("tutor"), async (req, res, next) => {
    try {
        const { date, startTime, durationMinutes } = req.body;

        const existTutorProfile = await TutorProfile.findOne({ userId : req.user.userId });
        if (!existTutorProfile){
            return res.status(409).json({error : "No tutor profile created yet for this account."});
        }

        if(!date || !startTime || !durationMinutes){
            return res.status(400).json({ error : "date, startTime and durationMinutes are required."});
        }

        const existSlot = await AvailabilitySlot.find({
            tutorId : req.user.userId,
            date : new Date(date)
        });

        for (const slot of existSlot){
            if (checkOverlap(startTime, durationMinutes, slot.startTime, slot.durationMinutes)){
                return res.status(409).json({ error : `Time overlap with existing slot on ${slot.date.toDateString()} at ${slot.startTime}.`});
            }
            
        }

        const matchWaitlist = await WaitlistEntry.find({
            matchFound: false,
            $and: [
                { $or: [
                    { tutorId : null },
                    { tutorId : req.user.userId}
                ]},
                { $or: [
                    { subjectId : null },
                    { subjectId : {$in : existTutorProfile.subjects} }
                ]}
            ]
        });

        for (const waitlist of matchWaitlist){
            await WaitlistEntry.updateOne(
                { _id : waitlist._id },
                { $set : { matchFound : true } }
            );
        }

        const slot = await AvailabilitySlot.create({
            tutorId : req.user.userId,
            date,
            startTime,
            durationMinutes
        });

        await slot.populate("tutorId", "fullName");

        res.status(201).json({
            message : "Slot created successfully.",
            _id : slot._id,
            tutor : slot.tutorId.fullName,
            date : slot.date,
            startTime : slot.startTime,
            durationMinutes : slot.durationMinutes,
            isBooked : slot.isBooked,
            createdDate : slot.createdDate
        });
    } catch (err) {
        if (err.name === 'ValidationError'){
            return res.status(400).json({ error : "Bad input or missing value."});
        }
        return next(err);
    }
});

router.get(`/mine`, verifyToken, requireRole("tutor"), async (req, res, next) => {
    try {
        const mySlot = await AvailabilitySlot.find({ tutorId : req.user.userId }).populate("tutorId", "fullName");

        res.status(200).json({
            slot : mySlot.map(s => ({
                _id : s._id,
                tutorName : s.tutorId.fullName,
                date : s.date,
                startTime : s.startTime,
                durationMinutes : s.durationMinutes,
                isBooked : s.isBooked,
                createdDate : s.createdDate,
            }))
        });
    } catch (err) {
        return next(err);
    }
});

router.delete(`/:slotId`, verifyToken, requireRole("tutor"), async (req, res, next) => {
    try {
        const targetId = req.params.slotId;

        const targetSlot = await AvailabilitySlot.findById(targetId);

        if (!targetSlot) {
           return res.status(404).json({ error: "Slot not found." });
        }

        if (targetSlot.tutorId.toString() !== req.user.userId){
            return res.status(403).json({ error : "You can't delete other's slot"});
        }

        if (targetSlot.isBooked){
            return res.status(409).json({ error : "Slot is booked"});
        }

        const slot = await AvailabilitySlot.findByIdAndDelete(targetId);
        await slot.populate("tutorId", "fullName")
        res.status(200).json({
            message : "Slot deleted successfully",
            slot : {
                _id : slot._id,
                tutorName : slot.tutorId.fullName,
                date : slot.date,
                startTime : slot.startTime,
                durationMinutes : slot.durationMinutes,
                isBooked : slot.isBooked,
                createdDate : slot.createdDate
            }
        })
    } catch (err) {
        return next(err);
    }
});

export default router;