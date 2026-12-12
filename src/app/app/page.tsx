import type { Metadata } from "next";
import { PromptWorkspace } from "@/components/PromptWorkspace";

export const metadata: Metadata = {
  title: "Calculator · Tokenscope",
};

export default function CalculatorPage() {
  return (
    <div className="tool-theme min-h-screen bg-bg">
      <PromptWorkspace />
    </div>
  );
}