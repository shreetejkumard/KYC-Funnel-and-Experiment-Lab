import { calculateSampleSize } from "@/lib/stats";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      baselineRate?: number;
      mdeLift?: number;
      alpha?: number;
      power?: number;
    };

    const baselineRate =
      typeof body.baselineRate === "number" ? body.baselineRate : 0.35;
    const mdeLift = typeof body.mdeLift === "number" ? body.mdeLift : 0.02;
    const alpha = typeof body.alpha === "number" ? body.alpha : 0.05;
    const power = typeof body.power === "number" ? body.power : 0.8;

    const current = calculateSampleSize(baselineRate, mdeLift, alpha, power);
    const lifts = [0.01, 0.015, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08];
    const curve = lifts.map((lift) =>
      calculateSampleSize(baselineRate, lift, alpha, power),
    );

    return Response.json({ current, curve });
  } catch {
    return Response.json(
      { error: "Invalid sample size calculation payload." },
      { status: 400 },
    );
  }
}
