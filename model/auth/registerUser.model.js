const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      select: false,
      required: [true, "Password is required"],
    },
    refreshToken: {
      type: String,
      select: false,
      default: null
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", UserSchema);
