const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

const API_URL = 'http://localhost:8000/api/v1';

async function runTest() {
  console.log("🚀 Starting Integration Test...");

  try {
    // 1. Test Upload
    const form = new FormData();
    form.append('file', fs.createReadStream('./test-file.txt')); // Ensure this file exists!

    const uploadRes = await axios.post(`${API_URL}/upload`, form, {
      headers: form.getHeaders(),
    });

    const fileId = uploadRes.data.file_id;
    console.log(`✅ Upload Successful. File ID: ${fileId}`);

    // 2. Test Status (Immediate)
    const statusRes = await axios.get(`${API_URL}/files/${fileId}/status`);
    console.log(`ℹ️ Current Status: ${statusRes.data.status}`);

    // 3. Test Rate Limiting
    console.log("⏳ Testing Rate Limit (sending 6 requests)...");
    for (let i = 0; i < 6; i++) {
      try {
        await axios.post(`${API_URL}/upload`, form, { headers: form.getHeaders() });
      } catch (err) {
        if (err.response?.status === 429) {
          console.log("✅ Rate Limit successfully triggered (429 Too Many Requests)");
        }
      }
    }

  } catch (error) {
    console.error("❌ Test Failed:", error.message);
  }
}

runTest();