var express = require('express');
var mysql = require('mysql2');
var cors = require('cors');
var bcrypt = require('bcrypt');
var jwt = require('jsonwebtoken');

var app = express();
var PORT = 5000;
var JWT_SECRET = 'your_super_secret_key_here'; 

// Middleware Setup
app.use(cors()); 
app.use(express.json());

// Database Connection
var db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      
    password: '',      
    database: 'OCTA'
});

db.connect((err) => {
    if (err) {
        console.error('Database connection failed: ' + err.stack);
        return;
    }
    console.log('Connected to OCTA database.');
});

// ==========================================
// AUTHENTICATION INTERCEPTOR (MIDDLEWARE)
// ==========================================
var authenticateToken = (req, res, next) => {
    var authHeader = req.headers['authorization'];
    var token = authHeader && authHeader.split(' ')[1]; 

    if (!token) return res.status(401).json({ error: 'Token missing' });

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ error: 'Token is invalid or expired' });
        req.user = decoded;
        next();
    });
};

// ==========================================
// USER ACCOUNT SYSTEM
// ==========================================

// Register Account - Route matched to frontend: ${BASE_URL}/register
app.post('/api/register', (req, res) => {
    var username = req.body.username;
    var password = req.body.password;

    if (!username || !password) {
        return res.status(400).json({ error: 'Provide username and password' });
    }

    bcrypt.hash(password, 10, (err, hash) => {
        if (err) return res.status(500).json({ error: 'Hashing error' });

        var sql = 'INSERT INTO Users (Username, Password) VALUES (?, ?)';
        db.query(sql, [username, hash], (dbErr, result) => {
            if (dbErr) {
                if (dbErr.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Username taken' });
                return res.status(500).json({ error: dbErr.message });
            }
            res.status(201).json({ message: 'User registered successfully' });
        });
    });
});

// User Session Authentication - Route matched to frontend: ${BASE_URL}/login
app.post('/api/login', (req, res) => {
    var username = req.body.username;
    var password = req.body.password;

    var sql = 'SELECT * FROM User_Account WHERE Username = ?';
    db.query(sql, [username], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(401).json({ error: 'User not found' });

        var user = results[0];
        bcrypt.compare(password, user.Password, (cryptErr, isMatch) => {
            if (cryptErr || !isMatch) return res.status(401).json({ error: 'Invalid credentials' });

            var token = jwt.sign({ userId: user.User_ID, username: user.Username }, JWT_SECRET, { expiresIn: '8h' });
            res.json({ message: 'Authenticated successfully', token: token });
        });
    });
});

// ==========================================
// SPARE PARTS MANAGEMENT
// ==========================================

// Get All Spare Parts (Read Catalog with dynamic TotalPrice generation)
app.get('/api/spareparts', authenticateToken, (req, res) => {
    var sql = 'SELECT Part_ID AS id, Name, Category, Quantity, UnitPrice, (Quantity * UnitPrice) AS TotalPrice FROM Spare_Part';
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Create Spare Part (Insert)
app.post('/api/spareparts', authenticateToken, (req, res) => {
    var name = req.body.Name;
    var category = req.body.Category;
    var quantity = req.body.Quantity || 0;
    var unitPrice = req.body.UnitPrice;

    var sql = 'INSERT INTO Spare_Part (Name, Category, Quantity, UnitPrice) VALUES (?, ?, ?, ?)';
    db.query(sql, [name, category, quantity, unitPrice], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ message: 'Spare part logged', id: result.insertId });
    });
});

// ==========================================
// STOCK IN MANAGEMENT
// ==========================================

