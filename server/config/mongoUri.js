/**
 * MongoDB connection string from .env
 * Set MONGODB_URI in .env (Atlas → Connect → Drivers → copy connection string)
 */
function resolveMongoUri() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) return null;
  return uri;
}

function maskMongoUri(uri) {
  if (!uri) return "(not set)";
  return uri.replace(/:([^@/]+)@/, ":****@");
}

export { resolveMongoUri, maskMongoUri };
