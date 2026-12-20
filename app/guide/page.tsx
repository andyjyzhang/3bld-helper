import type { Metadata } from "next";
import GuideView from "./GuideView";

export const metadata: Metadata = {
  title: "Method Guide — Memo Lab",
  description:
    "A 3BLD learning roadmap from Old Pochmann through M2, Orozco and 3-Style, with the best videos and docs for each method.",
};

export default function GuidePage() {
  return <GuideView />;
}
