import { redirect } from "next/navigation";
import { GiftFlow } from "@/components/payment-flow/gift-flow";
import { getCurrentProfile, getMyWallet } from "@/lib/data/queries";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export default async function GiftPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const wallet = await getMyWallet(profile.id);
  return <GiftFlow walletBalance={wallet?.balance ?? 0} senderPhone={profile.phone} />;
}
