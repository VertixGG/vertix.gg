import { jest } from "@jest/globals";

import { DiscordAPIError, RESTJSONErrorCodes } from "discord.js";

import { GuildManager } from "@vertix.gg/bot/src/managers/guild-manager";

import type { Client, Guild } from "discord.js";

const UNKNOWN_GUILD_STATUS = 404;

const unknownGuild = () => new DiscordAPIError(
    { code: RESTJSONErrorCodes.UnknownGuild, message: "Unknown Guild" },
    RESTJSONErrorCodes.UnknownGuild,
    UNKNOWN_GUILD_STATUS,
    "GET",
    "https://discord.com/api/v10/guilds/1",
    { body: undefined, files: undefined }
);

/** Stands on the prototype, since constructing the manager wants every service it is given. */
function setup( fetch: ( options: { guild: string; force: boolean } ) => Promise<unknown> ) {
    const guilds = [ { id: "1" }, { id: "2" } ] as unknown as Guild[],
        cache = new Map( guilds.map( ( guild ) => [ guild.id, guild ] ) ),
        fetchMock = jest.fn( fetch ),
        client = { guilds: { cache, fetch: fetchMock } } as unknown as Client,
        manager = Object.create( GuildManager.prototype ),
        onLeave = jest.fn( async( _client: Client, _guild: Guild ) => {} ),
        error = jest.fn();

    Object.defineProperty( manager, "logger", { value: { error } } );
    manager.onLeave = onLeave;

    return { manager: manager as GuildManager, client, guilds, cache, fetchMock, onLeave, error };
}

describe( "VertixBot/Managers/Guild", () => {
    describe( "onMissingAfterReconnect()", () => {
        it( "should handle the leave of a guild discord says does not exist", async() => {
            const { manager, client, guilds, cache, onLeave } = setup( async() => { throw unknownGuild(); } );

            await manager.onMissingAfterReconnect( client, [ guilds[ 0 ] ] );

            expect( onLeave ).toHaveBeenCalledTimes( 1 );
            expect( onLeave ).toHaveBeenCalledWith( client, guilds[ 0 ] );
            expect( [ ... cache.keys() ] ).toEqual( [ "2" ] );
        } );

        it( "should ask discord rather than the cache, which still holds the guild", async() => {
            const { manager, client, guilds, fetchMock } = setup( async() => ( {} ) );

            await manager.onMissingAfterReconnect( client, [ guilds[ 0 ] ] );

            expect( fetchMock ).toHaveBeenCalledWith( { guild: "1", force: true } );
        } );

        it( "should keep a guild discord still answers for", async() => {
            const { manager, client, guilds, cache, onLeave } = setup( async() => ( {} ) );

            await manager.onMissingAfterReconnect( client, guilds );

            expect( onLeave ).not.toHaveBeenCalled();
            expect( cache.size ).toBe( 2 );
        } );

        // Leaving deletes the guild's rows, so no answer must never be read as a removal.
        it( "should keep a guild discord could not be asked about, and go on to the next", async() => {
            const { manager, client, guilds, cache, onLeave, error } = setup( async( { guild } ) => {
                throw "1" === guild ? new Error( "getaddrinfo ENOTFOUND discord.com" ) : unknownGuild();
            } );

            await manager.onMissingAfterReconnect( client, guilds );

            expect( error ).toHaveBeenCalledTimes( 1 );
            expect( onLeave ).toHaveBeenCalledTimes( 1 );
            expect( onLeave ).toHaveBeenCalledWith( client, guilds[ 1 ] );
            expect( [ ... cache.keys() ] ).toEqual( [ "1" ] );
        } );
    } );
} );
