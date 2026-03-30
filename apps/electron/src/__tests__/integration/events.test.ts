import { describe, it, expect, beforeEach, vi } from "vitest";
import { EventBus } from "~/core/EventBus";

// Integration tests for event flow across the application
describe("Event Flow Integration", () => {
  let eventBus: EventBus;

  beforeEach(() => {
    eventBus = EventBus.getInstance();
    eventBus.clear();
  });

  it("should handle database lifecycle events", () => {
    const initHandler = vi.fn();
    const disconnectHandler = vi.fn();
    const errorHandler = vi.fn();

    eventBus.subscribe("database:initialized", initHandler);
    eventBus.subscribe("database:disconnected", disconnectHandler);
    eventBus.subscribe("database:error", errorHandler);

    // Simulate database lifecycle
    eventBus.publish("database:initialized", { timestamp: Date.now() });
    expect(initHandler).toHaveBeenCalledTimes(1);

    eventBus.publish("database:disconnected", { timestamp: Date.now() });
    expect(disconnectHandler).toHaveBeenCalledTimes(1);

    eventBus.publish("database:error", {
      error: new Error("Test error"),
      timestamp: Date.now(),
    });
    expect(errorHandler).toHaveBeenCalledTimes(1);
  });

  it("should handle window lifecycle events", () => {
    const createdHandler = vi.fn();
    const closedHandler = vi.fn();

    eventBus.subscribe("window:created", createdHandler);
    eventBus.subscribe("window:closed", closedHandler);

    // Simulate window lifecycle
    const windowId = 1;
    eventBus.publish("window:created", { windowId, timestamp: Date.now() });
    expect(createdHandler).toHaveBeenCalledWith({
      windowId,
      timestamp: expect.any(Number),
    });

    eventBus.publish("window:closed", { windowId, timestamp: Date.now() });
    expect(closedHandler).toHaveBeenCalledWith({
      windowId,
      timestamp: expect.any(Number),
    });
  });

  it("should handle application lifecycle events", () => {
    const readyHandler = vi.fn();
    const shutdownHandler = vi.fn();

    eventBus.subscribe("application:ready", readyHandler);
    eventBus.subscribe("application:shutdown", shutdownHandler);

    // Simulate application lifecycle
    eventBus.publish("application:ready", { timestamp: Date.now() });
    expect(readyHandler).toHaveBeenCalledTimes(1);

    eventBus.publish("application:shutdown", { timestamp: Date.now() });
    expect(shutdownHandler).toHaveBeenCalledTimes(1);
  });

  it("should support cross-module communication", () => {
    const events: string[] = [];

    // Module A subscribes to database events
    eventBus.subscribe("database:initialized", () => {
      events.push("database-ready");
    });

    // Module B subscribes to window events
    eventBus.subscribe("window:created", () => {
      events.push("window-ready");
    });

    // Module C subscribes to application events
    eventBus.subscribe("application:ready", () => {
      events.push("app-ready");
    });

    // Simulate initialization sequence
    eventBus.publish("database:initialized", { timestamp: Date.now() });
    eventBus.publish("window:created", { windowId: 1, timestamp: Date.now() });
    eventBus.publish("application:ready", { timestamp: Date.now() });

    expect(events).toEqual(["database-ready", "window-ready", "app-ready"]);
  });

  it("should allow modules to react to events from other modules", () => {
    let databaseReady = false;
    let windowCreated = false;

    // Window manager waits for database
    eventBus.subscribe("database:initialized", () => {
      databaseReady = true;
    });

    // Application waits for window
    eventBus.subscribe("window:created", () => {
      if (databaseReady) {
        windowCreated = true;
      }
    });

    // Simulate initialization
    eventBus.publish("database:initialized", { timestamp: Date.now() });
    expect(databaseReady).toBe(true);

    eventBus.publish("window:created", { windowId: 1, timestamp: Date.now() });
    expect(windowCreated).toBe(true);
  });

  it("should support cleanup on shutdown", () => {
    const subscriptionIds: string[] = [];

    subscriptionIds.push(eventBus.subscribe("database:initialized", vi.fn()));
    subscriptionIds.push(eventBus.subscribe("window:created", vi.fn()));
    subscriptionIds.push(eventBus.subscribe("application:ready", vi.fn()));

    expect(eventBus.getTotalSubscriptionCount()).toBe(3);

    // Simulate cleanup
    subscriptionIds.forEach((id) => eventBus.unsubscribe(id));

    expect(eventBus.getTotalSubscriptionCount()).toBe(0);
  });
});
