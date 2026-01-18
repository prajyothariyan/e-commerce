const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true
    },
    brand: {
        type: String,
        required: [true, 'Brand is required'],
        trim: true
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: 0
    },
    originalPrice: {
        type: Number,
        min: 0
    },
    description: {
        type: String,
        default: ''
    },
    images: [{
        type: String
    }],
    category: {
        type: String,
        enum: ['t-shirt', 'shirt', 'jeans', 'footwear', 'accessories', 'jacket', 'dress'],
        default: 't-shirt'
    },
    sizes: [{
        type: String,
        enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL']
    }],
    rating: {
        type: Number,
        default: 5,
        min: 1,
        max: 5
    },
    stock: {
        type: Number,
        default: 100,
        min: 0
    },
    sold: {
        type: Number,
        default: 0,
        min: 0
    },
    featured: {
        type: Boolean,
        default: false
    },
    newArrival: {
        type: Boolean,
        default: false
    },
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    isUserListed: {
        type: Boolean,
        default: false
    },
    condition: {
        type: String,
        enum: ['New', 'Like New', 'Good', 'Fair'],
        default: 'New'
    }
}, {
    timestamps: true
});

// Add index for better query performance
productSchema.index({ category: 1, featured: 1, newArrival: 1 });

module.exports = mongoose.model('Product', productSchema);
