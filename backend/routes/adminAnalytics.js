import express from "express";
import SessionBooking from "../models/SessionBooking.js";
import {verifyToken} from "../middleware/verifyToken.js";
import {requireRole} from "../middleware/requireRole.js";

const router = express.Router();

router.get(`/analytics`, verifyToken, requireRole("admin"), async (req, res, next) => {
    try{
        const analytics = await SessionBooking.aggregate([
            {
                $facet: {
                    topSubjects: [
                        { $group: { _id: "$subjectId", bookingCount: { $sum: 1 } } },
                        { $sort: { bookingCount: -1 } },
                        { $limit: 5 },
                    ],
                    topTutors : [
                        { $match : { status : "completed" } },
                        { $group : {_id: "$tutorId", bookingCount: { $sum: 1 } } },
                        { $sort: { bookingCount: -1 } },
                        { $limit : 5 },
                    ],
                    sessionCount : [
                        { $count : "sessionCount"},
                    ],
                    rates : [
                        { $match : { status : {$ne : "requested"} } },
                        { $group : {
                            _id : null,
                            totalSession : { $sum: 1},
                            completed : {$sum: { $cond: [{ $eq: ["$status", "completed"]}, 1, 0]} },
                            cancelled : {$sum: { $cond: [{ $eq: ["$status", "cancelled"]}, 1, 0]} },
                            }
                        },
                        { $addFields : {
                            completionRate : {
                                $cond: [
                                { $eq: ["$totalSession", 0]}, 0,
                                { $multiply: [{ $divide: ["$completed", "$totalSession"]}, 100]}
                                ]
                            },
                            cancellationRate : {
                                $cond: [
                                    { $eq: ["$totalSession", 0]}, 0,
                                    { $multiply: [{ $divide: ["$cancelled", "$totalSession"]}, 100]}
                                ]
                            },
                        }}
                    ],
                    estimatedRevenue: [
                        { $match: { status: "completed" } },
                        { $lookup: {
                            from : "availabilityslots",
                            localField : "slotId",
                            foreignField : "_id",
                            as : "slot",
                            }
                        },
                        { $unwind: "$slot"},
                        { $group : {
                            _id : null,
                            revenue: {
                                $sum: { $multiply: ["$agreedRate", { $divide: ["$slot.durationMinutes", 60] }]}
                            }
                        }}
                    ]
                }
            }
        ]);

        const result = analytics[0];

        res.status(200).json({
            result : {
                topSubjects : result.topSubjects,
                topTutors : result.topTutors,
                completionRate : result.rates.length ? result.rates[0].completionRate : 0,
                cancellationRate : result.rates.length ? result.rates[0].cancellationRate : 0,
                revenue : result.estimatedRevenue.length ? result.estimatedRevenue[0].revenue : 0,
            }
        })
    } catch (err){
        return next(err);
    }
});

export default router;