# Cipherbot

## If you want more bots add me on discord https://guns.lol/m2rcy

Discord bot that automatically deletes user messages in one configured channel and kicks a member when they post an image attachment there. The bot never bans users.

## Requirements

- Node.js 20 or newer
- A Discord application and bot token
- A Discord server where you can manage roles and integrations

## Discord setup

1. Open the Discord Developer Portal and create an application.
2. Add a bot user and copy its token.
3. In **Bot > Privileged Gateway Intents**, enable **Message Content Intent**. This is required so Discord includes message attachments in events.
4. Invite the bot to the server with these permissions:
   - View Channels
   - Read Message History
   - Send Messages
   - Manage Messages
   - Kick Members
5. In the server role list, move the bot role above the members it must kick.
6. Copy the target channel ID. Discord developer mode must be enabled to use **Copy Channel ID**.

## Local setup

```text
npm install
copy .env.example .env
```

Edit `.env`:

```env
DISCORD_TOKEN=your_bot_token_here
TARGET_CHANNEL_ID=123456789012345678
LOG_CHANNEL_ID=123456789012345678
CYLINDER_UNAFFECTED_ROLE_ID=123456789012345678,234567890123456789
```

Run in development mode:

```text
npm run dev
```

Build and run the production output:

```text
npm run build
npm start
```

Or build and start it with one command:

```text
npm run deploy
```

## Behavior

- Every message from a non-exempt user in the target channel is automatically deleted.
- A message with an image attachment is detected by MIME type or common image extension.
- The image message is deleted and its author is kicked from the server.
- No ban operation is used.
- Bot-authored messages are ignored.
- Messages in other channels are ignored.
- Members with any role ID listed in `CYLINDER_UNAFFECTED_ROLE_ID` are exempt from message deletion and kicks in the target channel. Separate multiple role IDs with commas.
- Message deletions, kicks, and permission errors are sent by the bot to the configured log channel as consistent embeds. Users are shown as Discord mentions (`<@USER_ID>`).

The bot must have **Manage Messages** permission to delete messages and a role high enough to kick the target member. It cannot kick the server owner, administrators protected by Discord permissions, or members whose role is equal to or higher than the bot role.
