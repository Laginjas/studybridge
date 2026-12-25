import express from "express";
import TutorProfile from "../models/TutorProfile.js";
import SessionBooking from "../models/SessionBooking.js";
import Review from "../models/Review.js";
import AvailabilitySlot from "../models/AvailabilitySlot.js";
import {verifyToken} from "../middleware/verifyToken.js";
import {requireRole} from "../middleware/requireRole.js";
import { GoogleGenAI } from "@google/genai";

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey : process.env.GEMINI_API_KEY}) : null;


const router = express.Router();

router.post(`/`, verifyToken, requireRole("learner"), async (req, res, next) => {
    try {
        const { slotId, subjectId } = req.body;

        if (!slotId || !subjectId) {
            return res.status(400).json({ error: "slotId and subjectId are required." });
        }

        const slot = await AvailabilitySlot.findById(slotId);
        if (!slot){
            return res.status(404).json({ error : "Slot is not found."});
        }

        const profile = await TutorProfile.findOne({
            userId : slot.tutorId,
            subjects : subjectId,
        })

        if (!profile){
            return res.status(400).json({ error : "Tutor doesn't teach this subject."})
        }

        const slotAvailable = await AvailabilitySlot.findOneAndUpdate(
            { _id: slotId, isBooked: false },   
            { $set: { isBooked: true } },
            { new: true }                       
        );

        if (!slotAvailable) {
            return res.status(409).json({ error: "Slot no longer available" });
        }

        const session = await SessionBooking.create({
            learnerId : req.user.userId,
            tutorId : slot.tutorId,
            subjectId : subjectId,
            slotId : slotId,
            agreedRate : profile.hourlyRate,
        });

        req.app.get("io").emit("slot:booked", {
            slotId: slot._id.toString(),
            tutorId: slot.tutorId.toString(),
        });

        await session.populate([
            { path : "learnerId", select : "fullName"},
            { path : "tutorId", select : "fullName" },
            { path : "subjectId", select : "name"}
        ]);

        res.status(201).json({
            session : {
                _id : session._id,
                learnerId : session.learnerId,
                tutorId : session.tutorId,
                subjectId : session.subjectId,
                slotId : session.slotId,
                agreedRate : session.agreedRate,
                status : session.status,
                createdDate : session.createdDate
            }
        });
    } catch (err) {
        return next(err);
    }
});

router.get(`/mine`, verifyToken, requireRole("tutor", "learner"), async (req, res, next) => {
    try {
        let bookings;
        if (req.user.role === "tutor"){
            bookings = await SessionBooking.find({ tutorId : req.user.userId}).populate([
                { path : "learnerId", select : "fullName"},
                { path : "tutorId", select : "fullName" },
                { path : "subjectId", select : "name"}
            ]);;
        } else if (req.user.role === "learner"){
            bookings = await SessionBooking.find({ learnerId : req.user.userId}).populate([
                { path : "learnerId", select : "fullName"},
                { path : "tutorId", select : "fullName" },
                { path : "subjectId", select : "name"}
            ]);
        }

        res.status(200).json({
            bookings :  bookings.map(b => ({
                _id : b._id,
                learnerId : b.learnerId,
                tutorId : b.tutorId,
                subjectId : b.subjectId,
                slotId : b.slotId,
                agreedRate : b.agreedRate,
                status : b.status,
                createdDate : b.createdDate
            }))

        });

    } catch (err) {
        return next(err);
    }  
});

router.patch(`/:bookingId/confirm`, verifyToken, requireRole("tutor"), async (req, res, next) => {
    try {
        const targetId = req.params.bookingId;

        const booking = await SessionBooking.findById(targetId);

        if (!booking){
            return res.status(404).json({ error : "Session is not found."});
        }
        if(booking.tutorId.toString() !== req.user.userId){
            return res.status(403).json({ error : "This session is not your's"});
        }
        if (booking.status !== "requested") {
            return res.status(409).json({ error : `Session is already ${booking.status}.`});
        }

        booking.status = "confirmed";
        await booking.save();
        await booking.populate([
            { path : "learnerId", select : "fullName"},
            { path : "tutorId", select : "fullName" },
            { path : "subjectId", select : "name"}
        ]);

        res.status(200).json({
            message : `Session is updated to ${booking.status} status`,
            booking : {
                _id : booking._id,
                learnerId : booking.learnerId,
                tutorId : booking.tutorId,
                subjectId : booking.subjectId,
                slotId : booking.slotId,
                agreedRate : booking.agreedRate,
                status : booking.status,
                createdDate : booking.createdDate
            }
        });
    } catch (err){
        return next(err);
    }
}); 

