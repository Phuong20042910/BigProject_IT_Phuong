import { notFound } from "next/navigation";
import { qaAvailable } from "@/lib/environment";
import { StressTestLab } from "./stress-test-lab";

export default function StressTestPage() {
  if (!qaAvailable) notFound();
  return <StressTestLab />;
}
