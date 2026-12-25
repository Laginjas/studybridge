import express from "express";
import mongoose from "mongoose";
import {verifyToken} from "../middleware/verifyToken.js";
import {requireRole} from "../middleware/requireRole.js";
import Subject from "../models/Subject.js"
import TutorProfile from "../models/TutorProfile.js";
import SessionBooking from "../models/SessionBooking.js";
import Review from "../models/Review.js";
import AvailabilitySlot from "../models/AvailabilitySlot.js";

const router = express.Router();

router.post(`/profile`, verifyToken, requireRole("tutor"), async (req, res, next) => {
    try {
        const { bio, hourlyRate, subjects, photoUrl } = req.body;

        if (!Array.isArray(subjects) || subjects.length === 0){
            return res.status(400).json({ error : "At least one subject is required"});
        }

        const foundSubjects = await Subject.find({ _id : { $in : subjects}});

        if (foundSubjects.length !== subjects.length){
            return res.status(400).json({ error : "Invalid subject Id"});
        }


        const profile = await TutorProfile.create({
            userId : req.user.userId,
            bio,
            hourlyRate,
            subjects,
            photoUrl,
        });

        res.status(201).json({
            profile : {
                _id : profile._id,
                userId : profile.userId,
                bio : profile.bio,
                hourlyRate : profile.hourlyRate,
                subjects : profile.subjects,
                photoUrl : profile.photoUrl,
                createdDate : profile.createdDate,
            }
        });

    } catch (err){
        if (err.code === 11000){
            return res.status(409).json({ error : "Tutor Profile is already exist for this user." });
        }
        if (err.name === 'ValidationError'){
            return res.status(400).json({ error : err.message});
        }
        return next(err);
    }
    
});

router.put(`/profile`, verifyToken, requireRole("tutor"), async (req, res, next)=> {
    try{
        const { bio, hourlyRate, subjects, photoUrl } = req.body;
        if (hourlyRate === undefined || subjects === undefined){
            return res.status(400).json({ error : "Missing value"});
        }
        if (!Array.isArray(subjects) || subjects.length === 0){
                return res.status(400).json({ error : "At least one subject is required"});
        }
        const foundSubjects = await Subject.find({ _id : { $in : subjects}});

        if (foundSubjects.length !== subjects.length){
            return res.status(400).json({ error : "Invalid subject Id"});
        }

        const profile = await TutorProfile.findOne({userId : req.user.userId});
        if (!profile){
            return res.status(404).json({error : "Tutor Profile hasn't been created."});
        }

        profile.bio = bio ?? "";
        profile.hourlyRate = hourlyRate;
        profile.subjects = subjects;
        
        if (photoUrl){
            profile.photoUrl = photoUrl;
        }

        await profile.save();

        await profile.populate([
           { path : "subjects" },
           { path : "userId", select : "fullName email"},
        ]);

        res.status(200).json({ 
            message : "Profile updated successfully.", 
            profile :{
                _id : profile._id,
                fullName : profile.userId.fullName,
                bio : profile.bio,
                hourlyRate : profile.hourlyRate,
                subjects : profile.subjects.map(s => ({
                    name :s.name,
                    category : s.category,
                })),
                photoUrl : profile.photoUrl,
                createdDate : profile.createdDate,
            }
        });
    } catch (err) {
        if (err.name === 'ValidationError'){
            return res.status(400).json({ error : err.message});
        }
        return next(err);
    }
});

