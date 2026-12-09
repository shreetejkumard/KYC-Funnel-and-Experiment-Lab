import rawConfig from "../../config/kyc-experiment.config.json";
import type { KycExperimentConfig } from "./types";

export function getDefaultConfig(): KycExperimentConfig {
  return structuredClone(rawConfig) as KycExperimentConfig;
}
