"use strict";

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: { type: String, trim: true, maxlength: 100, default: "" },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true, maxlength: 254 },
    password: { type: String, select: false },
    phone: { type: String, unique: true, sparse: true, trim: true },
    otp: { type: String, select: false },
    otpExpiresAt: { type: Date, select: false },
    isVerified: { type: Boolean, default: false },
    favorites: { type: [String], default: [] }
}, { timestamps: true });

userSchema.pre("save", async function hashPassword() {
    if (!this.password || !this.isModified("password")) return;
    this.password = await bcrypt.hash(this.password, 12);
});

module.exports = mongoose.model("User", userSchema);
