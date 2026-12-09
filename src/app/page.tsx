import { KycLabDashboard } from "@/components/KycLabDashboard";
import { runAbExperiment } from "@/lib/kyc-engine";

export default function HomePage() {
  const initialResult = runAbExperiment();

  return <KycLabDashboard initialResult={initialResult} />;
}
