"use strict";

const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
    itemId: { type: String, required: true },
    name: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    lineTotal: { type: Number, required: true, min: 0 }
}, { _id: false });

const orderSchema = new mongoose.Schema({
    orderId: { type: String, required: true, unique: true, index: true },
    items: { type: [orderItemSchema], required: true, validate: (items) => items.length > 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
        type: String,
        enum: ["Order received", "Preparing", "Out for delivery", "Out for Delivery", "Delivered", "Cancelled"],
        required: true,
        default: "Preparing"
    },
    customerName: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true },
    address: { type: String, required: true, maxlength: 300 },
    timestamp: { type: Date, required: true, default: Date.now },
    customerUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    restaurantId: { type: String, required: true },
    restaurantName: { type: String, required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, required: true },
    couponCode: { type: String, trim: true, default: "" },
    discount: { type: Number, min: 0, default: 0 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    review: { type: String, maxlength: 1000, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
