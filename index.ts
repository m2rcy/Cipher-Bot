import 'dotenv/config';
import { Client, EmbedBuilder, Events, GatewayIntentBits, Message } from 'discord.js';

const token = process.env.DISCORD_TOKEN;
const targetChannelId = process.env.TARGET_CHANNEL_ID;
const logChannelId = process.env.LOG_CHANNEL_ID;
const unaffectedRoleIds = (process.env.CYLINDER_UNAFFECTED_ROLE_ID ?? '')
  .split(',')
  .map((roleId) => roleId.trim())
  .filter(Boolean);
const removalMessage = 'Removed from ... server please contact with an admin.';

if (unaffectedRoleIds.some((roleId) => !/^\d+$/.test(roleId))) {
  throw new Error('CYLINDER_UNAFFECTED_ROLE_ID must contain comma-separated numeric role IDs.');
}

if (!token) {
  throw new Error('DISCORD_TOKEN is missing from the environment.');
}

if (!targetChannelId) {
  throw new Error('TARGET_CHANNEL_ID is missing from the environment.');
}

if (!logChannelId) {
  throw new Error('LOG_CHANNEL_ID is missing from the environment.');
}

const configuredLogChannelId = logChannelId;

type LogColor = 'Green' | 'Red' | 'Yellow';

interface LogMessage {
  title: string;
  description: string;
  color: LogColor;
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

function containsImage(message: Message): boolean {
  return message.attachments.some((attachment) => {
    if (attachment.contentType?.startsWith('image/')) {
      return true;
    }

    return /\.(avif|gif|jpe?g|png|webp)$/i.test(attachment.name ?? attachment.url);
  });
}

async function sendLog(log: LogMessage): Promise<void> {
  try {
    const channel = await client.channels.fetch(configuredLogChannelId);
    if (channel?.isSendable()) {
      await channel.send({
        embeds: [
          new EmbedBuilder()
            .setTitle(log.title)
            .setDescription(log.description)
            .setColor(log.color)
            .setTimestamp(),
        ],
      });
    }
  } catch (error) {
    console.error('Could not send a log message:', error);
  }
}

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}`);
  console.log(`Monitoring image uploads in channel ${targetChannelId}`);
  console.log(`Sending logs to channel ${logChannelId}`);
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot || message.channelId !== targetChannelId || !message.guild) {
    return;
  }

  let member = message.member;
  if (!member) {
    try {
      member = await message.guild.members.fetch(message.author.id);
    } catch (error) {
      console.error(`Could not fetch ${message.author.tag} to check exemption roles.`, error);
      await sendLog({
        title: 'Rol kontrolü yapılamadı',
        description: `Kullanıcı: <@${message.author.id}>\nRol istisnaları doğrulanamadığı için mesaj işlenmedi.`,
        color: 'Red',
      });
      return;
    }
  }

  if (member.roles.cache.some((role) => unaffectedRoleIds.includes(role.id))) {
    return;
  }

  const hasImage = containsImage(message);

  try {
    await message.delete();
    console.log(`Deleted a message from ${message.author.tag} in ${message.channelId}.`);
    await sendLog({
      title: 'Mesaj silindi',
      description: `Kullanıcı: <@${message.author.id}>\nKanal: <#${message.channelId}>`,
      color: 'Green',
    });
  } catch (error) {
    console.error(`Could not delete a message from ${message.author.tag}. Check Manage Messages permission.`, error);
    await sendLog({
      title: 'Mesaj silinemedi',
      description: `Kullanıcı: <@${message.author.id}>\nKanal: <#${message.channelId}>\n\nManage Messages iznini kontrol edin.`,
      color: 'Red',
    });
  }

  if (!hasImage) {
    return;
  }

  try {
    try {
      await member.send(removalMessage);
    } catch (error) {
      console.error(`Could not DM ${message.author.tag} before the kick. The user may have DMs disabled.`, error);
    }

    await member.kick('Image attachments are not allowed in this channel.');
    console.log(`Kicked ${message.author.tag} after an image upload in ${message.channelId}.`);
    await sendLog({
      title: 'Kullanıcı atıldı',
      description: `Kullanıcı: <@${message.author.id}>\nSebep: Görsel yükleme\nKanal: <#${message.channelId}>`,
      color: 'Yellow',
    });
  } catch (error) {
    console.error(`Could not kick ${message.author.tag}. Check Kick Members permission and role hierarchy.`, error);
    await sendLog({
      title: 'Kullanıcı atılamadı',
      description: `Kullanıcı: <@${message.author.id}>\nSebep: Görsel yükleme\nKick Members izni ve rol hiyerarşisini kontrol edin.`,
      color: 'Red',
    });
  }
});

client.login(token).catch((error) => {
  console.error('Discord login failed:', error);
  process.exitCode = 1;
});
