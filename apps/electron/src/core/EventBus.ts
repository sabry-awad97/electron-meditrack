/**
 * Event handler function type
 */
type EventHandler<T = any> = (data: T) => void;

/**
 * Event subscription type
 */
interface EventSubscription {
  id: string;
  handler: EventHandler;
}

/**
 * Typed event definitions for the application
 */
export interface ApplicationEvents {
  "database:initialized": { timestamp: number };
  "database:disconnected": { timestamp: number };
  "database:error": { error: Error; timestamp: number };
  "window:created": { windowId: number; timestamp: number };
  "window:closed": { windowId: number; timestamp: number };
  "application:ready": { timestamp: number };
  "application:shutdown": { timestamp: number };
}

/**
 * Event Bus Class
 * Provides publish/subscribe pattern for loose coupling between modules
 * Supports typed events and automatic cleanup
 */
export class EventBus {
  private static _instance: EventBus;
  private subscriptions: Map<string, EventSubscription[]>;
  private subscriptionCounter: number;

  private constructor() {
    this.subscriptions = new Map();
    this.subscriptionCounter = 0;
  }

  public static getInstance(): EventBus {
    if (!EventBus._instance) {
      EventBus._instance = new EventBus();
    }
    return EventBus._instance;
  }

  /**
   * Subscribe to an event
   * @param eventName The event name to subscribe to
   * @param handler The handler function to call when event is published
   * @returns Subscription ID for unsubscribing
   */
  public subscribe<K extends keyof ApplicationEvents>(
    eventName: K,
    handler: EventHandler<ApplicationEvents[K]>,
  ): string {
    const subscriptionId = `sub_${++this.subscriptionCounter}`;

    if (!this.subscriptions.has(eventName)) {
      this.subscriptions.set(eventName, []);
    }

    const subscriptionList = this.subscriptions.get(eventName)!;
    subscriptionList.push({
      id: subscriptionId,
      handler: handler as EventHandler,
    });

    return subscriptionId;
  }

  /**
   * Publish an event to all subscribers
   * @param eventName The event name to publish
   * @param data The event data to pass to handlers
   */
  public publish<K extends keyof ApplicationEvents>(
    eventName: K,
    data: ApplicationEvents[K],
  ): void {
    const subscriptionList = this.subscriptions.get(eventName);

    if (!subscriptionList || subscriptionList.length === 0) {
      return;
    }

    // Call all handlers, catching errors to prevent one handler from breaking others
    for (const subscription of subscriptionList) {
      try {
        subscription.handler(data);
      } catch (error) {
        console.error(`Error in event handler for ${eventName}:`, error);
      }
    }
  }

  /**
   * Unsubscribe from an event
   * @param subscriptionId The subscription ID returned from subscribe()
   * @returns true if unsubscribed successfully, false if subscription not found
   */
  public unsubscribe(subscriptionId: string): boolean {
    for (const [eventName, subscriptionList] of this.subscriptions.entries()) {
      const index = subscriptionList.findIndex(
        (sub) => sub.id === subscriptionId,
      );

      if (index !== -1) {
        subscriptionList.splice(index, 1);

        // Clean up empty subscription lists
        if (subscriptionList.length === 0) {
          this.subscriptions.delete(eventName);
        }

        return true;
      }
    }

    return false;
  }

  /**
   * Unsubscribe all handlers for a specific event
   * @param eventName The event name to clear
   */
  public unsubscribeAll<K extends keyof ApplicationEvents>(eventName: K): void {
    this.subscriptions.delete(eventName);
  }

  /**
   * Clear all subscriptions
   * Useful for cleanup and testing
   */
  public clear(): void {
    this.subscriptions.clear();
    this.subscriptionCounter = 0;
  }

  /**
   * Get subscription count for an event
   * Useful for debugging and testing
   */
  public getSubscriptionCount<K extends keyof ApplicationEvents>(
    eventName: K,
  ): number {
    const subscriptionList = this.subscriptions.get(eventName);
    return subscriptionList ? subscriptionList.length : 0;
  }

  /**
   * Get total subscription count across all events
   */
  public getTotalSubscriptionCount(): number {
    let total = 0;
    for (const subscriptionList of this.subscriptions.values()) {
      total += subscriptionList.length;
    }
    return total;
  }
}

// Export singleton instance
export const eventBus = EventBus.getInstance();
