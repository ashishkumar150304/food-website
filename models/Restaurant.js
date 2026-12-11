"use strict";

const mongoose = require("mongoose");

const menuItemSchema = new mongoose.Schema({
    id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, maxlength: 300 },
    price: { type: Number, required: true, min: 0 },
    veg: { type: Boolean, default: true }
}, { _id: false });

const restaurantSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    city: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true, maxlength: 100 },
    status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        required: true,
        default: "pending",
        index: true
    },
    cuisines: { type: [String], required: true },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    deliveryMinutes: { type: Number, min: 1, default: 35 },
    deliveryFee: { type: Number, min: 0, default: 0 },
    priceForTwo: { type: Number, min: 0, default: 0 },
    offer: { type: String, default: "" },
    image: { type: String, required: true },
    items: { type: [menuItemSchema], required: true, validate: (items) => items.length > 0 }
}, { timestamps: true });

restaurantSchema.index({ status: 1, city: 1 });

module.exports = mongoose.model("Restaurant", restaurantSchema);
