import { jest } from "@jest/globals";

import { ServiceLocator } from "@vertix.gg/base/src/modules/service/service-locator";

import { TestWithServiceLocatorMock } from "@vertix.gg/test-utils/src/test-with-service-locator-mock";

import { GuildDataManager } from "@vertix.gg/data/src/managers/guild-data-manager";
import { ChannelModel } from "@vertix.gg/data/src/models/channel/channel-model";

import { EmojiManager } from "@vertix.gg/bot/src/managers/emoji-manager";

import { getBoundHandler } from "@vertix.gg/bot/test/__test_utils__/bound-handler";

import type { UIComponentBase } from "@vertix.gg/gui/src/bases/ui-component-base";
import type { UIService } from "@vertix.gg/gui/src/ui-service";

import type {
    DynamicChannelClearChatAdapter as TDynamicChannelClearChatAdapter
} from "@vertix.gg/bot/src/ui/v3/dynamic-channel/clear-chat/dynamic-channel-clear-chat-adapter";

import type {
    DynamicChannelClearChatComponent as TDynamicChannelClearChatComponent
} from "@vertix.gg/bot/src/ui/v3/dynamic-channel/clear-chat/dynamic-channel-clear-chat-component";

// Imported once the ui service is there to answer: the adapter's elements reach for it as they load.
let DynamicChannelClearChatAdapter: typeof TDynamicChannelClearChatAdapter,
    DynamicChannelClearChatComponent: typeof TDynamicChannelClearChatComponent;

type ClearResult = { code: "success"; deletedCount: number } | { code: "nothing-to-delete" } | undefined;

// Restored one by one: restoring every mock would also put back the real service locator, and the
// ui service the component is built against lives in the mocked one.
const spies: Array<{ mockRestore: () => void }> = [];

/** The channel service, as far as a press on the button reaches into it. */
function mockClearChat( result: ClearResult ) {
    const locate = ServiceLocator.$.get.bind( ServiceLocator.$ ),
        clearChat = jest.fn<() => Promise<ClearResult>>().mockResolvedValue( result );

    spies.push( jest.spyOn( ServiceLocator.$, "get" ).mockImplementation( ( ( name: string ) =>
        "VertixBot/Services/DynamicChannel" === name ? { clearChat } : locate( name )
    ) as typeof ServiceLocator.$.get ) );

    return clearChat;
}

/** The language the server chose, or `null` for one that never chose. */
function mockGuildLanguage( language: string | null ) {
    spies.push( jest.spyOn( GuildDataManager.$, "getData" ).mockResolvedValue(
        ( language ? { values: [ language ] } : null ) as never
    ) );
}

/** The ui service the component is built against, as far as the notice's wording reaches into it. */
function getUIService() {
    return ServiceLocator.$.get<UIService>( "VertixGUI/UIService" );
}

/** The adapter's own component, switched and built by the handler the way the adapter leaves it. */
async function createContext() {
    const component = new ( DynamicChannelClearChatComponent as unknown as new() => UIComponentBase )();

    await component.waitUntilInitialized();

    return {
        getComponent: () => component,
        updateInteractionDefer: jest.fn<( interaction: object ) => Promise<void>>().mockResolvedValue( undefined ),
        triggerTransition: jest.fn<( name: string, interaction: object, args?: object ) => Promise<void>>()
            .mockResolvedValue( undefined )
    };
}

/** A press on the button inside a room whose owner the guild knows by name. */
function createPress() {
    const send = jest.fn<( message: { embeds: Array<{ title?: string; description?: string }> } ) => Promise<void>>()
        .mockResolvedValue( undefined );

    return {
        user: { id: "owner-id" },
        channel: {
            id: "room-id",
            guildId: "guild-id",
            guild: {
                members: {
                    cache: new Map( [ [ "owner-id", { displayName: "Dana" } ] ] )
                }
            },
            messages: {
                fetch: jest.fn<() => Promise<Map<string, never>>>().mockResolvedValue( new Map<string, never>() )
            },
            send
        }
    };
}

