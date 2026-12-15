import { jest } from "@jest/globals";

import { TestWithServiceLocatorMock } from "@vertix.gg/test-utils/src/test-with-service-locator-mock";

const CHANNEL_ID = "830000000000000042",
    GUILD_ID = "830000000000000001",
    OWNER_ID = "830000000000000007";

/**
 * Stands up only what `createPrimaryMessage` reaches for, the way the log buffer spec next door
 * does. What is recorded is the one thing that matters: whether the message was sent.
 */
async function makeService( { channelStillExists }: { channelStillExists: boolean } ) {
    await TestWithServiceLocatorMock.withUIServiceMock();

    const { DynamicChannelService } = await import( "@vertix.gg/bot/src/services/dynamic-channel-service" );

    const { ChannelModel } = await import( "@vertix.gg/data/src/models/channel/channel-model" );

    jest.spyOn( ChannelModel.$, "getByChannelId" ).mockResolvedValue( null as never );

    const sent: unknown[] = [];

    const service = Object.create( DynamicChannelService.prototype ) as InstanceType<typeof DynamicChannelService>;

    Object.assign( service, {
        logger: { log: () => {}, error: () => {} },
        getMemberRoleIds: async() => [],
        services: {
            uiVersioningAdapterService: {
                get: async() => ( {
                    send: async( ... args: unknown[] ) => {
                        sent.push( args );
                    }
                } )
            }
        }
    } );

    const channel = {
        id: CHANNEL_ID,
        guild: {
            id: GUILD_ID,
            channels: {
                cache: new Map( channelStillExists ? [ [ CHANNEL_ID, {} ] ] : [] )
            }
        }
    };

    return { service, channel, sent };
}

const DYNAMIC_CHANNEL_DB = { userOwnerId: OWNER_ID, ownerChannelId: "830000000000000002" };

describe( "VertixBot/Services/DynamicChannel/createPrimaryMessage", () => {

    it( "should send the primary message to a channel that is still there", async() => {
        const { service, channel, sent } = await makeService( { channelStillExists: true } );

        await service.createPrimaryMessage( channel as never, DYNAMIC_CHANNEL_DB as never );

        expect( sent ).toHaveLength( 1 );
    } );

    /**
     * The regression this exists for: everything before the send is awaited, and a member who joins
     * a generator and leaves again straight away has their room created and deleted inside that
     * window. Posting into it then answers `Unknown Channel`, which was logged as a fault and read
     * like one, for a member who did nothing wrong.
     */
    it( "should not send to a channel that is already gone", async() => {
        const { service, channel, sent } = await makeService( { channelStillExists: false } );

        await expect(
            service.createPrimaryMessage( channel as never, DYNAMIC_CHANNEL_DB as never )
        ).resolves.toBeUndefined();

        expect( sent ).toEqual( [] );
    } );
} );

const ROOM_DB_ID = "6b20c432a18d738e4eb63ad6",
    PRIMARY_MESSAGE_ID = "830000000000000099";

/**
 * Stands up only what `savePrimaryMessage` reaches for. What is recorded is every data write, by
 * key, and every read of the room's row with whether it was allowed to come from the cache.
 */
async function makeSaveService( { roomRowExists }: { roomRowExists: boolean } ) {
    await TestWithServiceLocatorMock.withUIServiceMock();

    const { DynamicChannelService } = await import( "@vertix.gg/bot/src/services/dynamic-channel-service" );

    const { ChannelModel } = await import( "@vertix.gg/data/src/models/channel/channel-model" );

    const reads: { id: string | null; cache: boolean | undefined }[] = [],
        writes: { where: unknown; key: string; value: unknown }[] = [],
        versions: string[] = [];

    jest.spyOn( ChannelModel.$, "getById" ).mockImplementation( async( id, cache ) => {
        reads.push( { id, cache } );

        return ( roomRowExists ? { id } : null ) as never;
    } );

    jest.spyOn( ChannelModel.$, "getModelByVersion" ).mockImplementation( ( version ) => {
        versions.push( version );

        return {
            create: async( args: unknown, keys: { key: string }, value: unknown ) => {
                writes.push( { where: args, key: keys.key, value } );

                return null;
            }
        } as never;
    } );

    const logged: string[] = [];

    const service = Object.create( DynamicChannelService.prototype ) as InstanceType<typeof DynamicChannelService>;

    Object.assign( service, {
        logger: {
            log: ( _caller: unknown, message: string ) => logged.push( message ),
            error: () => {
                throw new Error( "savePrimaryMessage must not log an error" );
            }
        }
    } );

    return { service, reads, writes, versions, logged };
}

const ROOM_DB = {
    id: ROOM_DB_ID,
    guildId: GUILD_ID,
    channelId: CHANNEL_ID,
    version: "0.0.0.3"
};

const PRIMARY_MESSAGE = { id: PRIMARY_MESSAGE_ID, channelId: CHANNEL_ID };

describe( "VertixBot/Services/DynamicChannel/savePrimaryMessage", () => {

    it( "should file the primary message under a room that is still there", async() => {
        const { service, writes, versions } = await makeSaveService( { roomRowExists: true } );

        await service.savePrimaryMessage( ROOM_DB as never, PRIMARY_MESSAGE as never );

        expect( versions ).toEqual( [ "0.0.0.3" ] );

        expect( writes ).toEqual( [
            { where: { where: { id: ROOM_DB_ID } }, key: "primaryMessageId", value: PRIMARY_MESSAGE_ID },
            { where: { where: { id: ROOM_DB_ID } }, key: "primaryMessageChannelId", value: CHANNEL_ID }
        ] );
    } );

    /**
     * The regression this exists for. `ChannelService.delete()` removes the room's row before its
     * discord channel, so the post goes through - the channel is still there - while the room is
     * not. Writing then was refused as `Owner not found`, once per key, logged as a fault. The row
     * has to be the thing checked: the channel still answers, which is why the send succeeded.
     */
    it( "should save nothing, and log no error, for a room whose row is gone", async() => {
        const { service, writes, logged } = await makeSaveService( { roomRowExists: false } );

        await service.savePrimaryMessage( ROOM_DB as never, PRIMARY_MESSAGE as never );

        expect( writes ).toEqual( [] );

        expect( logged ).toEqual( [
            `Guild id: '${ GUILD_ID }', channel id: '${ CHANNEL_ID }' - Channel is gone, not saving its primary message`
        ] );
    } );

    /**
     * `ChannelService.delete()` clears the cached row by its channel id, and a read by row id is
     * filed under the row id - so a cached read can still answer with a room that is gone.
     */
    it( "should read the room's row past the cache", async() => {
        const { service, reads } = await makeSaveService( { roomRowExists: true } );

        await service.savePrimaryMessage( ROOM_DB as never, PRIMARY_MESSAGE as never );

        expect( reads ).toEqual( [ { id: ROOM_DB_ID, cache: false } ] );
    } );
} );
