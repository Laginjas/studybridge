import express from "express";
import TutorProfile from "../models/TutorProfile.js";
import SessionBooking from "../models/SessionBooking.js";
import {verifyToken} from "../middleware/verifyToken.js";
import {requireRole} from "../middleware/requireRole.js";

const router = express.Router();

router.get(`/me/recommendations`, verifyToken, requireRole("learner"), async (req, res, next) => {
    try{
        const completedBooking = await SessionBooking.find({
            learnerId : req.user.userId,
            status : "completed"
        });

        const subject = [];
        for (const b of completedBooking){
            subject.push(b.subjectId);
        }

        const allBookings = await SessionBooking.find({
            learnerId : req.user.userId
        });

        const excludeTutor = allBookings.map(b => b.tutorId);

        let recommendations = await TutorProfile.aggregate([
            { $match : {
                subjects : { $in : subject},
                userId : {$nin : excludeTutor},
            }},
            { $lookup: {
                from: "reviews",
                localField: "userId",
                foreignField: "tutorId",
                as: "reviews",
            }},
            { $addFields: {
                averageRating: { $avg: "$reviews.rating" }
            }},
            { $sort : { 
                averageRating : -1 
            }},
            { $limit : 5}
        ]);

        if (recommendations.length === 0){
            recommendations = await TutorProfile.aggregate([
                { $lookup: {
                from: "reviews",
                localField: "userId",
                foreignField: "tutorId",
                as: "reviews",
                }},
                { $addFields: {
                    averageRating: { $avg: "$reviews.rating" }
                }},
                { $sort : { 
                    averageRating : -1 
                }},
                { $limit : 5}
            ]);
        }
        
        res.status(200).json({recommendations});

    } catch (err){
        return next (err);
    }
});

export default router;