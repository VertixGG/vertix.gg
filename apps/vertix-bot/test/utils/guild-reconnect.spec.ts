import { getGuildsMissingFromReady } from "@vertix.gg/bot/src/utils/guild-reconnect";

import type { Client } from "discord.js";

const makeClient = ( guilds: { id: string; shardId: number }[] ) => ( {
    guilds: { cache: new Map( guilds.map( ( guild ) => [ guild.id, guild ] ) ) }
} as unknown as Client );

const ready = ( ... guildIds: string[] ) => ( { t: "READY", d: { guilds: guildIds.map( ( id ) => ( { id } ) ) } } );

describe( "VertixBot/Utils/GuildReconnect/getGuildsMissingFromReady", () => {
    it( "should answer with a cached guild the new session does not list", () => {
        const client = makeClient( [ { id: "1", shardId: 1 }, { id: "2", shardId: 1 } ] );

        expect( getGuildsMissingFromReady( client, ready( "1" ), 1 ).map( ( guild ) => guild.id ) ).toEqual( [ "2" ] );
    } );

    it( "should answer with nothing when every cached guild is listed", () => {
        const client = makeClient( [ { id: "1", shardId: 1 } ] );

        expect( getGuildsMissingFromReady( client, ready( "1", "3" ), 1 ) ).toEqual( [] );
    } );

    it( "should answer with nothing on the first session, when the cache is empty", () => {
        expect( getGuildsMissingFromReady( makeClient( [] ), ready( "1" ), 1 ) ).toEqual( [] );
    } );

    // Each shard's `READY` lists only its own guilds, so the others are absent from it as a matter of course.
    it( "should leave another shard's guilds alone", () => {
        const client = makeClient( [ { id: "1", shardId: 0 }, { id: "2", shardId: 1 } ] );

        expect( getGuildsMissingFromReady( client, ready( "2" ), 1 ) ).toEqual( [] );
    } );

    // A resumed session replays what was missed, `GUILD_DELETE` included, and lists no guilds.
    it( "should read nothing into any other packet", () => {
        const client = makeClient( [ { id: "1", shardId: 1 } ] );

        expect( getGuildsMissingFromReady( client, { t: "RESUMED", d: {} }, 1 ) ).toEqual( [] );
        expect( getGuildsMissingFromReady( client, { t: null, d: null }, 1 ) ).toEqual( [] );
    } );
} );