router.patch(`/:bookingId/complete`, verifyToken , requireRole("tutor"), async (req, res, next) => {
    try {
        const targetId = req.params.bookingId;

        const booking = await SessionBooking.findById(targetId);

        if (!booking){
            return res.status(404).json({ error : "Session is not found."});
        }
        if(booking.tutorId.toString() !== req.user.userId){
            return res.status(403).json({ error : "This session is not your's"});
        }
        if (booking.status !== "confirmed") {
            return res.status(409).json({ error : `Session's status is ${booking.status}.`});
        }

        booking.status = "completed";
        await booking.save();
        await booking.populate([
            { path : "learnerId", select : "fullName"},
            { path : "tutorId", select : "fullName" },
            { path : "subjectId", select : "name"}
        ]);

        res.status(200).json({
            message : `Session is updated to ${booking.status} status`,
            booking : {
                _id : booking._id,
                learnerId : booking.learnerId,
                tutorId : booking.tutorId,
                subjectId : booking.subjectId,
                slotId : booking.slotId,
                agreedRate : booking.agreedRate,
                status : booking.status,
                createdDate : booking.createdDate
            }
        });
    } catch (err){
        return next(err);
    }
});

router.patch(`/:bookingId/cancel`, verifyToken , requireRole("tutor", "learner"), async (req, res, next) => {
    try {
        const targetId = req.params.bookingId;

        const booking = await SessionBooking.findById(targetId);

        if (!booking){
            return res.status(404).json({ error : "Session is not found."});
        }
        if(booking.tutorId.toString() !== req.user.userId && booking.learnerId.toString() !== req.user.userId){
            return res.status(403).json({ error : "This session is not your's"});
        }
        if (booking.status === "completed" || booking.status === "cancelled") {
            return res.status(409).json({ error : `Session's status is already completed.`});
        }

        const slot = await AvailabilitySlot.findById(booking.slotId);
        if (slot){
            slot.isBooked = false;
            await slot.save();
            req.app.get("io").emit("slot:freed", {
                slotId: booking.slotId.toString(),
                tutorId: booking.tutorId.toString(),
            });
        }

        let cancelledBy
        if (req.user.role === "learner"){
            cancelledBy = "learner";
        } else {
            cancelledBy = "tutor";
        }

        booking.status = "cancelled";
        booking.cancelledBy = cancelledBy;
        await booking.save();

        await booking.populate([
            { path : "learnerId", select : "fullName"},
            { path : "tutorId", select : "fullName" },
            { path : "subjectId", select : "name"}
        ]);

        res.status(200).json({
            message : `Session is updated to ${booking.status} status`,
            booking : {
                _id : booking._id,
                learnerId : booking.learnerId,
                tutorId : booking.tutorId,
                subjectId : booking.subjectId,
                slotId : booking.slotId,
                agreedRate : booking.agreedRate,
                status : booking.status,
                cancelledBy : booking.cancelledBy,
                createdDate : booking.createdDate
            }
        });
    } catch (err){
        return next(err);
    }
});

router.post(`/:bookingId/review`, verifyToken, requireRole("learner"), async (req, res, next) => {
    try {
        const targetId = req.params.bookingId;
        const { rating, comment } = req.body;

        if (!Number.isInteger(rating) || rating > 5 || rating < 1){
            return res.status(400).json({ error : "Rating must be integer 1-5."});
        }

        const booking = await SessionBooking.findById(targetId);
        if (!booking){
            return res.status(404).json({ error : "Session is not found."});
        }

        if (booking.learnerId.toString() !== req.user.userId){
            return res.status(403).json({ error : "This session is not your's"});
        }
        if (booking.status !== "completed"){
            return res.status(409).json({ error : `Session is not completed yet. Current status : ${booking.status}`});
        }
        const exist = await Review.findOne({bookingId : targetId});
        if (exist) {
            return res.status(409).json({ error : "Reviws is already made for this session."});
        }

        const review = await Review.create({
            bookingId : targetId,
            tutorId : booking.tutorId,
            learnerId : booking.learnerId,
            rating : rating,
            comment : comment ?? ""
        });

        res.status(201).json({
            message : "Review is created successfully",
            review : {
                _id : review._id,
                bookingId : review.bookingId,
                tutorId : review.tutorId,
                learnerId : review.learnerId,
                rating : review.rating,
                comment : review.comment,
                createdDate : review.createdDate,
            }
        });

    } catch (err) {
        return next(err);
    }
});

router.post('/:bookingId/recap',verifyToken, requireRole('tutor'), async (req, res, next) => {

    const { notes } = req.body;
    if (!notes || !notes.trim()) {
        return res.status(400).json({ error: "note is required" });
    }
    if (!ai) {
        return res.status(503).json({ error: "Recap generation is not configured" });
    }

    try {

        const response = await ai.models.generateContent({
            model : "gemini-3.5-flash-lite",
            contents : `Create a short tutoring session recap in 1 paragraph. Based on this notes : ${notes}.`
        });

        res.json({ recap : response.text });
    } catch (err){
        console.error("Gemini request failed:", err.message);
        res.status(502).json({ error: "Recap generation failed — try again" });
    }
})

export default router;