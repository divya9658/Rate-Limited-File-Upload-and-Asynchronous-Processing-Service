const express = require('express');
const multer = require('multer');
const mysql = require('mysql2/promise');
const amqp = require('amqplib');
const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();
const rateLimit = require('express-rate-limit');

const app = express();
const port = 8000;

// 1. Database Connection Configuration
const dbConfig = {
  host: 'mysql_db', // Name of the service in docker-compose
  user: 'root',
  password: 'root_password',
  database: 'file_service_db'
};

// 2. Rate Limiting: 5 requests per minute
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { message: "Rate limit exceeded. Please try again later." }
});

// 3. File Upload Config (Multer)
const storage = multer.diskStorage({
  destination: '/app/uploads/',
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage });

// --- ROUTES ---

// POST: Upload File
app.post('/api/v1/upload', uploadLimiter, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file uploaded." });

  const fileId = uuidv4();
  const { originalname, filename, mimetype, size } = req.file;

  try {
    const connection = await mysql.createConnection(dbConfig);
    
    // Save metadata to MySQL
    await connection.execute(
      `INSERT INTO files (id, original_filename, stored_filename, mimetype, size, processing_status) 
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      [fileId, originalname, filename, mimetype, size]
    );

    // Send message to RabbitMQ
    const mqConnection = await amqp.connect('amqp://rabbitmq');
    const channel = await mqConnection.createChannel();
    const queue = 'file_tasks';
    const message = { file_id: fileId, stored_filename: filename, task_type: "simulate_processing" };

    await channel.assertQueue(queue, { durable: true });
    channel.sendToQueue(queue, Buffer.from(JSON.stringify(message)), { persistent: true });

    res.status(201).json({ file_id: fileId, message: "File uploaded successfully and submitted for processing." });
    
    await connection.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// GET: Check Status
app.get('/api/v1/files/:file_id/status', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [rows] = await connection.execute('SELECT * FROM files WHERE id = ?', [req.params.file_id]);
    
    if (rows.length === 0) return res.status(404).json({ message: "File not found." });
    
    const file = rows[0];
    res.json({
      file_id: file.id,
      status: file.processing_status,
      original_filename: file.original_filename,
      upload_timestamp: file.upload_timestamp
    });
    
    await connection.end();
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
});

app.listen(port, () => console.log(`API listening on port ${port}`));