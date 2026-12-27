import { GuildManager } from "@vertix.gg/bot/src/managers/guild-manager";
import { getGuildsMissingFromReady } from "@vertix.gg/bot/src/utils/guild-reconnect";

import type { IGatewayPacket } from "@vertix.gg/bot/src/utils/guild-reconnect";

import type { Client } from "discord.js";

export function guildHandler( client: Client ) {
    client.on( "guildCreate", async( guild ) => {
        await GuildManager.$.onJoin( client, guild );
    } );

    client.on( "guildDelete", async( guild ) => {
        await GuildManager.$.onLeave( client, guild );
    } );

    client.on( "raw", async( packet: IGatewayPacket, shardId: number ) => {
        const missing = getGuildsMissingFromReady( client, packet, shardId );

        // Checked here, as the first `READY` arrives before the services the manager needs exist.
        if ( missing.length ) {
            await GuildManager.$.onMissingAfterReconnect( client, missing );
        }
    } );
}
