import type { SwarmEvent, SwarmEventType } from "@/types/ursai";

type EventSubscriber = (event: SwarmEvent) => void;

/**
 * Centralized event bus with idempotent deduplication.
 * Prevents duplicate event processing across simulation ticks and resets.
 */
export class EventBus {
  private processedIds = new Set<string>();
  private subscribers = new Set<EventSubscriber>();
  private history: SwarmEvent[] = [];

  subscribe(fn: EventSubscriber): () => void {
    this.subscribers.add(fn);
    return () => {
      this.subscribers.delete(fn);
    };
  }

  publish(input: {
    id?: string;
    incidentId: string | "SYSTEM";
    sourceAgent: string;
    targetAgent: string;
    type: SwarmEventType;
    message: string;
    payload?: Record<string, unknown>;
  }): SwarmEvent | null {
    const id =
      input.id ??
      `EVT-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    if (this.processedIds.has(id)) {
      return null;
    }

    this.processedIds.add(id);
    const event: SwarmEvent = {
      id,
      incidentId: input.incidentId,
      sourceAgent: input.sourceAgent,
      targetAgent: input.targetAgent,
      type: input.type,
      timestamp: new Date().toISOString(),
      message: input.message,
      payload: input.payload,
    };

    this.history.unshift(event);
    if (this.history.length > 500) {
      this.history = this.history.slice(0, 500);
    }

    for (const sub of this.subscribers) {
      sub(event);
    }

    return event;
  }

  getHistory(): SwarmEvent[] {
    return [...this.history];
  }

  clear(): void {
    this.processedIds.clear();
    this.history = [];
  }
}
