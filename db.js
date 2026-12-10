"use strict";

const mongoose = require("mongoose");

async function connectDatabase() {
    const uri = process.env.MONGODB_URI;
    if (typeof uri !== "string" || uri.trim().length === 0) {
        throw new Error("Set MONGODB_URI before starting the server.");
    }

    await mongoose.connect(uri.trim());
    console.log("Connected to MongoDB.");
}

module.exports = connectDatabase;
