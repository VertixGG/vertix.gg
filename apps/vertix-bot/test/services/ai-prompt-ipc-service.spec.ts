import { jest } from "@jest/globals";

import { TestWithServiceLocatorMock } from "@vertix.gg/test-utils/src/test-with-service-locator-mock";

const GUILD_ID = "1509137763872804944",
    CHANNEL_ID = "1548413442757632091",
    USER_ID = "1074334019698835547";

async function makePromptRouter() {
    await TestWithServiceLocatorMock.withUIServiceMock();

    const asked: string[] = [];

    const { AIChannelPromptModel } = await import( "@vertix.gg/data/src/models/ai-channel-prompt-model" );
    const { AIPromptIPCService } = await import( "@vertix.gg/bot/src/services/ai-prompt-ipc-service" );

    const asInstance = <T>( fake: object ): T => fake as T;

    jest.spyOn( AIChannelPromptModel, "$", "get" ).mockReturnValue( asInstance( {
        get: async() => {
            asked.push( "prompt:get" );

            return "Be brief.";
        },
        isJoinGreetingEnabled: async() => false
    } ) );

    const service = Object.create( AIPromptIPCService.prototype ) as InstanceType<typeof AIPromptIPCService>;

    Object.assign( service, {
        logger: { log: () => undefined, warn: () => undefined, error: () => undefined, debug: () => undefined },
        client: {
            channels: {
                fetch: async() => {
                    asked.push( "client:channel" );

                    return {
                        id: CHANNEL_ID,
                        name: "verify",
                        guildId: GUILD_ID,
                        isTextBased: () => true,
                        isDMBased: () => false
                    };
                }
            }
        }
    } );

    const read = () => service[ "handleIPCRequest" ]( {
        requestId: "request-1",
        payload: {
            action: "ai_get_channel_prompt",
            caller: { guildId: GUILD_ID, channelId: CHANNEL_ID, userId: USER_ID }
        }
    } as Parameters<typeof service[ "handleIPCRequest" ]>[ 0 ] );

    return { asked, read };
}

/**
 * Same split as the captcha: every shard process subscribes, the AI client that resolves the
 * channel logs in on shard 0 only, and the first answer wins.
 */
describe( "VertixBot/Services/AIPromptIPC", () => {
    afterEach( () => {
        jest.restoreAllMocks();

        delete process.env.SHARD_COUNT;
        delete process.env.SHARD_IDS;
    } );

    it( "should read the prompt on the process holding the AI client", async() => {
        // Arrange.
        process.env.SHARD_COUNT = "2";
        process.env.SHARD_IDS = "0";

        const { asked, read } = await makePromptRouter();

        // Act.
        const answer = await read();

        // Assert.
        expect( answer ).toEqual( { channelId: CHANNEL_ID, channelName: "verify", prompt: "Be brief.", onMemberJoin: false } );
        expect( asked ).toEqual( [ "client:channel", "prompt:get" ] );
    } );

    it( "should leave the request to the process holding the AI client", async() => {
        // Arrange.
        process.env.SHARD_COUNT = "2";
        process.env.SHARD_IDS = "1";

        const { IPC_NO_RESPONSE } = await import( "@vertix.gg/base/src/modules/ipc/ipc-service" );

        const { asked, read } = await makePromptRouter();

        // Act.
        const answer = await read();

        // Assert.
        expect( answer ).toBe( IPC_NO_RESPONSE );
        expect( asked ).toEqual( [] );
    } );
} );
