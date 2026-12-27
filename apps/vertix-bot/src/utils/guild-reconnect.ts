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