router.get(`/search`, verifyToken, async (req, res, next) => {
    try {
        const { subject, minPrice, maxPrice, minRating, availableThisWeek} = req.query;
        const pipeline = [];

        if (subject){
            const foundSubject = await Subject.findOne({ name : new RegExp(`^${subject}$`, "i") })
            if (foundSubject){
                pipeline.push({ $match : {subjects : foundSubject._id}});
            } else {
                return res.status(200).json({ result : [] });
            }
        }

        const priceRange = {};
        if (!Number.isNaN(Number(minPrice))) priceRange.$gte = Number(minPrice);
        if (!Number.isNaN(Number(maxPrice))) priceRange.$lte = Number(maxPrice);
        if (Object.keys(priceRange).length > 0) {
          pipeline.push({ $match: { hourlyRate: priceRange } });
        }

        pipeline.push(
            {
                $lookup: {
                  from: "reviews",
                  localField: "userId",
                  foreignField: "tutorId",
                  as: "reviews",
                },
            },
            {
                $addFields: {
                        averageRating: { $avg: "$reviews.rating" },
                        ratingCount: { $size: "$reviews" },
                    },
            },
        );

        if (!Number.isNaN(Number(minRating))) {
            pipeline.push({ $match: { averageRating: { $gte: Number(minRating) } } });
        }

        if (availableThisWeek === "true") {
            const now = new Date();
            const weekFromNow = new Date(now.getTime() + 6*24*60*60*1000);
            pipeline.push(
                {
                $lookup: {
                  from: "availabilityslots",
                  localField: "userId",
                  foreignField: "tutorId",
                  as: "slots",
                },
                },
                {
                $addFields: {
                    availableTutor: {
                        $gt: [
                            {
                                $size: {
                                    $filter: {
                                        input: "$slots",
                                        as: "slot",
                                        cond: {
                                            $and: [
                                                {$eq: ["$$slot.isBooked", false] },
                                                {$gte: ["$$slot.date", now] },
                                                {$lte: ["$$slot.date", weekFromNow]}
                                            ] 
                                        }    
                                    }
                                }
                            },
                            0
                        ]
                    }
                }
                },
                {
                $match: { availableTutor: true }
                }
            );
        }
    pipeline.push({ $sort : {averageRating : -1 } });
    
    let results = await TutorProfile.aggregate(pipeline);

    

    results = await TutorProfile.populate(results, [
        { path : "subjects", select: "name" },  
        { path : "userId", select : "fullName" },
    ]);

    for (const tutor of results){
        const tutorId = tutor.userId._id;

        const cancelSession = await SessionBooking.find({
            tutorId : tutorId,
            cancelledBy : "tutor"
        });

        const totalSession = await SessionBooking.find({
            tutorId : tutorId
        });

        let reliabilityScore;
        if (totalSession.length === 0){
            reliabilityScore = 100;
        } else {
            reliabilityScore = Math.round(100 - (cancelSession.length / totalSession.length * 100));
        }
        tutor.reliabilityScore = reliabilityScore;
    }

    res.status(200).json({
        result : results.map(r => ({
            _id : r._id,
            userId : r.userId,
            bio : r.bio,
            hourlyRate : r.hourlyRate,
            subjects : r.subjects.map(s => s.name),
            photoUrl : r.photoUrl,
            averageRating : r.averageRating,
            reviewCount : r.ratingCount,
            reliabilityScore : r.reliabilityScore
        }))
    });
    } catch (err) {
        return next(err);
    }
});

router.get(`/:userId`, verifyToken, async (req, res, next) => {
    try {
        const targetId = req.params.userId;

        if (!mongoose.Types.ObjectId.isValid(targetId)) {
            return res.status(400).json({ error : "Invalid Id."});
        }

        const targetProfile = await TutorProfile.findOne({ userId : targetId });
        if (!targetProfile){
            return res.status(404).json({error : "This user doesnt't have tutor profile."});
        }

        await targetProfile.populate([
           { path : "subjects" },
           { path : "userId", select : "fullName"},
        ]);

        const [summary] = await Review.aggregate([
            { $match: { tutorId: new mongoose.Types.ObjectId(targetId) } },
            { $group: {
                _id: "$tutorId",
                averageRating: { $avg: "$rating" },
                reviewCount: { $sum: 1 },
                },
            },
        ]);

        const rating = summary ?? {averageRating : null, reviewCount : 0};
        
        const slot = await AvailabilitySlot.find({ tutorId : targetId, isBooked : false});

        const review = await Review.find({ tutorId : targetId});

        const reviewResult = review.map(r => ({
                rating : r.rating,
                comment : r.comment,
                createdDate : r.createdDate,
        }));

        res.status(200).json({
            profile : {
                _id : targetProfile._id,
                userId : targetProfile.userId,
                bio : targetProfile.bio,
                hourlyRate : targetProfile.hourlyRate,
                photoUrl : targetProfile.photoUrl,
                subjects : targetProfile.subjects.map(s => ({
                    _id : s._id,
                    name : s.name,
                    category : s.category
                })),
            },
            rating,
            availableSlots : slot,
            reviews : reviewResult
        });


    } catch (err) {

        return next(err);
    }
});

export default router;