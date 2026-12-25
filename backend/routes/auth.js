import express from "express";
import {isPasswordComplex} from "../utils/passwordCheck.js";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import SessionBooking from "../models/SessionBooking.js";
import jwt from "jsonwebtoken";
import {verifyToken} from "../middleware/verifyToken.js";

const router = express.Router();


router.post(`/register`, async (req, res, next) => {
    try{
        const {fullName, email, password, role} = req.body;

        if (role !== "learner" && role !== "tutor"){
            return res.status(400).json({ error : "Role must be learner or tutor"});
        }

        if (!isPasswordComplex(password)) {
            return res.status(400).json({ error : "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number and a special character"});
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const user = await User.create({
            fullName,
            email,
            passwordHash,
            role
        });

        res.status(201).json({
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            tokenVersion : user.tokenVersion,
            createdDate: user.createdDate,
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                error : "Email is already used."
            });
        }
        if (err.name === "ValidationError"){
            return res.status(400).json({
                error : err.message
            });
        }
        return next(err);
    }
});

router.post(`/login`, async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const loweremail = email.toLowerCase();
        const user = await User.findOne({email : loweremail});
        if (!user){
            return res.status(401).json({error : "Invalid email or password."})
        }

        const passwordMatch = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatch){
            return res.status(401).json({error : "Invalid email or password."})
        }

        const token = jwt.sign(
            { userId : user._id, role : user.role, tokenVersion : user.tokenVersion},
            process.env.JWT_SECRET,
            {expiresIn : "24h", algorithm : "HS256"}
        );

        res.status(200).json({ token : token});
    } catch (err) {
        return next(err);
    }
});

router.post(`/logout`, verifyToken, async (req, res, next) => {
    try {
        const user = await User.findById(req.user.userId)

        if (!user) {
            return res.status(404).json({ error : "User is not found" })
        }

        user.tokenVersion++;
        await user.save();

        res.status(200).json({ message : "Logged out successfully."})
    } catch (err) {
        return next(err);
    }
});  

router.get(`/me`, verifyToken, async(req, res, next) => {
    try{
        const user = await User.findById(req.user.userId);

        let cancelSession;
        let totalBooking;

        if(req.user.role === "learner"){
            cancelSession = await SessionBooking.find({
                learnerId : req.user.userId,
                cancelledBy : "learner"
            });
            totalBooking = await SessionBooking.find({
                learnerId : req.user.userId,
            });
        } else {
            cancelSession = await SessionBooking.find({
                tutorId : req.user.userId,
                cancelledBy : "tutor"
            });
            totalBooking = await SessionBooking.find({
                tutorId : req.user.userId,
            });
        }

        let reliabilityScore;
        if (totalBooking.length === 0){
            reliabilityScore = 100;
        } else {
            reliabilityScore = Math.round(100 - (cancelSession.length / totalBooking.length * 100));
        }

        if (!user){
            return res.status(404).json({ error : "User is not found"});
        }

        res.status(200).json({
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            createdDate: user.createdDate,
            reliabilityScore : reliabilityScore,
            message : "Welcome back, " + user.fullName+"!"
        });
    } catch (err){
        return next(err);
    }
});

export default router;