const axios = require('axios');
require('dotenv').config({ path: './server/.env' });

const apiKey = process.env.GOOGLE_API_KEY;

async function listModels() {
    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
        const res = await axios.get(url);
        console.log('Available Models:', JSON.stringify(res.data.models.map(m => m.name), null, 2));
    } catch (err) {
        console.error('Error listing models:', err.response?.data || err.message);
    }
}

listModels();
