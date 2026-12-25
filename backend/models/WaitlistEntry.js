import mongoose from "mongoose";

const waitlistEntrySchema = new mongoose.Schema({
    learnerId : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User",
        required : true,
    },

    tutorId : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "User",
        required : false,
    },

    subjectId : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "Subject",
        required : false,
    },

    matchFound : {
        type : Boolean,
        default : false,
    }
},
{

    timestamps : {
        createdAt : "createdDate", updatedAt : false,
    },
});

export default mongoose.model("WaitlistEntry", waitlistEntrySchema)