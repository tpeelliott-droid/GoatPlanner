import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useEvents } from "../../hooks/useEvents";
import EventForm from "../calendar/EventForm";
import { friendlyDate } from "../../utils/dates";
import { EVENT_TYPE_LABELS, type CalendarEvent, type EventType, type Idea } from "../../types";

function DateRow({
  label,
  event,
  onAdd,
  onOpen,
}: {
  label: string;
  event?: CalendarEvent;
  onAdd: () => void;
  onOpen: (id: string) => void;
}) {
  if (!event) {
    return (
      <button
        onClick={onAdd}
        className="flex w-full items-center justify-between rounded-lg border border-dashed border-ink/20 px-3 py-2 text-left text-sm text-ink/50"
      >
        {label}
        <span className="flex items-center gap-1 text-xs font-display uppercase text-fairway">
          <Plus size={13} /> Add
        </span>
      </button>
    );
  }
  return (
    <button
      onClick={() => onOpen(event.id)}
      className="flex w-full items-center justify-between rounded-lg bg-black/[0.035] px-3 py-2 text-left text-sm"
    >
      <span className="text-ink">{label}</span>
      <span className="text-xs text-ink/50">{friendlyDate(event.start)}</span>
    </button>
  );
}

export default function IdeaScheduling({ idea }: { idea: Idea }) {
  const navigate = useNavigate();
  const { data: events } = useEvents();
  const [scheduling, setScheduling] = useState<EventType | null>(null);

  const linked = events
    .filter((e) => e.ideaIds.includes(idea.id))
    .sort((a, b) => a.start.toMillis() - b.start.toMillis());

  const recordingEvent = linked.find((e) => e.type === "recording");
  const publishEvent = linked.find((e) => e.type === "publish");
  const otherEvents = linked.filter((e) => e.type !== "recording" && e.type !== "publish");

  function openEvent(id: string) {
    navigate(`/calendar?event=${id}`);
  }

  return (
    <section className="mb-5">
      <h3 className="mb-2 font-display text-xs uppercase tracking-widest text-ink/60">Scheduling</h3>

      <div className="space-y-1.5">
        <DateRow
          label="Recording date"
          event={recordingEvent}
          onAdd={() => setScheduling("recording")}
          onOpen={openEvent}
        />
        <DateRow
          label="Publish date"
          event={publishEvent}
          onAdd={() => setScheduling("publish")}
          onOpen={openEvent}
        />
      </div>

      {otherEvents.length > 0 && (
        <div className="mt-2 space-y-1.5">
          {otherEvents.map((event) => (
            <DateRow
              key={event.id}
              label={EVENT_TYPE_LABELS[event.type]}
              event={event}
              onAdd={() => setScheduling(event.type)}
              onOpen={openEvent}
            />
          ))}
        </div>
      )}

      <button
        onClick={() => setScheduling("meeting")}
        className="mt-2 text-xs font-display uppercase text-fairway"
      >
        + Other date (meeting, deadline…)
      </button>

      {scheduling && (
        <EventForm
          presetIdeaId={idea.id}
          presetIdeaTitle={idea.title}
          presetFormats={idea.formats}
          presetType={scheduling}
          onClose={() => setScheduling(null)}
          initialDate={new Date()}
        />
      )}
    </section>
  );
}
