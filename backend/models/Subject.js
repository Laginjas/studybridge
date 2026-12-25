import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema({
    name : {
        type : String,
        required : [true, "Name is required"],
        unique : true,
        trim : true,
    },

    category : {
        type : String,
        required : [true, "Category is required"],
        enum : ["Mathematics", "Computer Science", "Science", "Languages", "Business", "Other"],
    },

    description : {
        type : String,
    },
},
{

    timestamps : {
        createdAt : "createdDate", updatedAt : false,
    },
});

export default mongoose.model("Subject", subjectSchema)