import { describe, it, expect, beforeEach, vi } from "vitest";
import { EventBus } from "~/core/EventBus";

describe("EventBus", () => {
  let eventBus: EventBus;

  beforeEach(() => {
    eventBus = EventBus.getInstance();
    eventBus.clear(); // Clear all subscriptions before each test
  });

  it("should be a singleton", () => {
    const instance1 = EventBus.getInstance();
    const instance2 = EventBus.getInstance();
    expect(instance1).toBe(instance2);
  });

  it("should subscribe to events", () => {
    const handler = vi.fn();
    const subscriptionId = eventBus.subscribe("database:initialized", handler);

    expect(subscriptionId).toBeDefined();
    expect(typeof subscriptionId).toBe("string");
    expect(subscriptionId).toMatch(/^sub_\d+$/);
  });

  it("should publish events to subscribers", () => {
    const handler = vi.fn();
    eventBus.subscribe("database:initialized", handler);

    const eventData = { timestamp: Date.now() };
    eventBus.publish("database:initialized", eventData);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(eventData);
  });

  it("should support multiple subscribers for same event", () => {
    const handler1 = vi.fn();
    const handler2 = vi.fn();
    const handler3 = vi.fn();

    eventBus.subscribe("database:initialized", handler1);
    eventBus.subscribe("database:initialized", handler2);
    eventBus.subscribe("database:initialized", handler3);

    const eventData = { timestamp: Date.now() };
    eventBus.publish("database:initialized", eventData);

    expect(handler1).toHaveBeenCalledWith(eventData);
    expect(handler2).toHaveBeenCalledWith(eventData);
    expect(handler3).toHaveBeenCalledWith(eventData);
  });

  it("should unsubscribe from events", () => {
    const handler = vi.fn();
    const subscriptionId = eventBus.subscribe("database:initialized", handler);

    const result = eventBus.unsubscribe(subscriptionId);
    expect(result).toBe(true);

    eventBus.publish("database:initialized", { timestamp: Date.now() });
    expect(handler).not.toHaveBeenCalled();
  });

  it("should return false when unsubscribing non-existent subscription", () => {
    const result = eventBus.unsubscribe("non-existent-id");
    expect(result).toBe(false);
  });

  it("should unsubscribe all handlers for an event", () => {
    const handler1 = vi.fn();
    const handler2 = vi.fn();

    eventBus.subscribe("database:initialized", handler1);
    eventBus.subscribe("database:initialized", handler2);

    eventBus.unsubscribeAll("database:initialized");

    eventBus.publish("database:initialized", { timestamp: Date.now() });
    expect(handler1).not.toHaveBeenCalled();
    expect(handler2).not.toHaveBeenCalled();
  });

  it("should isolate errors in event handlers", () => {
    const handler1 = vi.fn(() => {
      throw new Error("Handler 1 error");
    });
    const handler2 = vi.fn();
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    eventBus.subscribe("database:initialized", handler1);
    eventBus.subscribe("database:initialized", handler2);

    eventBus.publish("database:initialized", { timestamp: Date.now() });

    expect(handler1).toHaveBeenCalled();
    expect(handler2).toHaveBeenCalled(); // Should still be called despite handler1 error
    expect(consoleErrorSpy).toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });

  it("should handle publishing to events with no subscribers", () => {
    expect(() => {
      eventBus.publish("database:initialized", { timestamp: Date.now() });
    }).not.toThrow();
  });

  it("should get subscription count for an event", () => {
    expect(eventBus.getSubscriptionCount("database:initialized")).toBe(0);

    eventBus.subscribe("database:initialized", vi.fn());
    expect(eventBus.getSubscriptionCount("database:initialized")).toBe(1);

    eventBus.subscribe("database:initialized", vi.fn());
    expect(eventBus.getSubscriptionCount("database:initialized")).toBe(2);
  });

  it("should get total subscription count", () => {
    expect(eventBus.getTotalSubscriptionCount()).toBe(0);

    eventBus.subscribe("database:initialized", vi.fn());
    eventBus.subscribe("window:created", vi.fn());
    eventBus.subscribe("application:ready", vi.fn());

    expect(eventBus.getTotalSubscriptionCount()).toBe(3);
  });

  it("should clear all subscriptions", () => {
    eventBus.subscribe("database:initialized", vi.fn());
    eventBus.subscribe("window:created", vi.fn());

    expect(eventBus.getTotalSubscriptionCount()).toBe(2);

    eventBus.clear();

    expect(eventBus.getTotalSubscriptionCount()).toBe(0);
  });

  it("should support typed events", () => {
    const handler = vi.fn((data: { timestamp: number }) => {
      expect(typeof data.timestamp).toBe("number");
    });

    eventBus.subscribe("database:initialized", handler);
    eventBus.publish("database:initialized", { timestamp: Date.now() });

    expect(handler).toHaveBeenCalled();
  });

  it("should generate unique subscription IDs", () => {
    const id1 = eventBus.subscribe("database:initialized", vi.fn());
    const id2 = eventBus.subscribe("database:initialized", vi.fn());
    const id3 = eventBus.subscribe("window:created", vi.fn());

    expect(id1).not.toBe(id2);
    expect(id2).not.toBe(id3);
    expect(id1).not.toBe(id3);
  });
});
