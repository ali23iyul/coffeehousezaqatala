const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://admin:admin123@cluster0.mongodb.net/coffee-house?retryWrites=true&w=majority";

// Connection Function (reused for serverless)
let isConnected = false;
async function connectDB() {
    if (isConnected) return;
    try {
        await mongoose.connect(MONGODB_URI);
        isConnected = true;
        console.log("✅ MongoDB Connected");
    } catch (err) {
        console.error("❌ MongoDB Connection Error:", err);
    }
}

// Ensure DB connection for every request (middleware)
app.use(async (req, res, next) => {
    await connectDB();
    next();
});

// --- SCHEMAS & MODELS ---
const CategorySchema = new mongoose.Schema({
    name: { type: String, required: true }
});
const Category = mongoose.model('Category', CategorySchema);

const MenuSchema = new mongoose.Schema({
    category: String,
    name: String,
    price: String,
    desc: String
});
const MenuItem = mongoose.model('MenuItem', MenuSchema);

const ReviewSchema = new mongoose.Schema({
    name: String,
    rating: Number,
    message: String,
    date: { type: Date, default: Date.now }
});
const Review = mongoose.model('Review', ReviewSchema);

const ReservationSchema = new mongoose.Schema({
    name: String,
    phone: String,
    date: String,
    time: String,
    note: String,
    createdAt: { type: Date, default: Date.now }
});
const Reservation = mongoose.model('Reservation', ReservationSchema);

const GallerySchema = new mongoose.Schema({
    url: String,
    createdAt: { type: Date, default: Date.now }
});
const GalleryItem = mongoose.model('GalleryItem', GallerySchema);

// --- ROUTES ---

// AUTH (Static)
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'ok4nner' && password === 'Ali23iyul') {
        res.json({ success: true, token: 'admin-token-123' });
    } else {
        res.status(401).json({ success: false, message: 'Yanlış məlumatlar' });
    }
});

// CATEGORIES
app.get('/api/categories', async (req, res) => {
    const cats = await Category.find();
    // Map to match frontend expected structure {id, name}
    res.json(cats.map(c => ({ id: c._id, name: c.name })));
});

app.post('/api/categories', async (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const newCat = await Category.create({ name });
    res.status(201).json({ id: newCat._id, name: newCat.name });
});

app.delete('/api/categories/:id', async (req, res) => {
    await Category.findByIdAndDelete(req.params.id);
    res.json({ success: true });
});

// MENU
app.get('/api/menu', async (req, res) => {
    const menu = await MenuItem.find();
    res.json(menu.map(m => ({
        id: m._id,
        category: m.category,
        name: m.name,
        price: m.price,
        desc: m.desc
    })));
});

app.post('/api/menu', async (req, res) => {
    const newItem = await MenuItem.create(req.body);
    res.status(201).json({ ...req.body, id: newItem._id });
});

app.delete('/api/menu/:id', async (req, res) => {
    await MenuItem.findByIdAndDelete(req.params.id);
    res.json({ success: true });
});

// REVIEWS
app.get('/api/reviews', async (req, res) => {
    const reviews = await Review.find().sort({ date: -1 });
    res.json(reviews.map(r => ({
        id: r._id,
        name: r.name,
        rating: r.rating,
        message: r.message
    })));
});

app.post('/api/reviews', async (req, res) => {
    const newReview = await Review.create(req.body);
    res.status(201).json({ ...req.body, id: newReview._id });
});

app.delete('/api/reviews/:id', async (req, res) => {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ success: true });
});

// RESERVATIONS
app.get('/api/reservations', async (req, res) => {
    const resvs = await Reservation.find().sort({ createdAt: -1 });
    res.json(resvs);
});

app.post('/api/reserve', async (req, res) => {
    await Reservation.create(req.body);
    res.json({ message: 'Sifarişiniz qəbul olundu!', success: true });
});

// GALLERY
app.get('/api/gallery', async (req, res) => {
    const items = await GalleryItem.find().sort({ createdAt: -1 });
    res.json(items.map(g => ({ id: g._id, url: g.url })));
});

app.post('/api/gallery', async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL required' });
    const newImg = await GalleryItem.create({ url });
    res.status(201).json({ id: newImg._id, url: newImg.url });
});

app.delete('/api/gallery/:id', async (req, res) => {
    await GalleryItem.findByIdAndDelete(req.params.id);
    res.json({ success: true });
});

// SERVER EXPORT
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        connectDB();
    });
}

module.exports = app;
