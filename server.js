const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
const port = 3000;

// Setup Multer (store in memory for hashing, simple demo)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

let db;

// Database initialization
async function initDB() {
    db = await open({
        filename: './files.db',
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS file_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            file_hash TEXT NOT NULL UNIQUE,
            size INTEGER NOT NULL,
            upload_date DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_file_hash ON file_records(file_hash);
    `);
    console.log('Database initialized successfully.');
}

initDB();

/**
 * Calculates SHA-256 hash for a given buffer.
 */
function calculateHash(buffer) {
    return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * POST /upload
 * Upload a file, compute its hash, and store metadata if unique.
 */
app.post('/upload', upload.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file provided in the "file" field.' });
    }

    const fileHash = calculateHash(req.file.buffer);
    const fileSize = req.file.size;
    const fileName = req.file.originalname;

    try {
        // Check for duplicate hash
        const existingFile = await db.get('SELECT * FROM file_records WHERE file_hash = ?', [fileHash]);

        if (existingFile) {
            return res.status(200).json({
                status: 'duplicate',
                message: `Duplicate detected: '${fileName}' matches already uploaded file '${existingFile.filename}'.`,
                original_file: existingFile
            });
        }

        // Insert new record
        const result = await db.run(
            'INSERT INTO file_records (filename, file_hash, size) VALUES (?, ?, ?)',
            [fileName, fileHash, fileSize]
        );

        res.status(201).json({
            status: 'success',
            message: `File '${fileName}' indexed successfully.`,
            record: {
                id: result.lastID,
                filename: fileName,
                file_hash: fileHash,
                size: fileSize
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error occurred during upload.' });
    }
});

/**
 * POST /check
 * Check if a file is a duplicate WITHOUT saving metadata.
 */
app.post('/check', upload.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file provided in the "file" field.' });
    }

    const fileHash = calculateHash(req.file.buffer);

    try {
        const existingFile = await db.get('SELECT * FROM file_records WHERE file_hash = ?', [fileHash]);

        if (existingFile) {
            res.status(200).json({
                is_duplicate: true,
                message: `Duplicate found: This content matches '${existingFile.filename}'.`,
                original_file: existingFile
            });
        } else {
            res.status(200).json({
                is_duplicate: false,
                message: 'No duplicate found in the database for this file content.'
            });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error occurred during check.' });
    }
});

/**
 * GET /files
 * List all indexed files.
 */
app.get('/files', async (req, res) => {
    try {
        const records = await db.all('SELECT * FROM file_records');
        res.json(records);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error occurred while fetching files.' });
    }
});

app.listen(port, () => {
    console.log(`Duplicate File Detector running at http://localhost:${port}`);
});
