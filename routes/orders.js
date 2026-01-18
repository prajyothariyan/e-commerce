const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// @route   GET /api/orders
// @desc    Get all orders for current user
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .populate('items.product', 'name images');

        res.json({
            success: true,
            count: orders.length,
            data: orders
        });
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching orders'
        });
    }
});

// @route   GET /api/orders/:id
// @desc    Get single order by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
    try {
        const order = await Order.findOne({
            _id: req.params.id,
            user: req.user._id
        }).populate('items.product', 'name images');

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        res.json({
            success: true,
            data: order
        });
    } catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching order'
        });
    }
});

// @route   POST /api/orders
// @desc    Create new order from cart
// @access  Private
router.post('/', protect, async (req, res) => {
    try {
        const { shippingAddress, paymentMethod, notes } = req.body;

        // Get user's cart
        const cart = await Cart.findOne({ user: req.user._id });

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Cart is empty'
            });
        }

        // Calculate totals
        const subtotal = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const shippingCost = subtotal > 50 ? 0 : 5.99; // Free shipping over $50
        const tax = subtotal * 0.18; // 18% GST
        const totalAmount = subtotal + shippingCost + tax;

        // Create order
        const order = new Order({
            user: req.user._id,
            items: cart.items.map(item => ({
                product: item.productId,
                name: item.name,
                brand: item.brand,
                price: item.price,
                quantity: item.quantity,
                size: item.size,
                image: item.image
            })),
            shippingAddress,
            paymentMethod: paymentMethod || 'cod',
            subtotal,
            shippingCost,
            tax,
            totalAmount,
            notes,
            orderStatus: 'confirmed',
            estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
        });

        await order.save();

        // Credit Sellers and Update Stock
        for (const item of cart.items) {
            try {
                const product = await Product.findById(item.productId);

                if (product) {
                    // Update Stock and Sold Count
                    product.stock = Math.max(0, product.stock - item.quantity);
                    product.sold = (product.sold || 0) + item.quantity;
                    await product.save();

                    // Credit Seller if applicable
                    if (product.seller) {
                        const saleAmount = item.price * item.quantity;
                        console.log(`Crediting seller ${product.seller} amount ${saleAmount}`);
                        await User.findByIdAndUpdate(product.seller, {
                            $inc: { walletBalance: saleAmount }
                        });
                    }
                }
            } catch (err) {
                console.error('Error processing item:', err);
            }
        }

        // Clear the cart after order
        await Cart.findOneAndDelete({ user: req.user._id });

        res.status(201).json({
            success: true,
            message: 'Order placed successfully',
            data: order
        });
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating order'
        });
    }
});

// @route   PUT /api/orders/:id/cancel
// @desc    Cancel an order
// @access  Private
router.put('/:id/cancel', protect, async (req, res) => {
    try {
        const order = await Order.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        // Can only cancel pending or confirmed orders
        if (!['pending', 'confirmed'].includes(order.orderStatus)) {
            return res.status(400).json({
                success: false,
                message: 'Cannot cancel order at this stage'
            });
        }

        order.orderStatus = 'cancelled';
        await order.save();

        res.json({
            success: true,
            message: 'Order cancelled successfully',
            data: order
        });
    } catch (error) {
        console.error('Error cancelling order:', error);
        res.status(500).json({
            success: false,
            message: 'Error cancelling order'
        });
    }
});

module.exports = router;
