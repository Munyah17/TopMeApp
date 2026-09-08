/**
 * Script to remove old insurance services from Supabase
 * Run with: npx tsx scripts/cleanup-insurance-services.ts
 */

const SUPABASE_URL = "https://tmqwqmtbcsjdtyksiatw.supabase.co";
const SUPABASE_SERVICE_KEY = "***REMOVED***";

async function cleanupInsuranceServices() {
  console.log("Removing old insurance services from services table...");

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/services?id=in.(vehicleinsurance,legalinsurance,agriinsurance,hospitalcash,funeralcash)`,
    {
      method: "DELETE",
      headers: {
        "apikey": SUPABASE_SERVICE_KEY,
        "Authorization": `Bearer ${SUPABASE_SERVICE_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
      }
    }
  );

  if (!response.ok) {
    const error = await response.text();
    console.error("Failed to remove services:", error);
    process.exit(1);
  }

  console.log("✓ Successfully removed old insurance services");
}

cleanupInsuranceServices();
