import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.UPSTASH_REDIS_URL) {
  throw new Error("❌ UPSTASH_REDIS_URL is not set in .env");
}

// Create Redis client with Upstash URL
const redis = new Redis(process.env.UPSTASH_REDIS_URL, {
  tls: {}, // required for secure connection
});

redis.on("connect", () => {
  console.log("✅ Connected to Upstash Redis");
});

redis.on("error", (err) => {
  console.error("❌ Redis connection error:", err);
});

export default redis;
