import { jest } from "@jest/globals";

import { TestWithServiceLocatorMock } from "@vertix.gg/test-utils/src/test-with-service-locator-mock";

/**
 * Runs the real `editChannelPrivacyState()` and `log()` against a room whose current state is given,
 * with the discord edit either working or refused. Everything past the admin line in `log()` is cut off
 * by answering the master-channel lookup with nothing, as the access-log spec next door does.
 */
async function makePrivacy( current: { state: string; visibility: string }, editFails = false ) {
    await TestWithServiceLocatorMock.withUIServiceMock();

    const { DynamicChannelService } = await import( "@vertix.gg/bot/src/services/dynamic-channel-service" );
    const { ChannelModel } = await import( "@vertix.gg/data/src/models/channel/channel-model" );
    const { PermissionsManager } = await import( "@vertix.gg/bot/src/managers/permissions-manager" );
    const { UserMasterChannelDataModel } =
        await import( "@vertix.gg/data/src/models/data/user-master-channel-data-model" );

    jest.spyOn( ChannelModel.$, "getMasterByDynamicChannelId" ).mockResolvedValue( null as never );

    const editChannelAudiencePermissions = jest.fn( async() => {
        if ( editFails ) {
            throw new Error( "Missing Permissions" );
        }
    } );

    jest.spyOn( PermissionsManager, "$", "get" ).mockReturnValue( {
        ensureChannelBotConnectivityPermissions: async() => undefined,
        editChannelAudiencePermissions
    } as never );

    const setDataByDynamicChannel = jest.spyOn( UserMasterChannelDataModel.$, "setDataByDynamicChannel" )
        .mockResolvedValue( undefined as never );

    const prototype = DynamicChannelService.prototype as unknown as Record<string, Function>;

    const admin: string[] = [];

    const state = {
        editChannelPrivacyState: prototype.editChannelPrivacyState,
        editChannelState: prototype.editChannelState,
        editChannelVisibilityState: prototype.editChannelVisibilityState,
        log: prototype.log,
        getStateRoles: async() => [],
        getChannelState: async() => current.state,
        getChannelVisibilityState: async() => current.visibility,
        editPrimaryMessageDebounce: jest.fn(),
        logInChannelDebounce: async() => undefined,
        logger: {
            admin: ( _caller: unknown, message: string ) => void admin.push( message ),
            info: () => undefined,
            error: () => undefined
        }
    };

    const channel = {
        id: "830000000000000001",
        name: "a-room",
        guildId: "830000000000000002",
        guild: { id: "830000000000000002", name: "a-guild", memberCount: 4 }
    };

    const initiator = { member: { displayName: "Member" }, user: { id: "830000000000000003" } };

    return {
        admin,
        editChannelAudiencePermissions,
        setDataByDynamicChannel,
        pick: ( newState: string ) =>
            ( state.editChannelPrivacyState as Function ).call( state, initiator, channel, newState ) as Promise<boolean>
    };
}

describe( "VertixBot/Services/DynamicChannel/editChannelPrivacyState", () => {
    // The spies sit on singletons, so without this one test's calls are counted in the next.
    afterEach( () => jest.restoreAllMocks() );

    /**
     * Seen in production: a member picked "public" on a room that already was, and the admin line -
     * and the server's logs channel - said "failed due unknown error" though nothing had failed.
     */
    it( "should not call picking the current state a failure", async() => {
        const { admin, pick, editChannelAudiencePermissions, setDataByDynamicChannel } =
            await makePrivacy( { state: "public", visibility: "shown" } );

        expect( await pick( "public" ) ).toBe( true );

        expect( admin ).toHaveLength( 1 );
        expect( admin[ 0 ] ).toContain( "nothing changed" );
        expect( admin[ 0 ] ).not.toContain( "failed" );

        expect( editChannelAudiencePermissions ).not.toHaveBeenCalled();
        expect( setDataByDynamicChannel ).not.toHaveBeenCalled();
    } );

    // One line, not two: the privacy case used to fall through after logging and write a blank one.
    it( "should log a change once, without a blank line after it", async() => {
        const { admin, pick } = await makePrivacy( { state: "public", visibility: "shown" } );

        expect( await pick( "private" ) ).toBe( true );

        expect( admin ).toHaveLength( 1 );
        expect( admin[ 0 ] ).toContain( "private" );
    } );

    it( "should report a refused edit as failed and save nothing", async() => {
        const { admin, pick, setDataByDynamicChannel } =
            await makePrivacy( { state: "public", visibility: "shown" }, true );

        expect( await pick( "hidden" ) ).toBe( false );

        expect( admin ).toHaveLength( 1 );
        expect( admin[ 0 ] ).toContain( "failed" );
        expect( setDataByDynamicChannel ).not.toHaveBeenCalled();
    } );
} );
