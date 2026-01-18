require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const connectDB = require('../config/db');

// Sample product data
const products = [
    // Featured Products
    {
        name: "Classic Astronaut Print T-Shirt",
        brand: "Adidas",
        price: 78,
        originalPrice: 99,
        description: "Stay stylish with this bold short-sleeve shirt! Made from lightweight, breathable fabric, it's perfect for casual wear or vacations. The eye-catching astronaut print adds a trendy touch.",
        images: ["images/Products/f1.jpg"],
        category: "t-shirt",
        sizes: ["S", "M", "L", "XL", "XXL"],
        rating: 5,
        stock: 50,
        featured: true,
        newArrival: false
    },
    {
        name: "Urban Street Style Tee",
        brand: "Nike",
        price: 85,
        originalPrice: 110,
        description: "Premium cotton t-shirt with modern street style design. Comfortable fit for everyday wear.",
        images: ["images/Products/f2.jpg"],
        category: "t-shirt",
        sizes: ["S", "M", "L", "XL"],
        rating: 5,
        stock: 45,
        featured: true,
        newArrival: false
    },
    {
        name: "Vintage Graphic Tee",
        brand: "Puma",
        price: 65,
        originalPrice: 85,
        description: "Retro-inspired graphic t-shirt with vintage wash effect. Soft and comfortable cotton blend.",
        images: ["images/Products/f3.jpg"],
        category: "t-shirt",
        sizes: ["M", "L", "XL", "XXL"],
        rating: 4,
        stock: 60,
        featured: true,
        newArrival: false
    },
    {
        name: "Premium Polo Shirt",
        brand: "Ralph Lauren",
        price: 120,
        originalPrice: 150,
        description: "Classic polo shirt with premium cotton fabric. Perfect for smart casual occasions.",
        images: ["images/Products/f4.jpg"],
        category: "shirt",
        sizes: ["S", "M", "L", "XL"],
        rating: 5,
        stock: 35,
        featured: true,
        newArrival: false
    },
    {
        name: "Minimalist Logo Tee",
        brand: "Adidas",
        price: 55,
        originalPrice: 70,
        description: "Clean design with subtle logo branding. Made from 100% organic cotton.",
        images: ["images/Products/f5.jpg"],
        category: "t-shirt",
        sizes: ["XS", "S", "M", "L", "XL"],
        rating: 4,
        stock: 80,
        featured: true,
        newArrival: false
    },
    {
        name: "Sports Performance Tee",
        brand: "Under Armour",
        price: 70,
        originalPrice: 90,
        description: "Moisture-wicking fabric keeps you cool during workouts. Lightweight and breathable.",
        images: ["images/Products/f6.jpg"],
        category: "t-shirt",
        sizes: ["S", "M", "L", "XL", "XXL"],
        rating: 5,
        stock: 55,
        featured: true,
        newArrival: false
    },
    {
        name: "Oversized Streetwear Tee",
        brand: "Supreme",
        price: 95,
        originalPrice: 130,
        description: "Trendy oversized fit with bold graphics. Statement piece for streetwear lovers.",
        images: ["images/Products/f7.jpg"],
        category: "t-shirt",
        sizes: ["M", "L", "XL"],
        rating: 5,
        stock: 25,
        featured: true,
        newArrival: false
    },
    {
        name: "Essential Cotton Tee",
        brand: "H&M",
        price: 35,
        originalPrice: 45,
        description: "Everyday essential t-shirt in soft cotton. Available in multiple colors.",
        images: ["images/Products/f8.jpg"],
        category: "t-shirt",
        sizes: ["XS", "S", "M", "L", "XL", "XXL"],
        rating: 4,
        stock: 100,
        featured: true,
        newArrival: false
    },

    // New Arrivals
    {
        name: "Summer Tropical Print Shirt",
        brand: "Zara",
        price: 89,
        originalPrice: 120,
        description: "Vibrant tropical print perfect for summer. Lightweight fabric with relaxed fit.",
        images: ["images/Products/n1.jpg"],
        category: "shirt",
        sizes: ["S", "M", "L", "XL"],
        rating: 5,
        stock: 40,
        featured: false,
        newArrival: true
    },
    {
        name: "Neon Accent Sports Tee",
        brand: "Nike",
        price: 75,
        originalPrice: 95,
        description: "Eye-catching neon accents on premium athletic fabric. Perfect for gym or casual wear.",
        images: ["images/Products/n2.jpg"],
        category: "t-shirt",
        sizes: ["S", "M", "L", "XL"],
        rating: 5,
        stock: 50,
        featured: false,
        newArrival: true
    },
    {
        name: "Gradient Design Tee",
        brand: "Adidas",
        price: 68,
        originalPrice: 85,
        description: "Modern gradient design with comfortable regular fit. Soft touch cotton blend.",
        images: ["images/Products/n3.jpg"],
        category: "t-shirt",
        sizes: ["M", "L", "XL", "XXL"],
        rating: 4,
        stock: 65,
        featured: false,
        newArrival: true
    },
    {
        name: "Geometric Pattern Shirt",
        brand: "Calvin Klein",
        price: 110,
        originalPrice: 140,
        description: "Sophisticated geometric pattern shirt. Perfect for office or evening wear.",
        images: ["images/Products/n4.jpg"],
        category: "shirt",
        sizes: ["S", "M", "L", "XL"],
        rating: 5,
        stock: 30,
        featured: false,
        newArrival: true
    },
    {
        name: "Acid Wash Vintage Tee",
        brand: "Levi's",
        price: 72,
        originalPrice: 90,
        description: "Authentic acid wash effect on premium denim-inspired cotton. Vintage aesthetic.",
        images: ["images/Products/n5.jpg"],
        category: "t-shirt",
        sizes: ["S", "M", "L", "XL"],
        rating: 4,
        stock: 45,
        featured: false,
        newArrival: true
    },
    {
        name: "Tech Fabric Polo",
        brand: "Lacoste",
        price: 130,
        originalPrice: 160,
        description: "High-tech fabric polo with moisture management. Elegant sports style.",
        images: ["images/Products/n6.jpg"],
        category: "shirt",
        sizes: ["S", "M", "L", "XL", "XXL"],
        rating: 5,
        stock: 35,
        featured: false,
        newArrival: true
    },
    {
        name: "Abstract Art Print Tee",
        brand: "Uniqlo",
        price: 45,
        originalPrice: 60,
        description: "Artistic abstract print design. Unique and eye-catching casual wear.",
        images: ["images/Products/n7.jpg"],
        category: "t-shirt",
        sizes: ["XS", "S", "M", "L", "XL"],
        rating: 4,
        stock: 70,
        featured: false,
        newArrival: true
    },
    {
        name: "Premium Henley Shirt",
        brand: "Tommy Hilfiger",
        price: 98,
        originalPrice: 125,
        description: "Classic henley style with premium fabric. Timeless design for any occasion.",
        images: ["images/Products/n8.jpg"],
        category: "shirt",
        sizes: ["S", "M", "L", "XL"],
        rating: 5,
        stock: 40,
        featured: false,
        newArrival: true
    }
];

// Seed function
const seedDatabase = async () => {
    try {
        // Connect to database
        await connectDB();

        console.log('🗑️  Clearing existing products...');
        await Product.deleteMany({});

        console.log('🌱 Seeding products...');
        const createdProducts = await Product.insertMany(products);

        console.log(`✅ Successfully seeded ${createdProducts.length} products!`);
        console.log('\n📦 Products added:');
        createdProducts.forEach((product, index) => {
            console.log(`   ${index + 1}. ${product.name} - $${product.price} (${product.featured ? 'Featured' : 'New Arrival'})`);
        });

        console.log('\n🎉 Database seeding completed!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        process.exit(1);
    }
};

// Run seeder
seedDatabase();
