import type { Client, Guild } from "discord.js";

/** The gateway's own name for the packet that opens a new session, as it arrives on `raw`. */
const GATEWAY_READY_PACKET = "READY";

/** The part of a raw gateway packet read here - `READY` lists every guild the shard is in. */
export interface IGatewayPacket {
    t: string | null;
    d?: { guilds?: { id: string }[] } | null;
}

/**
 * Function getGuildsMissingFromReady() :: The guilds still cached for a shard that discord no longer
 * lists it in.
 *
 * A bot that loses its connection for long enough comes back with a new session rather than a resumed
 * one, and whatever happened in between is never sent. discord.js only adds the guilds `READY` lists,
 * so one the bot was removed from meanwhile stays in the cache as if nothing happened, and no
 * `guildDelete` is raised for it - not then and not later.
 *
 * The first `READY` of a process finds an empty cache and so answers with nothing; the removals from
 * before that are `CleanupWorker.removeChannelsOfLeftGuilds()`'s to find.
 */
export function getGuildsMissingFromReady( client: Client, packet: IGatewayPacket, shardId: number ): Guild[] {
    if ( GATEWAY_READY_PACKET !== packet.t || ! packet.d?.guilds ) {
        return [];
    }

    const listedGuildIds = new Set( packet.d.guilds.map( ( guild ) => guild.id ) );

    return [ ... client.guilds.cache.values() ]
        .filter( ( guild ) => shardId === guild.shardId && ! listedGuildIds.has( guild.id ) );
}

/**
 * Function getGuildIdsJoinedWhileAway() :: The guilds a new session lists that the client did not know.
 *
 * The other half of the same gap. discord.js caches a guild as soon as `READY` lists it, so by the time
 * its data arrives it reads as one that became available, and no `guildCreate` is raised for it.
 *
 * Has to be asked on `raw`, which is raised before discord.js handles the packet and caches the guilds.
 * Until the client is ready every guild is unknown, being the first the process hears of any of them -
 * those are `CleanupWorker.markOwnedGuildsAsJoined()`'s to record.
 */
export function getGuildIdsJoinedWhileAway( client: Client, packet: IGatewayPacket ): string[] {
    if ( GATEWAY_READY_PACKET !== packet.t || ! packet.d?.guilds || ! client.isReady() ) {
        return [];
    }

    return packet.d.guilds
        .map( ( guild ) => guild.id )
        .filter( ( guildId ) => ! client.guilds.cache.has( guildId ) );
}
