require('dotenv').config();

const required = ['GROQ_API_KEY', 'MONGODB_URI', 'JWT_SECRET'];

required.forEach((key) => {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
});

module.exports = {
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh',
  PORT: process.env.PORT || 5000,
  LANGGRAPH_URL: process.env.LANGGRAPH_URL || 'http://localhost:8000',
  NODE_ENV: process.env.NODE_ENV || 'development',
};
