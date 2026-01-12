const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: '*', // Allow all files/origins for local dev
    methods: ['GET', 'POST', 'DELETE', 'PUT'],
    methods: ['GET', 'POST', 'DELETE', 'PUT'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// --- DATA FILES (FALLBACK) ---
const FILES = {
    reviews: path.join(__dirname, 'reviews.json'),
    reservations: path.join(__dirname, 'reservations.json'),
    gallery: path.join(__dirname, 'gallery.json'),
    menu: path.join(__dirname, 'menu.json'),
    categories: path.join(__dirname, 'categories.json'),
    specials: path.join(__dirname, 'specials.json')
};

// Helper for FS
function readData(key) {
    if (fs.existsSync(FILES[key])) {
        try { return JSON.parse(fs.readFileSync(FILES[key], 'utf8')); }
        catch (e) { return []; }
    }
    return [];
}
function writeData(key, data) {
    try { fs.writeFileSync(FILES[key], JSON.stringify(data, null, 2)); }
    catch (e) { console.error("FS Write Error:", e); }
}

// --- MONGODB ---
const MONGODB_URI = process.env.MONGODB_URI || "mongodb+srv://admin:admin123@cluster0.mongodb.net/coffee-house?retryWrites=true&w=majority";
let isConnected = false;

async function connectDB() {
    if (isConnected) return;
    // If placeholder, skip DB and stay in FS mode
    if (MONGODB_URI.includes("cluster0.mongodb.net")) return;

    try {
        await mongoose.connect(MONGODB_URI);
        isConnected = true;
        console.log("✅ MongoDB Connected");
    } catch (err) {
        console.error("❌ DB Error (Using Local Files):", err.message);
    }
}

// Middleware to try DB connection
app.use(async (req, res, next) => {
    if (req.path !== '/api/login') await connectDB();
    next();
});

// --- SCHEMAS ---
const Category = mongoose.model('Category', new mongoose.Schema({ name: String }));
const MenuItem = mongoose.model('MenuItem', new mongoose.Schema({ category: String, name: String, price: String, desc: String }));
const Review = mongoose.model('Review', new mongoose.Schema({ name: String, rating: Number, message: String, date: { type: Date, default: Date.now } }));
const Reservation = mongoose.model('Reservation', new mongoose.Schema({ name: String, phone: String, date: String, time: String, note: String, createdAt: { type: Date, default: Date.now } }));
const GalleryItem = mongoose.model('GalleryItem', new mongoose.Schema({ url: String, createdAt: { type: Date, default: Date.now } }));
const SpecialSchema = new mongoose.Schema({
    title: String,
    desc: String,
    price: String,
    image: String
});
const Special = mongoose.model('Special', SpecialSchema);

// --- ROUTES (HYBRID) ---

// AUTH
app.post('/api/login', (req, res) => {
    console.log("Login Attempt:", req.body); // DEBUG
    const { username, password } = req.body;
    if (username && username.trim() === 'coffeehouse' && password && password.trim() === 'admin123') {
        res.json({ success: true, token: 'admin-token-123' });
    } else {
        res.status(401).json({ success: false, message: `Yanlış məlumat: '${username}'/'${password}'` });
    }
});

// CATEGORIES
app.get('/api/categories', async (req, res) => {
    if (isConnected) {
        const d = await Category.find();
        return res.json(d.map(c => ({ id: c._id, name: c.name })));
    }
    res.json(readData('categories'));
});
app.post('/api/categories', async (req, res) => {
    const { name } = req.body;
    if (isConnected) {
        const n = await Category.create({ name });
        return res.json({ id: n._id, name: n.name });
    }
    const d = readData('categories');
    const n = { id: Date.now().toString(), name };
    d.push(n);
    writeData('categories', d);
    res.json(n);
});
app.delete('/api/categories/:id', async (req, res) => {
    if (isConnected) await Category.findByIdAndDelete(req.params.id);
    else {
        const d = readData('categories').filter(c => c.id != req.params.id);
        writeData('categories', d);
    }
    res.json({ success: true });
});

// MENU
app.get('/api/menu', async (req, res) => {
    if (isConnected) {
        const d = await MenuItem.find();
        return res.json(d.map(m => ({ id: m._id, category: m.category, name: m.name, price: m.price, desc: m.desc })));
    }
    res.json(readData('menu'));
});
app.post('/api/menu', async (req, res) => {
    if (isConnected) {
        const n = await MenuItem.create(req.body);
        return res.json({ ...req.body, id: n._id });
    }
    const d = readData('menu');
    const n = { ...req.body, id: Date.now().toString() };
    d.push(n);
    writeData('menu', d);
    res.json(n);
});
app.delete('/api/menu/:id', async (req, res) => {
    if (isConnected) await MenuItem.findByIdAndDelete(req.params.id);
    else {
        const d = readData('menu').filter(m => m.id != req.params.id);
        writeData('menu', d);
    }
    res.json({ success: true });
});

// SPECIALS
app.get('/api/specials', async (req, res) => {
    if (isConnected) {
        const d = await Special.find();
        return res.json(d.map(s => ({ id: s._id, title: s.title, desc: s.desc, price: s.price, image: s.image })));
    }
    res.json(readData('specials'));
});
app.post('/api/specials', async (req, res) => {
    if (isConnected) {
        const n = await Special.create(req.body);
        return res.json({ ...req.body, id: n._id });
    }
    const d = readData('specials');
    const n = { ...req.body, id: Date.now().toString() };
    d.push(n);
    writeData('specials', d);
    res.json(n);
});
app.delete('/api/specials/:id', async (req, res) => {
    if (isConnected) await Special.findByIdAndDelete(req.params.id);
    else {
        const d = readData('specials').filter(s => s.id != req.params.id);
        writeData('specials', d);
    }
    res.json({ success: true });
});

// GALLERY
app.get('/api/gallery', async (req, res) => {
    if (isConnected) {
        const d = await GalleryItem.find().sort({ createdAt: -1 });
        return res.json(d.map(g => ({ id: g._id, url: g.url })));
    }
    res.json(readData('gallery'));
});
app.post('/api/gallery', async (req, res) => {
    if (isConnected) {
        const n = await GalleryItem.create(req.body);
        return res.json({ id: n._id, url: n.url });
    }
    const d = readData('gallery');
    const n = { id: Date.now(), url: req.body.url };
    d.unshift(n);
    writeData('gallery', d);
    res.json(n);
});
app.delete('/api/gallery/:id', async (req, res) => {
    if (isConnected) await GalleryItem.findByIdAndDelete(req.params.id);
    else {
        const d = readData('gallery').filter(g => g.id != req.params.id);
        writeData('gallery', d);
    }
    res.json({ success: true });
});

// REVIEWS & RESERVATIONS (Simple Fallback)
app.get('/api/reviews', async (req, res) => isConnected ? res.json(await Review.find()) : res.json(readData('reviews')));
app.get('/api/reservations', async (req, res) => isConnected ? res.json(await Reservation.find()) : res.json(readData('reservations')));

// EXPORT
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        connectDB().catch(e => console.log("Init DB Error:", e));
    });
}
module.exports = app;
