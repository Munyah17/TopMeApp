/**
 * Script to remove old insurance services from Supabase
 * Run with: npx tsx scripts/cleanup-insurance-services.ts
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY — load them from .env.local (e.g. `npx tsx --env-file=.env.local scripts/cleanup-insurance-services.ts`).");
  process.exit(1);
}

const url = SUPABASE_URL;
const serviceKey = SUPABASE_SERVICE_KEY;

async function cleanupInsuranceServices() {
  console.log("Removing old insurance services from services table...");

  const response = await fetch(
    `${url}/rest/v1/services?id=in.(vehicleinsurance,legalinsurance,agriinsurance,hospitalcash,funeralcash)`,
    {
      method: "DELETE",
      headers: {
        "apikey": serviceKey,
        "Authorization": `Bearer ${serviceKey}`,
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
