/**
 * Message burst grouping utilities
 * Groups consecutive messages from the same sender within a time window
 */

import type { Message } from '@shared/schema';

export interface MessageBurst {
  id: string;
  sender: 'business' | 'customer';
  messages: Message[];
  startTime: Date;
  endTime: Date;
}

/**
 * Default burst time window in minutes
 */
export const DEFAULT_BURST_WINDOW_MINUTES = 2;

/**
 * Groups messages into bursts based on sender and time proximity
 */
export function groupMessagesByBurst(
  messages: Message[],
  burstWindowMinutes: number = DEFAULT_BURST_WINDOW_MINUTES
): MessageBurst[] {
  if (!messages.length) return [];

  // Sort messages by timestamp
  const sortedMessages = [...messages].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const bursts: MessageBurst[] = [];
  let currentBurst: MessageBurst | null = null;

  for (const message of sortedMessages) {
    const messageTime = new Date(message.timestamp);
    const sender = message.from;

    // Check if we should start a new burst
    const shouldStartNewBurst = 
      !currentBurst || // No current burst
      currentBurst.sender !== sender || // Different sender
      isOutsideBurstWindow(messageTime, currentBurst.endTime, burstWindowMinutes); // Outside time window

    if (shouldStartNewBurst) {
      // Finalize current burst if exists
      if (currentBurst) {
        bursts.push(currentBurst);
      }

      // Start new burst
      currentBurst = {
        id: generateBurstId(message, bursts.length),
        sender,
        messages: [message],
        startTime: messageTime,
        endTime: messageTime
      };
    } else {
      // Add message to current burst
      currentBurst.messages.push(message);
      currentBurst.endTime = messageTime;
    }
  }

  // Add the last burst
  if (currentBurst) {
    bursts.push(currentBurst);
  }

  return bursts;
}

/**
 * Checks if a message time is outside the burst window
 */
function isOutsideBurstWindow(
  messageTime: Date,
  lastBurstTime: Date,
  windowMinutes: number
): boolean {
  const timeDiffMs = messageTime.getTime() - lastBurstTime.getTime();
  const timeDiffMinutes = timeDiffMs / (1000 * 60);
  return timeDiffMinutes > windowMinutes;
}

/**
 * Generates a unique ID for a message burst
 */
function generateBurstId(firstMessage: Message, burstIndex: number): string {
  return `burst-${firstMessage.from}-${burstIndex}-${firstMessage.id.slice(0, 8)}`;
}

/**
 * Gets the total duration of a burst in minutes
 */
export function getBurstDuration(burst: MessageBurst): number {
  const durationMs = burst.endTime.getTime() - burst.startTime.getTime();
  return Math.round(durationMs / (1000 * 60) * 10) / 10; // Round to 1 decimal
}

/**
 * Checks if a burst contains multiple messages
 */
export function isMultiMessageBurst(burst: MessageBurst): boolean {
  return burst.messages.length > 1;
}

/**
 * Gets the first message in a burst
 */
export function getFirstMessage(burst: MessageBurst): Message {
  return burst.messages[0];
}

/**
 * Gets the last message in a burst
 */
export function getLastMessage(burst: MessageBurst): Message {
  return burst.messages[burst.messages.length - 1];
}

/**
 * Splits a long burst if it exceeds a maximum duration
 */
export function splitLongBurst(
  burst: MessageBurst,
  maxDurationMinutes: number = 30
): MessageBurst[] {
  const duration = getBurstDuration(burst);
  
  if (duration <= maxDurationMinutes || burst.messages.length <= 1) {
    return [burst];
  }

  // Split the burst into smaller segments
  const segments: MessageBurst[] = [];
  let currentSegment: Message[] = [];
  let segmentStartTime = burst.startTime;

  for (const message of burst.messages) {
    const messageTime = new Date(message.timestamp);
    
    // Check if adding this message would exceed the max duration
    const segmentDuration = (messageTime.getTime() - segmentStartTime.getTime()) / (1000 * 60);
    
    if (segmentDuration > maxDurationMinutes && currentSegment.length > 0) {
      // Create segment from current messages
      segments.push({
        id: `${burst.id}-segment-${segments.length}`,
        sender: burst.sender,
        messages: [...currentSegment],
        startTime: segmentStartTime,
        endTime: new Date(currentSegment[currentSegment.length - 1].timestamp)
      });

      // Start new segment
      currentSegment = [message];
      segmentStartTime = messageTime;
    } else {
      currentSegment.push(message);
    }
  }

  // Add the last segment
  if (currentSegment.length > 0) {
    segments.push({
      id: `${burst.id}-segment-${segments.length}`,
      sender: burst.sender,
      messages: currentSegment,
      startTime: segmentStartTime,
      endTime: new Date(currentSegment[currentSegment.length - 1].timestamp)
    });
  }

  return segments;
}

/**
 * Analyzes message patterns within a burst
 */
export function analyzeBurstPattern(burst: MessageBurst): {
  hasMedia: boolean;
  hasText: boolean;
  messageTypes: string[];
  avgMessageLength: number;
  containsEntities: boolean;
} {
  const hasMedia = burst.messages.some(m => m.media);
  const hasText = burst.messages.some(m => m.text);
  const messageTypes = Array.from(new Set(
    burst.messages.map(m => m.media ? 'media' : 'text')
  ));
  
  const textMessages = burst.messages.filter(m => m.text);
  const avgMessageLength = textMessages.length > 0
    ? textMessages.reduce((sum, m) => sum + (m.text?.length || 0), 0) / textMessages.length
    : 0;

  // Simple entity detection
  const allText = burst.messages.map(m => m.text || '').join(' ');
  const containsEntities = /\#\w+|\₹\d+|\d{6}|order|payment|upi/i.test(allText);

  return {
    hasMedia,
    hasText,
    messageTypes,
    avgMessageLength: Math.round(avgMessageLength),
    containsEntities
  };
}
