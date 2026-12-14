import { jest } from "@jest/globals";

import { TestWithServiceLocatorMock } from "@vertix.gg/test-utils/src/test-with-service-locator-mock";

const CHANNEL_ID = "1548413442757632091",
    USER_ID = "1074334019698835547",
    ROLE_ID = "400000000000000001";

const ANSWER = "walnut";

/**
 * Stands the service up with a pending challenge for `ANSWER`, a prompt that names `ROLE_ID`, and
 * an AI client that can reach a member - and records every read, write and grant it makes.
 *
 * What is recorded is the point: a shard that answers for a process it is not has to be caught
 * before it touches the challenge, not merely before it throws.
 */
async function makeCaptchaRouter() {
    await TestWithServiceLocatorMock.withUIServiceMock();

    const asked: string[] = [];

    const { AICaptchaChallengeModel } = await import( "@vertix.gg/data/src/models/ai-captcha-challenge-model" );
    const { AIChannelPromptModel } = await import( "@vertix.gg/data/src/models/ai-channel-prompt-model" );
    const { AICaptchaIPCService } = await import( "@vertix.gg/bot/src/services/ai-captcha-ipc-service" );

    const asInstance = <T>( fake: object ): T => fake as T;

    jest.spyOn( AICaptchaChallengeModel, "$", "get" ).mockReturnValue( asInstance( {
        get: async() => {
            asked.push( "challenge:get" );

            return { answer: ANSWER, attempts: 0, expiresAt: new Date( Date.now() + 60000 ) };
        },
        clear: async() => {
            asked.push( "challenge:clear" );
        },
        countAttempt: async() => {
            asked.push( "challenge:count" );

            return 1;
        }
    } ) );

    jest.spyOn( AIChannelPromptModel, "$", "get" ).mockReturnValue( asInstance( {
        get: async() => `Whoever passes the image gets <@&${ ROLE_ID }>.`
    } ) );

    const member = {
        roles: {
            cache: new Map<string, unknown>(),
            add: async( roleId: string ) => {
                asked.push( `role:add:${ roleId }` );
            }
        }
    };

    const channel = {
        guildId: "1509137763872804944",
        isTextBased: () => true,
        isDMBased: () => false,
        guild: { members: { fetch: async() => member } }
    };

    const service = Object.create( AICaptchaIPCService.prototype ) as InstanceType<typeof AICaptchaIPCService>;

    Object.assign( service, {
        logger: {
            log: () => undefined,
            warn: () => undefined,
            error: () => undefined,
            debug: () => undefined,
            admin: () => undefined
        },
        client: {
            channels: {
                fetch: async() => {
                    asked.push( "client:channel" );

                    return channel;
                }
            }
        }
    } );

    type Request = Parameters<typeof service[ "handleIPCRequest" ]>[ 0 ];

    const verify = ( answer: string ) => service[ "handleIPCRequest" ]( {
        requestId: "request-1",
        payload: {
            action: "captcha_verify_answer",
            channelId: CHANNEL_ID,
            userId: USER_ID,
            answer,
            grantRoleId: ROLE_ID
        }
    } as Request );

    const send = () => service[ "handleIPCRequest" ]( {
        requestId: "request-2",
        payload: { action: "captcha_send_challenge", channelId: CHANNEL_ID, userId: USER_ID }
    } as Request );

    return { asked, verify, send };
}

/**
 * Every shard process subscribes to the captcha channel, but the AI client - the one that posts the
 * image and hands over the role - logs in on shard 0 only. Whichever process answers first wins, so
 * the one without it has to say nothing at all; answering "not authenticated" won the race and left
 * members who had typed the right word without their role.
 */
describe( "VertixBot/Services/AICaptchaIPC", () => {
    afterEach( () => {
        jest.restoreAllMocks();

        delete process.env.SHARD_COUNT;
        delete process.env.SHARD_IDS;
    } );

    it( "should grant the role on the process holding the AI client", async() => {
        // Arrange.
        process.env.SHARD_COUNT = "2";
        process.env.SHARD_IDS = "0";

        const { asked, verify } = await makeCaptchaRouter();

        // Act.
        const answer = await verify( ` ${ ANSWER.toUpperCase() } ` );

        // Assert.
        expect( answer ).toMatchObject( { verdict: "correct", grant: "granted", grantedRoleId: ROLE_ID } );
        expect( asked ).toEqual( [ "challenge:get", "challenge:clear", "client:channel", `role:add:${ ROLE_ID }` ] );
    } );

    it( "should leave a verify to the process holding the AI client, without touching the challenge", async() => {
        // Arrange - the second production shard, which never logs the AI client in.
        process.env.SHARD_COUNT = "2";
        process.env.SHARD_IDS = "1";

        const { IPC_NO_RESPONSE } = await import( "@vertix.gg/base/src/modules/ipc/ipc-service" );

        const { asked, verify } = await makeCaptchaRouter();

        // Act.
        const answer = await verify( ANSWER );

        // Assert - nothing read, nothing cleared: a challenge consumed here is one shard 0 then
        // answers as "none", and a wrong answer counted here is an attempt counted twice.
        expect( answer ).toBe( IPC_NO_RESPONSE );
        expect( asked ).toEqual( [] );
    } );

    it( "should leave posting a challenge to the process holding the AI client", async() => {
        // Arrange.
        process.env.SHARD_COUNT = "2";
        process.env.SHARD_IDS = "1";

        const { IPC_NO_RESPONSE } = await import( "@vertix.gg/base/src/modules/ipc/ipc-service" );

        const { asked, send } = await makeCaptchaRouter();

        // Act.
        const answer = await send();

        // Assert.
        expect( answer ).toBe( IPC_NO_RESPONSE );
        expect( asked ).toEqual( [] );
    } );

    it( "should answer unsharded, where one process holds everything", async() => {
        // Arrange.
        const { asked, verify } = await makeCaptchaRouter();

        // Act.
        const answer = await verify( "anchor" );

        // Assert.
        expect( answer ).toMatchObject( { verdict: "incorrect", attemptsUsed: 1, grant: "not-requested" } );
        expect( asked ).toEqual( [ "challenge:get", "challenge:count" ] );
    } );
} );
