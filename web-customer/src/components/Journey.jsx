import { Timeline } from "antd";
import { JOURNEY, STATUS, dt } from "../status";

/** Thanh tiến trình 5 chặng + dòng thời gian sự kiện (mới nhất ở trên) */
export default function Journey({ status, events }) {
  const step = STATUS[status]?.step ?? 0;
  const stopped = ["CANCELLED"].includes(status);
  return (
    <>
      <div className="journey">{JOURNEY.map((j, i) => <div key={j} className={!stopped && i <= step ? "on" : ""} />)}</div>
      <div className="journey-labels">{JOURNEY.map((j) => <span key={j}>{j}</span>)}</div>
      <Timeline
        style={{ marginTop: 24 }}
        items={[...events].reverse().map((e, i) => ({
          color: i === 0 ? "red" : "gray",
          children: (
            <>
              <b>{e.label ?? STATUS[e.status]?.label ?? e.status}</b>
              <div style={{ color: "var(--muted)", fontSize: 14 }}>{dt(e.occurredAt)}{e.stationName ? ` · ${e.stationName}` : ""}</div>
            </>
          ),
        }))}
      />
    </>
  );
}
