// Lightweight TTL cache using ES module syntax

// Create an in-memory cache using JavaScript's Map object
// Keys are strings (like "trip:paris") and values store both data and expiry time
const cache = new Map();

// Function to store a value in the cache with a time-to-live (TTL) in seconds
export function setCache(key, value, ttlSeconds) {
  // Calculate expiration timestamp in milliseconds
  const expiresAt = Date.now() + ttlSeconds * 1000;
  // Save both the data and expiration time under the given key
  cache.set(key, { value, expiresAt });
}

// Function to retrieve a value from the cache if it hasn’t expired
export function getCache(key) {
  const entry = cache.get(key);   // Look up the key in the cache
  if (!entry) return null;        // If not found, return null

  // Check if the cached item has expired
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);            // Remove expired item to free memory
    return null;                  // Return null since it’s no longer valid
  }

  // If not expired, return the stored value
  return entry.value;
}
