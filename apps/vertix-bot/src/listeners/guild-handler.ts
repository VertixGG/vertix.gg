import { GuildManager } from "@vertix.gg/bot/src/managers/guild-manager";
import { getGuildIdsJoinedWhileAway, getGuildsMissingFromReady } from "@vertix.gg/bot/src/utils/guild-reconnect";

import type { IGatewayPacket } from "@vertix.gg/bot/src/utils/guild-reconnect";

import type { Client } from "discord.js";

export function guildHandler( client: Client ) {
    /** Joined while disconnected and listed by the new session, but their data has not arrived yet. */
    const joinedWhileAway = new Set<string>();

    client.on( "guildCreate", async( guild ) => {
        await GuildManager.$.onJoin( client, guild );
    } );

    client.on( "guildAvailable", async( guild ) => {
        if ( joinedWhileAway.delete( guild.id ) ) {
            await GuildManager.$.onJoin( client, guild );
        }
    } );

    client.on( "guildDelete", async( guild ) => {
        joinedWhileAway.delete( guild.id );

        await GuildManager.$.onLeave( client, guild );
    } );

    client.on( "raw", async( packet: IGatewayPacket, shardId: number ) => {
        getGuildIdsJoinedWhileAway( client, packet ).forEach( ( guildId ) => joinedWhileAway.add( guildId ) );

        const missing = getGuildsMissingFromReady( client, packet, shardId );

        // Checked here, as the first `READY` arrives before the services the manager needs exist.
        if ( missing.length ) {
            await GuildManager.$.onMissingAfterReconnect( client, missing );
        }
    } );
}
