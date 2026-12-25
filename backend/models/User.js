import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    fullName : {
        type : String,
        required : [true, "Name is required"],
        trim : true,
    },

    email : {
        type : String,
        required : [true, "Email is required"],
        unique : true,
        lowercase : true,
        trim : true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address"],

    },

    passwordHash : {
        type : String,
        required : [true, "Password is required"]
    },

    role : {
        type : String,
        required : true,
        enum : ["learner", "tutor", "admin"],
    },

    tokenVersion : {
        type : Number,
        default : 0,
    },
},
{

    timestamps : {
        createdAt : "createdDate", updatedAt : false,
    },
});

export default mongoose.model("User", userSchema)