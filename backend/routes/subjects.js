import express from "express";
import Subject from "../models/Subject.js"
import TutorProfile from "../models/TutorProfile.js";
import SessionBooking from "../models/SessionBooking.js";
import {verifyToken} from "../middleware/verifyToken.js";
import {requireRole} from "../middleware/requireRole.js";

const router = express.Router();

router.post(`/`, verifyToken, requireRole("admin"), async (req, res, next) => {
    try {
        const { name, category, description} = req.body;

        const existing = await Subject.findOne({ name : new RegExp("^" + name + "$", "i")});

        if (existing){
            return res.status(409).json({ error : "Name already exists."})
        }

        const newSubject = await Subject.create({
            name,
            category,
            description
        });
        res.status(201).json({
            message : "Subject created successfully",
            subject : { 
                _id : newSubject._id,
                name : newSubject.name,
                category : newSubject.category,
                description : newSubject.description,
                createdDate : newSubject.createdDate
            }
        });

    } catch (err) {
        if (err.code === 11000){
            return res.status(409).json({ error : "Name already exists."});
        }
        if (err.name === "ValidationError"){
            return res.status(400).json({ error : "Name or category is not valid."});
        }
        return next(err);
    }
});

router.put(`/:subjectId`, verifyToken, requireRole("admin"), async (req, res, next) => {
    try {
        const {name, category, description} = req.body;

        if (name === undefined || category === undefined){
            return res.status(400).json({ error : "Missing value"});
        }

        const targetId = req.params.subjectId;

        const existing = await Subject.findOne({
            name : new RegExp("^" + name + "$", "i"),
            _id : { $ne : targetId}
        });

        if (existing){
            return res.status(409).json({ error : "Name already exists."});
        }


        const subject = await Subject.findById(targetId);
        if (!subject){
            return res.status(404).json({error : "Subject is not found."});
        }

        subject.name = name;
        subject.category = category;
        subject.description = description ?? "";

        await subject.save();

        res.status(200).json({ 
            message : "Subject updated successfully.", 
            subject : {
                _id : subject._id,
                name : subject.name,
                category : subject.category,
                description : subject.description,
                createdDate : subject.createdDate
            }
        });


    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ error : "Name already exists."});
        }
        if (err.name === "ValidationError"){
            return res.status(400).json({ error : err.message });
        }
        return next(err);
    }
});

router.delete(`/:subjectId`, verifyToken, requireRole("admin"), async (req, res, next) => {
    try { 
        const targetId = req.params.subjectId;

        const existTutor = await TutorProfile.findOne({subjects : targetId});
        const existSession = await SessionBooking.findOne({subjectId : targetId});
        
        if (existSession || existTutor){
            return res.status(409).json({ error : "Subject is used."});
        }

        const deleteSubject = await Subject.findByIdAndDelete(
            targetId
        );

        if (!deleteSubject){
            return res.status(404).json({ error : "Subject is not found."});
        }

        res.status(200).json({
            message : "Subject is deleted successfully.",
            subject : {
                _id : deleteSubject._id,
                name : deleteSubject.name,
                category : deleteSubject.category,
                description : deleteSubject.description,
            }
        });
    } catch (err) {
        return next(err);
    }
});

router.get(`/`, verifyToken, async (req, res, next) => {
    try{
        const subjects = await Subject.find().select("-__v");
        res.status(200).json({ subjects });
    } catch (err){
        return next(err);
    }
});

router.get(`/:subjectId`, verifyToken, async (req, res, next) => {
    try{
        const targetId = req.params.subjectId;

        const subject = await Subject.findById(targetId).select("-__v");
        if(!subject){
            return res.status(404).json({ error : "Subject is not found"});
        }

        res.status(200).json({ subject });
    } catch (err){
        return next(err);
    }
});

export default router;