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
            { id: "bk-crispy-veg", name: "Crispy Veg Burger", description: "Crispy vegetable patty with creamy sauce.", price: 99, veg: true, imageUrl: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=700&q=80" },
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
        imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=85",
        items: [
            { id: "subway-paneer-tikka", name: "Paneer Tikka Sub", description: "Spiced paneer, crisp vegetables and mint sauce.", price: 229, veg: true, imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&q=80" },
            { id: "subway-veggie-delite", name: "Veggie Delite Sub", description: "Fresh crunchy vegetables with your choice of sauce.", price: 149, veg: true, imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&q=80" },
            { id: "subway-chicken-teriyaki", name: "Chicken Teriyaki Sub", description: "Tender chicken with sweet teriyaki glaze.", price: 249, veg: false, imageUrl: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&q=80" },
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

const sampleFoodPhotos = [
    "photo-1585937421612-70a008356fbe",
    "photo-1550547660-d9450f859349",
    "photo-1512621776951-a57141f2eefd",
    "photo-1579751626657-72bc17010498",
    "photo-1579871494447-9811cf80d66c",
    "photo-1551024506-0bccd828d307"
];

function createCityRestaurant({
    id,
    name,
    city,
    area,
    cuisines,
    rating,
    deliveryMinutes,
    priceForTwo,
    offer,
    imageUrl,
    dishes
}) {
    return {
        id,
        name,
        city,
        area,
        status: "approved",
        cuisines,
        rating,
        deliveryMinutes,
        deliveryTime: deliveryMinutes,
        deliveryFee: 25,
        priceForTwo,
        offer,
        imageUrl,
        items: dishes.map(([slug, itemName, description, price, veg], index) => ({
            id: `${id}-${slug}`,
            name: itemName,
            description,
            price,
            veg,
            imageUrl: `https://images.unsplash.com/${sampleFoodPhotos[index % sampleFoodPhotos.length]}?auto=format&fit=crop&w=700&q=80`
        }))
    };
}

restaurants.push(
    createCityRestaurant({
        id: "sample-haldirams-noida",
        name: "Haldiram's",
        city: "Noida",
        area: "Sector 18",
        cuisines: ["North Indian", "Snacks", "Desserts"],
        rating: 4.4,
        deliveryMinutes: 30,
        priceForTwo: 400,
        offer: "₹100 OFF above ₹399",
        imageUrl: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["chole-bhature", "Chole Bhature", "Fluffy bhature with spiced chickpea curry.", 219, true],
            ["raj-kachori", "Raj Kachori", "Crisp kachori with yoghurt and chutneys.", 149, true],
            ["paneer-thali", "Paneer Thali", "Paneer curry, dal, rice, roti and sides.", 299, true],
            ["gulab-jamun", "Gulab Jamun", "Soft milk dumplings in rose-scented syrup.", 99, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-big-chill-noida",
        name: "The Big Chill Cafe",
        city: "Noida",
        area: "Sector 18",
        cuisines: ["Italian", "Pasta", "Desserts"],
        rating: 4.5,
        deliveryMinutes: 40,
        priceForTwo: 900,
        offer: "Free dessert above ₹799",
        imageUrl: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["alfredo-pasta", "Penne Alfredo", "Penne pasta in parmesan cream sauce.", 395, true],
            ["arrabbiata-pasta", "Penne Arrabbiata", "Pasta tossed in a spicy tomato sauce.", 365, true],
            ["chicken-lasagne", "Chicken Lasagne", "Layered pasta baked with chicken and cheese.", 445, false],
            ["chocolate-cake", "Chocolate Mousse Cake", "Rich chocolate cake with smooth mousse.", 225, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-biryani-blues-noida",
        name: "Biryani Blues",
        city: "Noida",
        area: "Sector 62",
        cuisines: ["Biryani", "North Indian", "Kebabs"],
        rating: 4.3,
        deliveryMinutes: 35,
        priceForTwo: 600,
        offer: "20% OFF on biryani combos",
        imageUrl: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["chicken-biryani", "Hyderabadi Chicken Biryani", "Dum-cooked basmati rice with spiced chicken.", 329, false],
            ["veg-biryani", "Subz Biryani", "Aromatic rice layered with seasonal vegetables.", 269, true],
            ["paneer-tikka", "Paneer Tikka", "Tandoor-grilled paneer with peppers.", 249, true],
            ["raita", "Mint Raita", "Cooling yoghurt with mint and mild spices.", 59, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-cafe-coffee-day-noida",
        name: "Cafe Coffee Day",
        city: "Noida",
        area: "Sector 50",
        cuisines: ["Beverages", "Cafe", "Desserts"],
        rating: 4.1,
        deliveryMinutes: 25,
        priceForTwo: 350,
        offer: "Buy 1 Get 1 on select coffees",
        imageUrl: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["cappuccino", "Cappuccino", "Espresso topped with steamed milk foam.", 159, true],
            ["cold-coffee", "Classic Cold Coffee", "Chilled coffee blended with creamy milk.", 189, true],
            ["cafe-sandwich", "Grilled Veg Sandwich", "Toasted sandwich with vegetables and cheese.", 199, true],
            ["brownie", "Walnut Brownie", "Warm chocolate brownie with crunchy walnuts.", 149, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-saravana-bhavan-delhi",
        name: "Saravana Bhavan",
        city: "Delhi",
        area: "Connaught Place",
        cuisines: ["South Indian", "Vegetarian", "Dosa"],
        rating: 4.5,
        deliveryMinutes: 35,
        priceForTwo: 500,
        offer: "15% OFF on orders above ₹399",
        imageUrl: "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["masala-dosa", "Masala Dosa", "Crisp dosa filled with spiced potato masala.", 189, true],
            ["idli-vada", "Idli Vada Combo", "Steamed idlis and crisp vada with sambar.", 159, true],
            ["onion-uttapam", "Onion Uttapam", "Soft rice-lentil pancake topped with onion.", 179, true],
            ["filter-coffee", "South Indian Filter Coffee", "Traditional decoction coffee with milk.", 79, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-karims-delhi",
        name: "Karim's",
        city: "Delhi",
        area: "Jama Masjid",
        cuisines: ["Mughlai", "North Indian", "Kebabs"],
        rating: 4.3,
        deliveryMinutes: 40,
        priceForTwo: 800,
        offer: "Free side on orders above ₹699",
        imageUrl: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["mutton-korma", "Mutton Korma", "Slow-cooked mutton in a rich Mughlai gravy.", 449, false],
            ["chicken-jahangiri", "Chicken Jahangiri", "Tender chicken in a creamy spiced sauce.", 379, false],
            ["seekh-kebab", "Seekh Kebab", "Char-grilled minced lamb with herbs and spices.", 329, false],
            ["sheermal", "Sheermal", "Soft saffron bread baked in a tandoor.", 89, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-burma-burma-delhi",
        name: "Burma Burma",
        city: "Delhi",
        area: "Saket",
        cuisines: ["Asian", "Burmese", "Vegetarian"],
        rating: 4.6,
        deliveryMinutes: 40,
        priceForTwo: 1000,
        offer: "₹150 OFF above ₹999",
        imageUrl: "https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["khow-suey", "Burmese Khow Suey", "Coconut curry noodles with crunchy toppings.", 425, true],
            ["tea-leaf-salad", "Tea Leaf Salad", "Burmese fermented tea leaves with fresh vegetables.", 345, true],
            ["tofu-bowl", "Crispy Tofu Bowl", "Rice bowl with Burmese-style tofu and greens.", 395, true],
            ["coconut-tapioca", "Coconut Tapioca Pudding", "Chilled tapioca pearls in coconut milk.", 195, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-naturals-delhi",
        name: "Naturals Ice Cream",
        city: "Delhi",
        area: "Greater Kailash",
        cuisines: ["Desserts", "Ice Cream", "Beverages"],
        rating: 4.7,
        deliveryMinutes: 25,
        priceForTwo: 300,
        offer: "10% OFF on family packs",
        imageUrl: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["tender-coconut", "Tender Coconut Scoop", "Creamy ice cream with real tender coconut.", 89, true],
            ["chocolate-scoop", "Chocolate Scoop", "Rich chocolate ice cream made with fresh cream.", 89, true],
            ["mango-scoop", "Mango Scoop", "Seasonal mango ice cream with fruit pulp.", 99, true],
            ["ice-cream-pack", "Assorted Ice Cream Pack", "A family pack with four seasonal flavours.", 349, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-barbecue-nation-gurugram",
        name: "Barbeque Nation",
        city: "Gurugram",
        area: "Sector 29",
        cuisines: ["North Indian", "Barbecue", "Kebabs"],
        rating: 4.4,
        deliveryMinutes: 45,
        priceForTwo: 900,
        offer: "₹200 OFF on grill boxes",
        imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["paneer-tikka", "Paneer Tikka", "Smoky paneer cubes with peppers and spices.", 299, true],
            ["chicken-tikka", "Chicken Tikka", "Yoghurt-marinated chicken grilled in a tandoor.", 379, false],
            ["dal-makhani", "Dal Makhani", "Slow-cooked black lentils finished with cream.", 249, true],
            ["gulab-jamun", "Gulab Jamun", "Warm milk dumplings in sugar syrup.", 99, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-chaayos-gurugram",
        name: "Chaayos",
        city: "Gurugram",
        area: "Cyber Hub",
        cuisines: ["Tea", "Snacks", "Cafe"],
        rating: 4.2,
        deliveryMinutes: 25,
        priceForTwo: 300,
        offer: "Free chai on snack combos",
        imageUrl: "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["ginger-chai", "Ginger Chai", "Freshly brewed chai with ginger and spices.", 99, true],
            ["kulhad-chai", "Kulhad Chai", "Classic masala chai served in an earthen cup.", 109, true],
            ["paneer-paratha", "Paneer Paratha", "Whole-wheat paratha stuffed with spiced paneer.", 189, true],
            ["samosa", "Punjabi Samosa", "Crisp pastry filled with potato and peas.", 69, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-wow-momo-gurugram",
        name: "Wow! Momo",
        city: "Gurugram",
        area: "MG Road",
        cuisines: ["Momos", "Tibetan", "Fast Food"],
        rating: 4.1,
        deliveryMinutes: 30,
        priceForTwo: 350,
        offer: "20% OFF on momo platters",
        imageUrl: "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["steamed-chicken-momo", "Steamed Chicken Momos", "Juicy chicken dumplings with spicy chutney.", 179, false],
            ["veg-fried-momo", "Pan-Fried Veg Momos", "Vegetable dumplings crisped on the pan.", 169, true],
            ["chicken-thukpa", "Chicken Thukpa", "Himalayan noodle soup with chicken and greens.", 229, false],
            ["chocolate-momo", "Chocolate Momos", "Sweet dumplings filled with warm chocolate.", 149, true]
        ]
    }),
    createCityRestaurant({
        id: "sample-theobroma-gurugram",
        name: "Theobroma",
        city: "Gurugram",
        area: "Golf Course Road",
        cuisines: ["Bakery", "Desserts", "Cafe"],
        rating: 4.6,
        deliveryMinutes: 30,
        priceForTwo: 450,
        offer: "Free brownie above ₹499",
        imageUrl: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=85",
        dishes: [
            ["chocolate-brownie", "Chocolate Brownie", "Dense chocolate brownie baked fresh.", 99, true],
            ["red-velvet-cake", "Red Velvet Pastry", "Soft red velvet sponge with cream cheese icing.", 159, true],
            ["chicken-puff", "Chicken Puff", "Flaky pastry filled with savoury chicken.", 89, false],
            ["croissant", "Butter Croissant", "Golden, flaky croissant with cultured butter.", 119, true]
        ]
    })
);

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
