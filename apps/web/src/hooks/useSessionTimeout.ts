import { useEffect, useRef, useState, useCallback } from "react";

/**
 * Session timeout configuration
 */
export interface SessionTimeoutConfig {
  /**
   * Time in seconds before showing warning
   * @default 1740 (29 minutes)
   */
  warningTime?: number;

  /**
   * Total session timeout in seconds
   * @default 1800 (30 minutes)
   */
  timeout?: number;

  /**
   * Callback when warning should be shown
   */
  onWarning?: () => void;

  /**
   * Callback when session expires
   */
  onExpire?: () => void;

  /**
   * Callback when session is renewed
   */
  onRenew?: () => void;
}

/**
 * Session timeout state
 */
export interface SessionTimeoutState {
  /**
   * Whether warning is currently shown
   */
  showWarning: boolean;

  /**
   * Seconds remaining until expiration
   */
  secondsRemaining: number;

  /**
   * Renew the session
   */
  renewSession: () => void;

  /**
   * Reset the timeout timer
   */
  resetTimer: () => void;
}

/**
 * Hook for managing session timeout warnings
 *
 * Tracks user activity and shows warning before session expires
 *
 * @example
 * ```tsx
 * const { showWarning, secondsRemaining, renewSession } = useSessionTimeout({
 *   warningTime: 60, // Show warning 60 seconds before expiration
 *   onWarning: () => console.log('Session expiring soon'),
 *   onExpire: () => logout(),
 * });
 * ```
 */
export function useSessionTimeout(
  config: SessionTimeoutConfig,
): SessionTimeoutState {
  const {
    warningTime = 1740, // 29 minutes
    timeout = 1800, // 30 minutes
    onWarning,
    onExpire,
    onRenew,
  } = config;

  const [showWarning, setShowWarning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(timeout);

  const warningTimerRef = useRef<NodeJS.Timeout | null>(null);
  const expireTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  /**
   * Clear all timers
   */
  const clearTimers = useCallback(() => {
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current);
      warningTimerRef.current = null;
    }
    if (expireTimerRef.current) {
      clearTimeout(expireTimerRef.current);
      expireTimerRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  }, []);

  /**
   * Start countdown when warning is shown
   */
  const startCountdown = useCallback(() => {
    const warningDuration = timeout - warningTime;
    setSecondsRemaining(warningDuration);

    countdownIntervalRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [timeout, warningTime]);

  /**
   * Reset the timeout timer
   */
  const resetTimer = useCallback(() => {
    clearTimers();
    setShowWarning(false);
    lastActivityRef.current = Date.now();

    // Set warning timer
    warningTimerRef.current = setTimeout(() => {
      setShowWarning(true);
      startCountdown();
      onWarning?.();
    }, warningTime * 1000);

    // Set expiration timer
    expireTimerRef.current = setTimeout(() => {
      onExpire?.();
    }, timeout * 1000);
  }, [clearTimers, warningTime, timeout, onWarning, onExpire, startCountdown]);

  /**
   * Renew the session
   */
  const renewSession = useCallback(() => {
    resetTimer();
    onRenew?.();
  }, [resetTimer, onRenew]);

  /**
   * Handle user activity
   */
  const handleActivity = useCallback(() => {
    const now = Date.now();
    const timeSinceLastActivity = now - lastActivityRef.current;

    // Only reset if more than 1 second since last activity (debounce)
    if (timeSinceLastActivity > 1000 && !showWarning) {
      lastActivityRef.current = now;
      resetTimer();
    }
  }, [showWarning, resetTimer]);

  /**
   * Set up activity listeners
   */
  useEffect(() => {
    // Activity events to track
    const events = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
      "click",
    ];

    // Add event listeners
    events.forEach((event) => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    // Start initial timer
    resetTimer();

    // Cleanup
    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, handleActivity);
      });
      clearTimers();
    };
  }, [handleActivity, resetTimer, clearTimers]);

  return {
    showWarning,
    secondsRemaining,
    renewSession,
    resetTimer,
  };
}
