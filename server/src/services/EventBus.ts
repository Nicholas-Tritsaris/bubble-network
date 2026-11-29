type EventCallback = (data: any) => void;

export class EventBus {
  private static subscribers: Map<string, Set<EventCallback>> = new Map();

  static subscribe(event: string, callback: EventCallback) {
    if (!this.subscribers.has(event)) {
      this.subscribers.set(event, new Set());
    }
    this.subscribers.get(event)!.add(callback);

    return () => {
      this.subscribers.get(event)?.delete(callback);
    };
  }

  static publish(event: string, data: any) {
    const callbacks = this.subscribers.get(event);
    if (callbacks) {
      callbacks.forEach((cb) => cb(data));
    }
    // Also trigger wildcard subscribers
    const wildcards = this.subscribers.get('*');
    if (wildcards) {
      wildcards.forEach((cb) => cb({ event, data }));
    }
  }
}
