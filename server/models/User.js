const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: true, 
      trim: true 
    },

    username: { 
      type: String, 
      required: true, 
      unique: true, 
      lowercase: true, 
      trim: true 
    },
      
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email"],
    },

    password: { 
      type: String, 
      required: true, 
      minlength: 6 
    },

    avatar: { 
      type: String, 
      default: ""
    }, 
    github: {
      username: { type: String },
      accessToken: { type: String, select: false },
    },
  },
  { 
    timestamps: true 
  }
);

module.exports = mongoose.model("User", userSchema);