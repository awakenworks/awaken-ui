import { useEffect, useState } from "react";
import { Button, ChatComposer, DesignWorkbench, TextAreaField, TextField, type DesignWorkbenchMode } from "../src/index.js";
import familyTheme from "../src/styles/family.css?raw";

declare global { interface Window { workbenchRailLifecycle?: { mounts: number; unmounts: number } } }

function GalleryRail({ message, onChange }: { message: string; onChange: (value: string) => void }) {
  useEffect(() => {
    const lifecycle = window.workbenchRailLifecycle ??= { mounts: 0, unmounts: 0 };
    lifecycle.mounts += 1;
    return () => { lifecycle.unmounts += 1; };
  }, []);
  return <div className="workbench-gallery__rail"><h2>Design assistant</h2>
    <TextField label="Assistant note" defaultValue="Unsubmitted note" />
    {Array.from({ length: 20 }, (_, index) => <p key={index}>Conversation turn {index + 1}</p>)}
    <ChatComposer value={message} onChange={onChange} onSubmit={() => onChange("")} ariaLabel="Assistant message" placeholder="Assistant message" sendLabel="Send message" />
  </div>;
}

export function DesignWorkbenchGallery() {
  const [mode, setMode] = useState<DesignWorkbenchMode>("design");
  const [message, setMessage] = useState("");
  const parameters = new URLSearchParams(window.location.search);
  return <main className="workbench-gallery">
    <style>{familyTheme}</style>
    <style>{`
      .workbench-gallery { height: 100dvh; display: flex; flex-direction: column; }
      .workbench-gallery > header { padding: 1rem; }
      .workbench-gallery__scroll { flex: 1; min-height: 0; overflow: auto; padding: 1rem; }
      .workbench-gallery .ui-design-workbench__pane > div, .workbench-gallery__rail { display: grid; gap: 1rem; padding: 1rem; }
    `}</style>
    <header>Long-form authoring layout <Button onClick={() => setMode("describe")}>Request assistance</Button></header>
    <div className="workbench-gallery__scroll" style={parameters.get("container") ? { maxWidth: `${Number(parameters.get("container"))}px` } : undefined}>
      <DesignWorkbench mode={mode} onModeChange={setMode}
        {...(parameters.get("width") ? { railWidth: Number(parameters.get("width")) } : {})}
        defaultRailCollapsed={parameters.get("rail") === "collapsed"}
        railPosition={parameters.get("side") === "end" ? "end" : "start"}
        labels={{ mode: "Design modes", describe: "Describe", design: "Design", test: "Test", review: "Review",
          rail: "Design assistant", editor: "Structured design", testPanel: "Test workspace", reviewPanel: "Review workspace",
          showRail: "Show assistant", hideRail: "Hide assistant" }}
        rail={<GalleryRail message={message} onChange={setMessage} />}
        editor={<div>{Array.from({ length: 30 }, (_, index) => <TextField key={index} label={`Design field ${index + 1}`} />)}</div>}
        test={<div><TextAreaField label="Test input" /></div>}
        review={<div>Review the exact candidate</div>}
      />
    </div>
  </main>;
}
