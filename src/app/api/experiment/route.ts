import { runAbExperiment } from "@/lib/kyc-engine";
import type { ExperimentRunParams } from "@/lib/types";

export async function GET() {
  const result = runAbExperiment();
  return Response.json(result);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ExperimentRunParams;
    const result = runAbExperiment(body);
    return Response.json(result);
  } catch {
    return Response.json(
      { error: "Invalid experiment parameters payload." },
      { status: 400 },
    );
  }
}
