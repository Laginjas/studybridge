import express from "express";
import WaitlistEntry from "../models/WaitlistEntry.js";
import {verifyToken} from "../middleware/verifyToken.js";
import {requireRole} from "../middleware/requireRole.js";

const router = express.Router();

router.post(`/`, verifyToken, requireRole("learner"), async (req, res, next) => {
    try {
        const { tutorId, subjectId } = req.body;
        if (!tutorId && !subjectId){
            return res.status(400).json({ error : "Require tutor id or subject id."});
        }
        const waitlist = await WaitlistEntry.create({
            learnerId : req.user.userId,
            tutorId,
            subjectId,
        });
        res.status(201).json({
            message : "Waitlist created successfully.",
            waitlist : {
                _id : waitlist._id,
                learnerId : waitlist.learnerId,
                tutorId : waitlist.tutorId,
                subjectId : waitlist.subjectId,
                matchFound : waitlist.matchFound,
            }
        })
    } catch (err) {
        return next(err);
    }
});

router.get(`/mine`, verifyToken, requireRole("learner"), async (req, res, next) => {
    try {
        const waitlist = await WaitlistEntry.find({
            learnerId : req.user.userId
        })

        res.status(200).json({
            waitlist : waitlist.map(w => ({
                _id : w._id,
                learnerId : w.learnerId,
                tutorId : w.tutorId,
                subjectId : w.subjectId,
                matchFound : w.matchFound,
                createdDate : w.createdDate
            }))
        });
    } catch (err) {
        return next(err);
    }
});

export default router;