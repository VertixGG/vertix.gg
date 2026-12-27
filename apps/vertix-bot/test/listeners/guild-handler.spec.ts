import { jest } from "@jest/globals";

import { Client, GatewayIntentBits, Status } from "discord.js";

import { guildHandler } from "@vertix.gg/bot/src/listeners/guild-handler";
import { GuildManager } from "@vertix.gg/bot/src/managers/guild-manager";

import type { Guild } from "discord.js";

const SHARD_ID = 0,
    KNOWN_GUILD = "1550989820170604616",
    OTHER_GUILD = "1110248409761316944",
    BOT_USER = { id: "1550989820170604617", username: "bot", discriminator: "0", avatar: null };

type TPacket = { t: string; d: object };

/** The part of the client's websocket manager that a packet from the gateway goes through. */
type TWebSocketInternals = {
    status: Status;
    handlePacket( packet: TPacket, shard: { id: number; checkReady(): void } ): boolean;
};

const ready = ( ... guildIds: string[] ): TPacket => ( {
    t: "READY",
    d: {
        user: BOT_USER,
        application: { id: BOT_USER.id, flags: 0 },
        guilds: guildIds.map( ( id ) => ( { id, unavailable: true } ) )
    }
} );

const guildCreate = ( id: string ): TPacket => ( {
    t: "GUILD_CREATE",
    d: { id, name: `guild-${ id }`, unavailable: false, channels: [], roles: [], members: [], emojis: [], stickers: [] }
} );

/**
 * A real client with packets put through it the way its websocket manager does, since what is covered
 * here is what discord.js does with a second session - a stub would only repeat the assumption.
 */
function setup() {
    const client = new Client( { intents: [ GatewayIntentBits.Guilds ] } ),
        ws = client.ws as unknown as TWebSocketInternals,
        manager = {
            onJoin: jest.fn( async( _client: Client, _guild: Guild ) => {} ),
            onLeave: jest.fn( async( _client: Client, _guild: Guild ) => {} ),
            onMissingAfterReconnect: jest.fn( async( _client: Client, _guilds: Guild[] ) => {} )
        };

    jest.spyOn( GuildManager, "$", "get" ).mockReturnValue( manager as unknown as GuildManager );

    guildHandler( client );

    const receive = ( ... packets: TPacket[] ) => packets.forEach( ( packet ) => {
        client.emit( "raw", packet, SHARD_ID );
        ws.handlePacket( packet, { id: SHARD_ID, checkReady: () => {} } );
    } );

    const start = ( ... guildIds: string[] ) => {
        receive( ready( ... guildIds ), ... guildIds.map( guildCreate ) );
        ws.status = Status.Ready;
    };

    const joined = () => manager.onJoin.mock.calls.map( ( [ , guild ] ) => guild.name );

    return { manager, receive, start, joined };
}

describe( "VertixBot/Listeners/GuildHandler", () => {
    afterEach( () => {
        jest.restoreAllMocks();
    } );

    it( "should not read the guilds a process starts with as joins", () => {
        const { manager, start } = setup();

        start( KNOWN_GUILD, OTHER_GUILD );

        expect( manager.onJoin ).not.toHaveBeenCalled();
        expect( manager.onMissingAfterReconnect ).not.toHaveBeenCalled();
    } );

    it( "should handle a join while connected once", () => {
        const { receive, start, joined } = setup();

        start( KNOWN_GUILD );
        receive( guildCreate( OTHER_GUILD ) );

        expect( joined() ).toEqual( [ `guild-${ OTHER_GUILD }` ] );
    } );

    it( "should handle a guild joined while disconnected, once its data has arrived", () => {
        const { receive, start, joined } = setup();

        start( KNOWN_GUILD );
        receive( ready( KNOWN_GUILD, OTHER_GUILD ), guildCreate( KNOWN_GUILD ) );

        expect( joined() ).toEqual( [] );

        receive( guildCreate( OTHER_GUILD ) );

        expect( joined() ).toEqual( [ `guild-${ OTHER_GUILD }` ] );
    } );

    it( "should not handle the same join again on the next reconnect", () => {
        const { receive, start, joined } = setup(),
            session = [ ready( KNOWN_GUILD, OTHER_GUILD ), guildCreate( KNOWN_GUILD ), guildCreate( OTHER_GUILD ) ];

        start( KNOWN_GUILD );
        receive( ... session, ... session );

        expect( joined() ).toHaveLength( 1 );
    } );

    it( "should hand over a guild that removed the bot while disconnected", () => {
        const { manager, receive, start } = setup();

        start( KNOWN_GUILD, OTHER_GUILD );
        receive( ready( KNOWN_GUILD ), guildCreate( KNOWN_GUILD ) );

        expect( manager.onMissingAfterReconnect ).toHaveBeenCalledTimes( 1 );
        expect( manager.onMissingAfterReconnect.mock.calls[ 0 ][ 1 ].map( ( guild ) => guild.id ) ).toEqual( [ OTHER_GUILD ] );
        expect( manager.onJoin ).not.toHaveBeenCalled();
    } );
} );
