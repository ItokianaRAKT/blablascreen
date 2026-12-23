import { CaptionStage } from "../src/components/live/CaptionStage";
import { LiveHeader } from "../src/components/live/LiveHeader";
import { SessionActions } from "../src/components/live/SessionActions";
import { SpeechDock } from "../src/components/live/SpeechDock";
import { SummaryCard } from "../src/components/live/SummaryCard";

export default function LiveStudio() {
  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col gap-3 p-4 pb-3">
      <LiveHeader />
      <SummaryCard />
      <CaptionStage />
      <SessionActions />
      <SpeechDock />
    </div>
  );
}
