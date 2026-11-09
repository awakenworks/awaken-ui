import { useState } from "react";
import { Button, ChatApproval, ChatComposer, ChatMessage, ChatMessageList } from "../src/index.js";

/** Geometry fixture for the public components, without a product transport. */
export function ChatGallery() {
  const [draft, setDraft] = useState("");
  const [count, setCount] = useState(24);
  const [approvalNote, setApprovalNote] = useState("");
  const [approvalDisabled, setApprovalDisabled] = useState(true);
  const [approvalPending, setApprovalPending] = useState(false);
  const [approvedCount, setApprovedCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);
  return <main className="gallery" style={{ maxWidth: 800 }}>
    <h1>Conversation layout</h1>
    <Button onClick={() => setCount(count + 1)}>Append message</Button>
    <section aria-label="Conversation workbench" style={{ display: "flex", flexDirection: "column", height: "70dvh", minHeight: 300, gap: 8 }}>
      <ChatMessageList ariaLabel="Conversation history" jumpLabel="Latest" className="gallery-chat-list">
        {Array.from({ length: count }, (_, i) => <ChatMessage key={i} role="assistant" authorLabel="Reviewer">
          Message {i + 1}: inspect the evidence before deciding the next action.
        </ChatMessage>)}
      </ChatMessageList>
      <ChatComposer value={draft} onChange={setDraft} onSubmit={() => setDraft("")}
        ariaLabel="Message" placeholder="Describe the task" sendLabel="Send" sendMode="enter"
        hint="Enter to send · Shift+Enter for a new line" />
    </section>
    <section aria-label="Decision fixture">
      <label>
        <input type="checkbox" checked={approvalDisabled}
          onChange={event => setApprovalDisabled(event.target.checked)} />
        Withhold approval
      </label>
      <label>
        <input type="checkbox" checked={approvalPending}
          onChange={event => setApprovalPending(event.target.checked)} />
        Decision pending
      </label>
      <ChatApproval title="Review the current action" approveLabel="Allow" rejectLabel="Deny"
        note={approvalNote} onNoteChange={setApprovalNote} noteLabel="Decision note"
        approveDisabled={approvalDisabled} pending={approvalPending}
        onApprove={() => setApprovedCount(value => value + 1)}
        onReject={() => setRejectedCount(value => value + 1)} />
      <output aria-label="Approval count">{approvedCount}</output>
      <output aria-label="Rejection count">{rejectedCount}</output>
    </section>
    <style>{`.gallery-chat-list{flex:1;min-height:0}`}</style>
  </main>;
}
