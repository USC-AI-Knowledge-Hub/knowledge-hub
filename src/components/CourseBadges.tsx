import { TIME_BUCKETS, priceShort, timeBucket } from "../data/courseFacets";
import { fieldOf, type RoadmapItem } from "../data/roadmap";
import type { Difficulty } from "../data/types";
import { Icon } from "./Icon";
import { Level } from "./Level";

const DIFFICULTY: Record<RoadmapItem["level"], Difficulty> = { 1: "beginner", 2: "intermediate", 3: "advanced" };

/**
 * A course's facts as a row of small badges: level, type, price, time, field and whether job postings name it.
 * Used on the AI Team boards; `level={false}` leaves out the level where the list is already grouped by it.
 */
export function CourseBadges({ item, level = true, time = "bucket" }: { item: RoadmapItem; level?: boolean; time?: "bucket" | "text" | false }) {
  const field = fieldOf(item.topic);
  const bucket = TIME_BUCKETS.find((b) => b.id === timeBucket(item))!;
  return (
    <span className="cb-row">
      {level && <Level level={DIFFICULTY[item.level]} />}
      <span className={`cb cb-${item.signal}`}>
        <Icon name={item.signal === "exam" ? "verified" : "workspace_premium"} size={14} />
        {item.signal === "exam" ? "Proctored exam" : "Certificate"}
      </span>
      <span className={`cb cb-price-${item.price}`}>{priceShort(item.price)}</span>
      {time && (
        <span className="cb cb-time" title={item.time}>
          <Icon name="schedule" size={14} />
          {time === "text" ? item.time : bucket.short}
        </span>
      )}
      {field && <span className="cb cb-field">{field}</span>}
      {item.jobs && (
        <span className="cb cb-jobs">
          <Icon name="work" size={14} />
          In job postings
        </span>
      )}
    </span>
  );
}
