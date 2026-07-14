const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');

const app = express();
const PORT = 3000; 

// मिडलवेयर (Middleware)
app.use(cors()); 
app.use(bodyParser.json());

app.use(express.static("public"));
app.use(express.static("uploads"));
app.use(express.static(__dirname));

// MySQL कनेक्शन configuration
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'prerita',    
    database: 'ecommerce' 
});

// डेटाबेस कनेक्शन को टेस्ट करना
db.connect((err) => {
    if (err) {
        console.error('❌ SQL कनेक्शन फेल हुआ! एरर का कारण:');
        console.error(err.message); 
        return;
    }
    console.log('✅ MySQL डेटाबेस से सफलतापूर्वक कनेक्शन हो गया है!');
});

// रूट्स (Routes)
app.get('/', (req, res) => {
    res.send('Server is running and connected to DB!');
});

app.get("/test", (req, res) => {
    res.send("Server Working");
});

// सभी प्रोडक्ट्स की डिटेल्स भेजने के लिए API
app.get("/api/products", (req, res) => {
    const sql = "SELECT * FROM products";
    db.query(sql, (err, results) => {
        if (err) {
            console.error("डेटाबेस से प्रोडक्ट्स लाने में एरर आया:", err.message);
            return res.status(500).json({ error: "डेटाबेस से कनेक्ट नहीं हो पाया" });
        }
        res.json(results); 
    });
});

// साइनअप रूट
app.post("/signup", async (req, res) => {
    try {
        console.log("SIGNUP HIT:", req.body);
        const { name, email, password } = req.body;

        const hash = await bcrypt.hash(password, 10);

        db.query(
            "INSERT INTO signup (name, email, password) VALUES (?, ?, ?)",
            [name, email, hash],
            (queryErr, results) => {
                if (queryErr) {
                    console.error("FULL ERROR:", queryErr);
                    return res.status(500).send(queryErr.message);
                }
                res.send("Signup Success");
            }
        );
    } catch (err) {
        console.error("साइनअप एरर:", err);
        res.status(500).send("Signup Failed");
    }
});

// ✅ लॉगिन रूट (गलती ठीक कर दी गई है और इसे MySQL डेटाबेस से लिंक कर दिया गया है)
app.post("/login", (req, res) => {
    const { email, password } = req.body;

    // डेटाबेस में ईमेल चेक करना
    db.query("SELECT * FROM signup WHERE email = ?", [email], async (err, results) => {
        if (err) {
            console.error("लॉगिन क्वेरी एरर:", err.message);
            return res.status(500).send("Database Error");
        }

        // अगर ईमेल नहीं मिला
        if (results.length === 0) {
            return res.send("Invalid Email or Password");
        }

        // पासवर्ड मैच करना (Bcrypt के द्वारा)
        const user = results[0];
        const match = await bcrypt.compare(password, user.password);

        if (match) {
            res.send("Login Success"); 
        } else {
            res.send("Invalid Email or Password");
        }
    });
}); // 🌟 ये क्लोजिंग ब्रैकेट पहले गायब था!

app.post("/order", (req, res) => {
    const { product_name, size, weight, quantity } = req.body; 

    const sql = "INSERT INTO orders (product_name, size, weight, quantity, payment_status) VALUES (?, ?, ?, ?, 'Pending')";

    db.query(sql, [product_name, size || null, weight || null, quantity || 1], (err, result) => {
        if (err) {
            console.error("ऑर्डर इन्सर्ट एरर:", err.message);
            return res.status(500).json({ message: "Database Error" });
        }
        res.json({ message: `Your order for ${product_name} (Qty: ${quantity || 1}) has been booked!` });
    });
});

// ऑर्डर्स देखने का रूट
app.get("/orders", (req, res) => {
    db.query("SELECT * FROM orders", (err, result) => {
        if (err) {
            console.error("ऑर्डर्स लाने में एरर:", err.message);
            return res.status(500).json({
                message: "Error fetching orders"
            });
        }
        res.json(result);
    });
});

// ऑर्डर डिलीट करने का रूट
app.delete("/order/:id", (req, res) => {
    const id = req.params.id;
    db.query("DELETE FROM orders WHERE id=?", [id], (err, result) => {
        if (err) {
            console.error("डिलीट एरर:", err.message);
            return res.status(500).json({
                message: "Delete Failed"
            });
        }
        res.json({
            message: "Order Deleted Successfully"
        });
    });
});

// पेमेंट स्टेटस अपडेट करने का रूट
app.put("/payment/:id", (req, res) => {
    const id = req.params.id;
    const { payment_status } = req.body;

    db.query(
        "UPDATE orders SET payment_status=? WHERE id=?",
        [payment_status, id],
        (err, result) => {
            if (err) {
                console.error("अपडेट एरर:", err.message);
                return res.status(500).json({
                    message: "Update Failed"
                });
            }
            res.json({
                message: "Payment Updated Successfully"
            });
        }
    );
});

app.put("/payment-method/:id", (req, res) => {
    const id = req.params.id;
    const { payment_method } = req.body;

    const sql = "UPDATE orders SET payment_method = ? WHERE id = ?";
    db.query(sql, [payment_method, id], (err, result) => {
        if (err) {
            console.error("पेमेंट मेथड अपडेट एरर:", err.message);
            return res.status(500).json({ message: "Update Failed" });
        }
        res.json({ message: "Payment Method Updated Successfully" });
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
