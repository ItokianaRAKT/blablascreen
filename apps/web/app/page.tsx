import { CaptionStage } from "../src/components/live/CaptionStage";
import { PausedActions } from "../src/components/live/PausedActions";
import { SpeechDock } from "../src/components/live/SpeechDock";
import { SummaryCard } from "../src/components/live/SummaryCard";

export default function LiveStudio() {
  return (
    <div className="flex h-full flex-col gap-3.5 px-4 pt-4">
      <h1 className="sr-only">Live</h1>
      <SummaryCard />
      <CaptionStage />
      <PausedActions />
      <SpeechDock />
    </div>
  );
}
