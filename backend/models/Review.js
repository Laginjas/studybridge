import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({
    bookingId : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "SessionBooking",
        required : true,
        unique : true,
    },

    tutorId : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User",
        required : true,

    },

    learnerId : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User",
        required : true,
    },

    rating : {
        type : Number,
        min : 1,
        max : 5,
        required : true,
    },

    comment : {
        type : String,
        maxlength : 500,
    },
},
{

    timestamps : {
        createdAt : "createdDate", updatedAt : false,
    },
});

export default mongoose.model("Review", reviewSchema)