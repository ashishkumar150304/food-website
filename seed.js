"use strict";

require("dotenv").config();

const mongoose = require("mongoose");
const Restaurant = require("./models/Restaurant");

const restaurants = [
    {
        id: "sample-dominos-greater-noida",
        name: "Domino's Pizza",
        city: "Greater Noida",
        area: "Pari Chowk",
        status: "approved",
        cuisines: ["Pizza", "Italian", "Fast Food"],
        rating: 4.3,
        deliveryMinutes: 30,
        deliveryTime: 30,
        deliveryFee: 25,
        priceForTwo: 500,
        offer: "₹125 OFF above ₹499",
        imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=85",
        items: [
            { id: "dominos-margherita", name: "Margherita Pizza", description: "Classic mozzarella and tomato pizza.", price: 249, veg: true, imageUrl: "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=700&q=80" },
            { id: "dominos-farmhouse", name: "Farmhouse Pizza", description: "Mushrooms, peppers, onion and olives.", price: 399, veg: true, imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=700&q=80" },
            { id: "dominos-garlic-bread", name: "Stuffed Garlic Bread", description: "Baked bread with garlic butter and cheese.", price: 159, veg: true, imageUrl: "https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=700&q=80" },
            { id: "dominos-choco-lava", name: "Choco Lava Cake", description: "Warm chocolate cake with a gooey centre.", price: 109, veg: true, imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=700&q=80" }
        ]
    },
    {
        id: "sample-burger-king-greater-noida",
        name: "Burger King",
        city: "Greater Noida",
        area: "Knowledge Park",
        status: "approved",
        cuisines: ["Burgers", "American", "Fast Food"],
        rating: 4.2,
        deliveryMinutes: 28,
        deliveryTime: 28,
        deliveryFee: 20,
        priceForTwo: 400,
        offer: "Buy 1 Get 1 on selected burgers",
        imageUrl: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=85",
        items: [
            { id: "bk-whopper", name: "Whopper", description: "Flame-grilled patty with fresh salad and sauce.", price: 229, veg: false, imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80" },
            { id: "bk-crispy-veg", name: "Crispy Veg Burger", description: "Crispy vegetable patty with creamy sauce.", price: 99, veg: true, imageUrl: "https://images.unsplash.com/photo-1553979459-d2229ba7433a?auto=format&fit=crop&w=700&q=80" },
            { id: "bk-fries", name: "Classic Fries", description: "Golden, crispy fries with a pinch of salt.", price: 89, veg: true, imageUrl: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=700&q=80" },
            { id: "bk-choco-shake", name: "Chocolate Thick Shake", description: "Chilled chocolate shake blended until creamy.", price: 149, veg: true, imageUrl: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=700&q=80" }
        ]
    },
    {
        id: "sample-pizza-hut-greater-noida",
        name: "Pizza Hut",
        city: "Greater Noida",
        area: "Sector Alpha",
        status: "approved",
        cuisines: ["Pizza", "Italian", "Pasta"],
        rating: 4.1,
        deliveryMinutes: 35,
        deliveryTime: 35,
        deliveryFee: 30,
        priceForTwo: 550,
        offer: "Free side on orders above ₹499",
        imageUrl: "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=900&q=85",
        items: [
            { id: "pizzahut-pan-margherita", name: "Pan Margherita", description: "Classic cheese pizza on a golden pan crust.", price: 279, veg: true, imageUrl: "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=700&q=80" },
            { id: "pizzahut-veggie-supreme", name: "Veggie Supreme", description: "A generous mix of garden vegetables and cheese.", price: 429, veg: true, imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=700&q=80" },
            { id: "pizzahut-pasta", name: "Creamy Alfredo Pasta", description: "Penne tossed in a smooth white sauce.", price: 249, veg: true, imageUrl: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=700&q=80" },
            { id: "pizzahut-garlic-bread", name: "Cheesy Garlic Bread", description: "Toasted garlic bread with melted cheese.", price: 169, veg: true, imageUrl: "https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=700&q=80" }
        ]
    },
    {
        id: "sample-subway-greater-noida",
        name: "Subway",
        city: "Greater Noida",
        area: "Sector Beta",
        status: "approved",
        cuisines: ["Healthy", "Fast Food", "Sandwiches"],
        rating: 4.0,
        deliveryMinutes: 25,
        deliveryTime: 25,
        deliveryFee: 15,
        priceForTwo: 350,
        offer: "20% OFF on subs",
        imageUrl: "https://images.unsplash.com/photo-1553909489-cd47e0ef937f?auto=format&fit=crop&w=900&q=85",
        items: [
            { id: "subway-paneer-tikka", name: "Paneer Tikka Sub", description: "Spiced paneer, crisp vegetables and mint sauce.", price: 229, veg: true, imageUrl: "https://images.unsplash.com/photo-1553909489-cd47e0ef937f?auto=format&fit=crop&w=700&q=80" },
            { id: "subway-veggie-delite", name: "Veggie Delite Sub", description: "Fresh crunchy vegetables with your choice of sauce.", price: 149, veg: true, imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&q=80" },
            { id: "subway-chicken-teriyaki", name: "Chicken Teriyaki Sub", description: "Tender chicken with sweet teriyaki glaze.", price: 249, veg: false, imageUrl: "https://images.unsplash.com/photo-1553909489-cd47e0ef937f?auto=format&fit=crop&w=700&q=80" },
            { id: "subway-cookie", name: "Chocolate Chip Cookie", description: "Soft-baked cookie with chocolate chips.", price: 59, veg: true, imageUrl: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=700&q=80" }
        ]
    },
    {
        id: "sample-kfc-greater-noida",
        name: "KFC",
        city: "Greater Noida",
        area: "Jagat Farm",
        status: "approved",
        cuisines: ["Fast Food", "American", "Chicken"],
        rating: 4.2,
        deliveryMinutes: 32,
        deliveryTime: 32,
        deliveryFee: 25,
        priceForTwo: 500,
        offer: "₹100 OFF on orders above ₹499",
        imageUrl: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=900&q=85",
        items: [
            { id: "kfc-hot-wings", name: "Hot & Crispy Chicken", description: "Crispy seasoned chicken, freshly prepared.", price: 249, veg: false, imageUrl: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=700&q=80" },
            { id: "kfc-zinger", name: "Zinger Burger", description: "Crunchy chicken fillet with fresh lettuce.", price: 199, veg: false, imageUrl: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=700&q=80" },
            { id: "kfc-popcorn", name: "Chicken Popcorn", description: "Bite-sized crispy chicken pieces.", price: 169, veg: false, imageUrl: "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=700&q=80" },
            { id: "kfc-fries", name: "Seasoned Fries", description: "Crisp fries dusted with signature seasoning.", price: 99, veg: true, imageUrl: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=700&q=80" }
        ]
    }
];

async function seedDatabase() {
    const mongoUri = process.env.MONGODB_URI;
    if (typeof mongoUri !== "string" || mongoUri.trim().length === 0) {
        throw new Error("Set MONGODB_URI in your root .env file before running the seed script.");
    }

    try {
        await mongoose.connect(mongoUri.trim());
        console.log("Connected to MongoDB.");

        const now = new Date();
        const restaurantOperations = restaurants.map((restaurant) => {
            const validationError = new Restaurant({
                ...restaurant,
                image: restaurant.imageUrl
            }).validateSync();
            if (validationError) throw validationError;

            return {
                updateOne: {
                    filter: { id: restaurant.id },
                    update: {
                        $set: { ...restaurant, image: restaurant.imageUrl, updatedAt: now },
                        $setOnInsert: { createdAt: now }
                    },
                    upsert: true
                }
            };
        });

        const restaurantResult = await Restaurant.collection.bulkWrite(restaurantOperations, { ordered: true });
        const foodItems = restaurants.flatMap((restaurant) => restaurant.items.map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            description: item.description,
            imageUrl: item.imageUrl,
            restaurantId: restaurant.id
        })));
        const foodItemOperations = foodItems.map((item) => ({
            updateOne: {
                filter: { id: item.id },
                update: { $set: item },
                upsert: true
            }
        }));
        const foodItemResult = await mongoose.connection.collection("foodItems")
            .bulkWrite(foodItemOperations, { ordered: true });

        console.log(`Seeded ${restaurants.length} restaurants (${restaurantResult.upsertedCount} added, ${restaurantResult.modifiedCount} updated).`);
        console.log(`Seeded ${foodItems.length} food items (${foodItemResult.upsertedCount} added, ${foodItemResult.modifiedCount} updated).`);
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
            console.log("Disconnected from MongoDB.");
        }
    }
}

seedDatabase().catch((error) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
});