describe( "VertixBot/UI-V3/DynamicChannelClearChatAdapter", () => {
    beforeAll( async() => {
        await TestWithServiceLocatorMock.withUIServiceMock();

        ( { DynamicChannelClearChatAdapter } = await import(
            "@vertix.gg/bot/src/ui/v3/dynamic-channel/clear-chat/dynamic-channel-clear-chat-adapter"
        ) );

        ( { DynamicChannelClearChatComponent } = await import(
            "@vertix.gg/bot/src/ui/v3/dynamic-channel/clear-chat/dynamic-channel-clear-chat-component"
        ) );
    } );

    beforeEach( () => {
        // The broom on the button and in the notice's title is an application emoji, read off the
        // client - there is none here, and which emoji it is says nothing about the notice.
        spies.push( jest.spyOn( EmojiManager, "$", "get" ).mockReturnValue(
            { getMarkdown: () => "🧹" } as unknown as EmojiManager
        ) );

        // A server that never chose a language, in a room whose generator is known.
        mockGuildLanguage( null );

        spies.push( jest.spyOn( ChannelModel.$, "getMasterByDynamicChannelId" )
            .mockResolvedValue( { channelId: "generator-id" } as never ) );
    } );

    afterEach( () => {
        spies.splice( 0 ).forEach( ( spy ) => spy.mockRestore() );
    } );

    /**
     * The chat was cleared and then nothing was said about it: the notice was built, built again
     * with no args, and the second build threw on the name it no longer had.
     */
    it( "should leave a notice in the room saying who cleared it and how much went", async() => {
        // Arrange.
        mockClearChat( { code: "success", deletedCount: 19 } );

        const context = await createContext(),
            press = createPress(),
            onPress = getBoundHandler<typeof context, typeof press>(
                DynamicChannelClearChatAdapter,
                "VertixBot/UI-V3/DynamicChannelClearChatButton"
            );

        // Act.
        await onPress( context, press );

        // Assert.
        expect( context.updateInteractionDefer ).toHaveBeenCalledWith( press );
        expect( press.channel.send ).toHaveBeenCalledTimes( 1 );

        const [ notice ] = press.channel.send.mock.calls[ 0 ][ 0 ].embeds;

        expect( notice.title ).toContain( "Dana" );
        expect( notice.description ).toContain( "19" );

        expect( context.triggerTransition ).toHaveBeenCalledWith( "ClearSuccess", press, {
            ownerDisplayName: "Dana",
            totalMessages: 19
        } );
    } );

    /**
     * The notice was built on the component alone, which skips what the adapter's `build()` adds,
     * so it went out in default English whatever language the server had chosen.
     */
    it( "should word the notice in the server's language", async() => {
        // Arrange.
        mockClearChat( { code: "success", deletedCount: 3 } );
        mockGuildLanguage( "de" );

        // With none registered, the service hands out a fresh null manager on every call - so one is
        // pinned, to watch which language the notice asks it for.
        const languageManager = getUIService().getUILanguageManager(),
            translate = jest.spyOn( languageManager, "getEmbedTranslatedContent" );

        spies.push( translate );
        spies.push( jest.spyOn( getUIService(), "getUILanguageManager" ).mockReturnValue( languageManager ) );

        const context = await createContext(),
            press = createPress(),
            onPress = getBoundHandler<typeof context, typeof press>(
                DynamicChannelClearChatAdapter,
                "VertixBot/UI-V3/DynamicChannelClearChatButton"
            );

        // Act.
        await onPress( context, press );

        // Assert.
        expect( press.channel.send ).toHaveBeenCalledTimes( 1 );
        expect( translate.mock.calls.map( ( call ) => call[ 1 ] ) ).toContain( "de" );
    } );

    // What the server wrote over the notice in the editor is filed under the full state name and the
    // room's generator; the notice has to ask for exactly that, or the override is never found.
    it( "should word the notice the way the server rewrote it in the editor", async() => {
        // Arrange.
        mockClearChat( { code: "success", deletedCount: 3 } );

        const getComponentCustomization = jest.fn( async( _guildId: string, target: { state: string | null } ) =>
            "VertixBot/UI-V3/DynamicChannelClearChatFlow/States/Success" === target.state
                ? { embedOverrides: { title: "تم مسح الدردشة" }, elementOverrides: {}, modalOverrides: {}, variables: {} }
                : null
        );

        spies.push( jest.spyOn( getUIService(), "getCustomizationProvider" )
            .mockReturnValue( { getComponentCustomization } as never ) );

        const context = await createContext(),
            press = createPress(),
            onPress = getBoundHandler<typeof context, typeof press>(
                DynamicChannelClearChatAdapter,
                "VertixBot/UI-V3/DynamicChannelClearChatButton"
            );

        // Act.
        await onPress( context, press );

        // Assert.
        expect( getComponentCustomization ).toHaveBeenCalledWith( "guild-id", {
            component: "VertixBot/UI-V3/DynamicChannelClearChatComponent",
            state: "VertixBot/UI-V3/DynamicChannelClearChatFlow/States/Success",
            language: "en",
            masterChannelId: "generator-id"
        } );

        const [ notice ] = press.channel.send.mock.calls[ 0 ][ 0 ].embeds;

        expect( notice.title ).toBe( "تم مسح الدردشة" );
    } );

    it( "should say there was nothing to clear without posting in the room", async() => {
        // Arrange.
        mockClearChat( { code: "nothing-to-delete" } );

        const context = await createContext(),
            press = createPress(),
            onPress = getBoundHandler<typeof context, typeof press>(
                DynamicChannelClearChatAdapter,
                "VertixBot/UI-V3/DynamicChannelClearChatButton"
            );

        // Act.
        await onPress( context, press );

        // Assert.
        expect( press.channel.send ).not.toHaveBeenCalled();
        expect( context.triggerTransition ).toHaveBeenCalledWith( "ClearNothing", press );
    } );

    it( "should answer with the error notice when the clear did not go through", async() => {
        // Arrange.
        mockClearChat( undefined );

        const context = await createContext(),
            press = createPress(),
            onPress = getBoundHandler<typeof context, typeof press>(
                DynamicChannelClearChatAdapter,
                "VertixBot/UI-V3/DynamicChannelClearChatButton"
            );

        // Act.
        await onPress( context, press );

        // Assert.
        expect( press.channel.send ).not.toHaveBeenCalled();
        expect( context.triggerTransition ).toHaveBeenCalledWith( "ClearError", press );
    } );
} );