// Get All Stock In Records (Includes Joins for displaying target name values)
app.get('/api/stockin', authenticateToken, (req, res) => {
    var sql = `
        SELECT si.StockIn_ID AS id, sp.Name, si.StockInQuantity, si.StockInDate 
        FROM Stock_In si
        INNER JOIN Spare_Part sp ON si.Part_ID = sp.Part_ID
        ORDER BY si.StockInDate DESC
    `;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Create Stock In Log Entry
app.post('/api/stockin', authenticateToken, (req, res) => {
    var partId = req.body.SparePartID;
    var quantity = req.body.StockInQuantity;
    var stockInDate = req.body.StockInDate || new Date();

    var logSql = 'INSERT INTO Stock_In (Part_ID, StockInQuantity, StockInDate) VALUES (?, ?, ?)';
    db.query(logSql, [partId, quantity, stockInDate], (err, result) => {
        if (err) return res.status(500).json({ error: err.message });

        var updateSql = 'UPDATE Spare_Part SET Quantity = Quantity + ? WHERE Part_ID = ?';
        db.query(updateSql, [quantity, partId], (updateErr) => {
            if (updateErr) return res.status(500).json({ error: updateErr.message });
            res.status(201).json({ message: 'Stock-In entry logged successfully' });
        });
    });
});

// ==========================================
// STOCK OUT MANAGEMENT
// ==========================================

// Retrieve All Stock Out Entries with calculations mapped to match front-end names
app.get('/api/stockout', authenticateToken, (req, res) => {
    var sql = `
        SELECT so.StockOut_ID AS id, so.Part_ID AS SparePartID, sp.Name, 
               so.StockOutQuantity, so.StockOutUnitPrice, so.StockOutDate,
               (so.StockOutQuantity * so.StockOutUnitPrice) AS StockOutTotalPrice
        FROM Stock_Out so
        INNER JOIN Spare_Part sp ON so.Part_ID = sp.Part_ID
        ORDER BY so.StockOutDate DESC
    `;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// Record Outward Release (Insert)
app.post('/api/stockout', authenticateToken, (req, res) => {
    var partId = req.body.SparePartID;
    var quantity = parseInt(req.body.StockOutQuantity);
    var unitPrice = parseFloat(req.body.StockOutUnitPrice);
    var stockOutDate = req.body.StockOutDate || new Date();

    db.query('SELECT Quantity FROM Spare_Part WHERE Part_ID = ?', [partId], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ error: 'Part missing from warehouse registry' });
        if (results[0].Quantity < quantity) return res.status(400).json({ error: 'Insufficient inventory stock level' });

        var logSql = 'INSERT INTO Stock_Out (Part_ID, StockOutQuantity, StockOutUnitPrice, StockOutDate) VALUES (?, ?, ?, ?)';
        db.query(logSql, [partId, quantity, unitPrice, stockOutDate], (logErr, result) => {
            if (logErr) return res.status(500).json({ error: logErr.message });

            var updateSql = 'UPDATE Spare_Part SET Quantity = Quantity - ? WHERE Part_ID = ?';
            db.query(updateSql, [quantity, partId], (updateErr) => {
                if (updateErr) return res.status(500).json({ error: updateErr.message });
                res.status(201).json({ message: 'Stock-Out record declared successfully', id: result.insertId });
            });
        });
    });
});

// Update an existing Stock Out Transaction (Update)
app.put('/api/stockout/:id', authenticateToken, (req, res) => {
    var id = req.params.id;
    var newQuantity = parseInt(req.body.StockOutQuantity);
    var newUnitPrice = parseFloat(req.body.StockOutUnitPrice);
    var newDate = req.body.StockOutDate;

    db.query('SELECT Part_ID, StockOutQuantity FROM Stock_Out WHERE StockOut_ID = ?', [id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ error: 'Record not found' });

        var txn = results[0];
        var diff = newQuantity - txn.StockOutQuantity; 

        db.query('SELECT Quantity FROM Spare_Part WHERE Part_ID = ?', [txn.Part_ID], (partErr, partRes) => {
            if (partErr) return res.status(500).json({ error: partErr.message });
            if (partRes[0].Quantity < diff) return res.status(400).json({ error: 'Change violates warehouse stock restrictions' });

            var updateTxnSql = 'UPDATE Stock_Out SET StockOutQuantity = ?, StockOutUnitPrice = ?, StockOutDate = ? WHERE StockOut_ID = ?';
            db.query(updateTxnSql, [newQuantity, newUnitPrice, newDate, id], (upErr) => {
                if (upErr) return res.status(500).json({ error: upErr.message });

                var syncSql = 'UPDATE Spare_Part SET Quantity = Quantity - ? WHERE Part_ID = ?';
                db.query(syncSql, [diff, txn.Part_ID], (syncErr) => {
                    if (syncErr) return res.status(500).json({ error: syncErr.message });
                    res.json({ message: 'Stock-Out parameters modified successfully' });
                });
            });
        });
    });
});

// Delete a Stock Out entry
app.delete('/api/stockout/:id', authenticateToken, (req, res) => {
    var id = req.params.id;

    db.query('SELECT Part_ID, StockOutQuantity FROM Stock_Out WHERE StockOut_ID = ?', [id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        if (results.length === 0) return res.status(404).json({ error: 'Transaction record missing' });

        var txn = results[0];

        db.query('DELETE FROM Stock_Out WHERE StockOut_ID = ?', [id], (delErr) => {
            if (delErr) return res.status(500).json({ error: delErr.message });

            var restoreSql = 'UPDATE Spare_Part SET Quantity = Quantity + ? WHERE Part_ID = ?';
            db.query(restoreSql, [txn.StockOutQuantity, txn.Part_ID], (resErr) => {
                if (resErr) return res.status(500).json({ error: resErr.message });
                res.json({ message: 'Stock-Out transaction erased and items restored' });
            });
        });
    });
});

// Boot Application Listener
app.listen(PORT, () => {
    console.log('Unified SIMS API layer live on http://localhost:5000');
});