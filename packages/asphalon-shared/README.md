# @asphalon/shared

Shared adapters, utilities, and types for Asphalon web and mobile applications.

## What's Included

### Adapters
- **conversation-adapter.ts**: Converts Matrix `Room` objects to `ConversationDisplay` format
- **message-adapter.ts**: Converts Matrix `MatrixEvent` objects to `MessageDisplay` format

### Utils
- **string.ts**: String manipulation utilities (`getDisplayName`, `getShortUsername`, `capitalize`)
- **date.ts**: Date formatting utilities (`dateHandler`)
- **room.ts**: Room avatar URL helpers (`getRoomAvatarUrl`, `getDirectRoomAvatarUrl`)

### Types
- **matrix.ts**: TypeScript type definitions (`Unread`, etc.)

## Installation

```bash
npm install @asphalon/shared
```

## Usage

```typescript
import {
  roomToConversation,
  matrixEventToMessage,
  dateHandler,
  getDisplayName,
} from '@asphalon/shared';
```

## Building

```bash
npm run build
```

## Single Source of Truth

This package serves as the single source of truth for shared logic between:
- **asphalon-client** (Web) - Can import from this package
- **asphalon-mobile** (iOS/Android) - Currently uses this package

When updates are made to adapters or utilities, they automatically propagate to all consuming applications.
