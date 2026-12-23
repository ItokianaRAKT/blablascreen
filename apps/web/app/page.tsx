import { CaptionStage } from "../src/components/live/CaptionStage";
import { LiveToolbar } from "../src/components/live/LiveToolbar";
import { SpeechDock } from "../src/components/live/SpeechDock";
import { SummaryCard } from "../src/components/live/SummaryCard";

export default function LiveStudio() {
  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col gap-3 px-4 pt-4">
      <h1 className="sr-only">Live</h1>
      <LiveToolbar />
      <SummaryCard />
      <CaptionStage />
      <SpeechDock />
    </div>
  );
}
