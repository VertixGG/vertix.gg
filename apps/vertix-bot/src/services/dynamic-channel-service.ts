import crypto from "node:crypto";

import { getNaming } from "@vertix.gg/data/src/config/naming";
import "@vertix.gg/prisma/bot-client";

import { VERSION_UI_V2, VERSION_UI_V3 } from "@vertix.gg/definitions/src/version";

import {
    BITRATE_INHERIT_VALUE,
    bitrateToKilobits,
    clampBitrate
} from "@vertix.gg/definitions/src/bitrate-definitions";

import { ConfigManager } from "@vertix.gg/data/src/managers/config-manager";
import { ChannelModel } from "@vertix.gg/data/src/models/channel/channel-model";
import { UserMasterChannelDataModel } from "@vertix.gg/data/src/models/data/user-master-channel-data-model";

import { isDebugEnabled } from "@vertix.gg/utils/src/environment";
import { splitTemplate } from "@vertix.gg/utils/src/button-rows";

import { gToken } from "@vertix.gg/base/src/discord/login";

import { GuildDataManager } from "@vertix.gg/data/src/managers/guild-data-manager";

import { MasterChannelDataManager } from "@vertix.gg/data/src/managers/master-channel-data-manager";

import { UserModel } from "@vertix.gg/data/src/models/user-model";

import { Debugger } from "@vertix.gg/base/src/modules/debugger";
import { EventBus } from "@vertix.gg/base/src/modules/event-bus/event-bus";
import { ServiceLocator } from "@vertix.gg/base/src/modules/service/service-locator";
import { ServiceWithDependenciesBase } from "@vertix.gg/base/src/modules/service/service-with-dependencies-base";

import pc from "picocolors";

import fetch from "cross-fetch";

import { Routes } from "discord-api-types/v10";

import { ChannelType, EmbedBuilder, OverwriteType, PermissionsBitField, RESTJSONErrorCodes } from "discord.js";

import { varsHasIndexPlaceholder, varsIndexAsAlpha, varsIndexAsRoman, varsReplaceTokens } from "@vertix.gg/base/src/utils/vars-utils";

import {
    VAR_DYNAMIC_CHANNEL_GAME,
    VAR_DYNAMIC_CHANNEL_INDEX,
    VAR_DYNAMIC_CHANNEL_GUILD_ID,
    VAR_DYNAMIC_CHANNEL_INDEX_ALPHA,
    VAR_DYNAMIC_CHANNEL_INDEX_ROMAN,
    VAR_DYNAMIC_CHANNEL_USER_USERNAME,
    VAR_DYNAMIC_CHANNEL_ROLE_HIGHEST,
    VAR_DYNAMIC_CHANNEL_ROLE_HOIST,
    VAR_DYNAMIC_CHANNEL_STATE,
    VAR_DYNAMIC_CHANNEL_USER
} from "@vertix.gg/definitions/src/dynamic-channel-vars-definitions";

import { GuildCustomizationManager } from "@vertix.gg/data/src/managers/guild-customization-manager";

import { DEFAULT_CUSTOMIZATION_GUILD_ID } from "@vertix.gg/definitions/src/ui-customization-definitions";

import { DynamicChannelClaimManager } from "@vertix.gg/bot/src/managers/dynamic-channel-claim-manager";

import { VoiceRoleManager } from "@vertix.gg/bot/src/managers/voice-role-manager";

import { VERTIX_DEFAULT_COLOR_BRAND } from "@vertix.gg/bot/src/definitions/app";

import {
    DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS,
    DynamicClearChatResultCode,
    DynamicEditChannelNameInternalResultCode,
    DynamicEditChannelNameResultCode,
    DynamicEditChannelStateResultCode,
    DynamicResetChannelResultCode
} from "@vertix.gg/bot/src/definitions/dynamic-channel";

import {
    DEFAULT_MASTER_CHANNEL_CREATE_BOT_PERMISSIONS,
    DEFAULT_MASTER_CHANNEL_STAFF_ROLES_PERMISSIONS,
    DEFAULT_MASTER_OWNER_DYNAMIC_CHANNEL_PERMISSIONS,
    DYNAMIC_CHANNEL_CHAT_PERMISSIONS,
    DYNAMIC_CHANNEL_PRESENCE_PERMISSIONS
} from "@vertix.gg/bot/src/definitions/master-channel";

import { DynamicChannelVoteManager } from "@vertix.gg/bot/src/managers/dynamic-channel-vote-manager";
import { DynamicChannelKnockManager } from "@vertix.gg/bot/src/managers/dynamic-channel-knock-manager";

import { PermissionsManager } from "@vertix.gg/bot/src/managers/permissions-manager";

import { DynamicChannelPrimaryMessageElementsGroup } from "@vertix.gg/bot/src/ui/v3/dynamic-channel/primary-message/dynamic-channel-primary-message-elements-group";

import { guildGetMemberDisplayName } from "@vertix.gg/bot/src/utils/guild";

import type { ChannelExtended } from "@vertix.gg/data/src/models/channel/channel-client-extend";

import type { MasterChannelUserDataInterface } from "@vertix.gg/data/src/interfaces/master-channel-user-config";

import type { Snowflake } from "discord-api-types/v10";

import type {
    ChannelPrivacyState,
    ChannelState,
    ChannelVisibilityState
} from "@vertix.gg/definitions/src/dynamic-channel-definitions";

import type {
    TDynamicChannelConfiguration,
    ActStatus,
    AddStatus,
    EditStatus,
    IDynamicChannelCreateArgs,
    IDynamicClearChatResult,
    IDynamicEditChannelNameInternalResult,
    IDynamicEditChannelNameResult,
    IDynamicEditChannelStateResult,
    IDynamicResetChannelResult,
    RemoveStatus
} from "@vertix.gg/bot/src/definitions/dynamic-channel";

import type { UIAdapterVersioningService } from "@vertix.gg/gui/src/ui-adapter-versioning-service";
import type { UIArgs, UIMessageOptions } from "@vertix.gg/gui/src/bases/ui-definitions";
import type { UIAdapterReplyContext } from "@vertix.gg/gui/src/bases/ui-interaction-interfaces";

import type {
    APIPartialChannel,
    Client,
    CommandInteraction,
    DiscordAPIError,
    Guild,
    GuildChannel,
    GuildMember,
    Interaction,
    Message,
    MessageComponentInteraction,
    ModalSubmitInteraction,
    OverwriteResolvable,
    PermissionOverwriteOptions,
    RESTRateLimit,
    TextChannel,
    VoiceBasedChannel,
    VoiceChannel
} from "discord.js";

import type {
    MasterChannelConfigInterface,
    MasterChannelConfigInterfaceV3
} from "@vertix.gg/data/src/interfaces/master-channel-config";

import type { IChannelEnterGenericArgs, IChannelLeaveGenericArgs } from "@vertix.gg/bot/src/interfaces/channel";

import type { UIService } from "@vertix.gg/gui/src/ui-service";
import type { ChannelService } from "@vertix.gg/bot/src/services/channel-service";
import type { AppService } from "@vertix.gg/bot/src/services/app-service";
import type { ChannelCleanupService } from "@vertix.gg/bot/src/services/channel-cleanup-service";

import type {
    GetDynamicChannelInfoResponse,
    UpdateDynamicSettingsPayload,
    UpdateGuildSettingsPayload
} from "@vertix.gg/definitions/src/dynamic-channel-ipc-definitions";

import type { IPCDiscordChannelInfo } from "@vertix.gg/definitions/src/ipc-definitions";

/**
 * The refusals that mean a logs channel is no good any more, rather than that this one send failed.
 *
 * A send can fail for reasons that say nothing about the channel - discord rate limiting us, discord
 * having a bad minute, a request that never arrived, a payload it would not take. Every one of those
 * used to read the same as the channel being gone, and the answer to the channel being gone is to
 * unset the one the server configured. So a single bad second, once, turned a server's logging off
 * for good and told nobody.
 *
 * Taken from discord's own enum rather than written as numbers, which is the other copy of `10003`
 * in this repo.
 */
const LOGS_CHANNEL_UNUSABLE_ERRORS: number[] = [
    RESTJSONErrorCodes.UnknownChannel,
    RESTJSONErrorCodes.MissingAccess,
    RESTJSONErrorCodes.MissingPermissions
];

/**
 * How many guild ids the startup diagnostic prints before it stops.
 *
 * Enough to read a split by eye at the scale this is being debugged at, and short enough that a bot
 * in thousands of guilds does not write one unreadable line per process per restart.
 */
const GUILD_ID_LOG_LIMIT = 25;

/**
 * What a control panel's drawing is hashed with.
 *
 * A hash here is only ever compared with an earlier one of its own, never with anything an outsider
 * supplies, so it is chosen for being cheap rather than hard to forge. Changing it redraws every
 * panel once, since no stored hash matches any more.
 */
const CONTROL_PANEL_HASH_ALGORITHM = "md5";

export class DynamicChannelService extends ServiceWithDependenciesBase<{
    appService: AppService;
    channelService: ChannelService;
    uiService: UIService;
    uiVersioningAdapterService: UIAdapterVersioningService;
    channelCleanupService: ChannelCleanupService;
}> {
    private static readonly CHANNEL_NAME_UNSAFE_CHARS = /[@#`*_~|:<>\\\u0000-\u001F\u007F]/g;

    private readonly debugger: Debugger;

    private config = ConfigManager.$.get<MasterChannelConfigInterface>( "Vertix/Config/MasterChannel", VERSION_UI_V2 );

    private configV3 = ConfigManager.$.get<MasterChannelConfigInterfaceV3>(
        "Vertix/Config/MasterChannel",
        VERSION_UI_V3
    );

    private editMessageDebounceMap = new Map<string, NodeJS.Timeout>();

    private logInChannelDebounceMap = new Map<
        string,
        {
            masterChannelDB: ChannelExtended;
            logsChannel: TextChannel;
            embeds: EmbedBuilder[];
            timer: NodeJS.Timeout;
        }
    >();

    public static getName() {
        return "VertixBot/Services/DynamicChannel";
    }

    public constructor() {
        super();

        this.debugger = new Debugger( this, "", isDebugEnabled( "SERVICE", DynamicChannelService.getName() ) );

        // Register event handlers
        EventBus.$.on( "VertixBot/Services/Channel", "onJoin", this.onJoin.bind( this ) );
        EventBus.$.on( "VertixBot/Services/Channel", "onLeave", this.onLeave.bind( this ) );

        // Register methods that can be called directly through EventBus
        EventBus.$.register( this, [
            this.onOwnerJoinDynamicChannel,
            this.onOwnerLeaveDynamicChannel,
            this.onLeaveDynamicChannelEmpty,
            this.updateChannelOwnership,

            // Consumed by `DynamicChannelStatusService` to refresh the voice channel status.
            this.editUserLimit,
            this.editChannelState,
            this.editChannelVisibilityState,
            this.editChannelPrivacyState,
            this.resetChannel
        ] );
    }

    /**
     * Handle update dynamic settings IPC action (called by ManagementIPCService)
     */
    public async handleUpdateDynamicSettings( data: UpdateDynamicSettingsPayload ) {
        const { guildId, masterChannelId, settings } = data;

        this.logger.log(
            this.handleUpdateDynamicSettings,
            `Updating dynamic settings for master ${ masterChannelId } in guild ${ guildId }`
        );

        try {
            const masterChannelDB = await ChannelModel.$.getById( masterChannelId );

            if ( !masterChannelDB ) {
                this.logger.error( this.handleUpdateDynamicSettings, `Master channel not found: ${ masterChannelId }` );
                return;
            }

            // Update settings in the database
            if ( settings.dynamicChannelNameTemplate !== undefined ) {
                await MasterChannelDataManager.$.setChannelNameTemplate( masterChannelDB, settings.dynamicChannelNameTemplate );
            }

            if ( settings.dynamicChannelAutoSave !== undefined ) {
                await MasterChannelDataManager.$.setChannelAutoSave( masterChannelDB, settings.dynamicChannelAutoSave );
            }

            if ( settings.dynamicChannelMentionable !== undefined ) {
                await MasterChannelDataManager.$.setChannelMentionable( masterChannelDB, settings.dynamicChannelMentionable );
            }

            if ( settings.dynamicChannelAutoStatus !== undefined ) {
                await MasterChannelDataManager.$.setChannelAutoStatus( masterChannelDB, settings.dynamicChannelAutoStatus );
            }

            if ( settings.dynamicChannelDefaultPrivacyState !== undefined ) {
                await MasterChannelDataManager.$.setChannelDefaultPrivacyState(
                    masterChannelDB,
                    guildId,
                    settings.dynamicChannelDefaultPrivacyState
                );
            }

            if ( settings.dynamicChannelDefaultUserLimit !== undefined ) {
                await MasterChannelDataManager.$.setChannelDefaultUserLimit(
                    masterChannelDB,
                    guildId,
                    settings.dynamicChannelDefaultUserLimit
                );
            }

            if ( settings.dynamicChannelVerifiedRoles !== undefined ) {
                await MasterChannelDataManager.$.setChannelVerifiedRoles(
                    masterChannelDB,
                    guildId,
                    settings.dynamicChannelVerifiedRoles
                );
            }

            if ( settings.dynamicChannelStaffRoles !== undefined ) {
                await MasterChannelDataManager.$.setChannelStaffRoles(
                    masterChannelDB,
                    guildId,
                    settings.dynamicChannelStaffRoles
                );
            }

            if ( settings.dynamicChannelVoiceRoleId !== undefined ) {
                // The api has already written the new role, so what this generator gave until now
                // comes with the message - its own role, or the guild wide one it deferred to.
                const previousRoleId = data.previousVoiceRoleId || await GuildDataManager.$.getVoiceRoleId( guildId );

                await MasterChannelDataManager.$.setChannelVoiceRoleId(
                    masterChannelDB,
                    guildId,
                    settings.dynamicChannelVoiceRoleId
                );

                await this.resyncVoiceRole( guildId, previousRoleId );
            }

            if ( settings.dynamicChannelLogsChannelId !== undefined ) {
                await MasterChannelDataManager.$.setChannelLogsChannel(
                    masterChannelDB,
                    settings.dynamicChannelLogsChannelId
                );
            }

            if ( settings.dynamicChannelButtonsTemplate !== undefined ) {
                await MasterChannelDataManager.$.setChannelButtonsTemplate(
                    masterChannelDB,
                    settings.dynamicChannelButtonsTemplate
                );
            }

            if ( settings.dynamicChannelButtonsTemplateByRole !== undefined ) {
                await MasterChannelDataManager.$.setChannelButtonsTemplateOverrides(
                    masterChannelDB,
                    settings.dynamicChannelButtonsTemplateByRole
                );
            }

            if ( settings.dynamicChannelButtonsRowBreaks !== undefined ) {
                await MasterChannelDataManager.$.setChannelButtonsRowBreaks(
                    masterChannelDB,
                    settings.dynamicChannelButtonsRowBreaks
                );
            }

            // A role's set never reaches the panel, so only an edit to the default one redraws it.
            const isDefaultEdit = settings.dynamicChannelButtonsTemplate !== undefined
                    || settings.dynamicChannelButtonsRowBreaks !== undefined,
                isButtonsEdit = isDefaultEdit || settings.dynamicChannelButtonsTemplateByRole !== undefined;

            if ( isButtonsEdit ) {
                const guild = this.services.appService.getClient().guilds.cache.get( guildId );

                if ( guild ) {
                    await this.refreshGeneratorButtons( guild, masterChannelDB, isDefaultEdit );
                }
            }

            this.logger.log(
                this.handleUpdateDynamicSettings,
                `Successfully updated dynamic settings for master ${ masterChannelId }`
            );
        } catch( error ) {
            this.logger.error( this.handleUpdateDynamicSettings, `Failed to update dynamic settings for master ${ masterChannelId }`, error );
        }
    }

    /**
     * Handle delete dynamic setup IPC action (called by ManagementIPCService)
     */
    public async handleDeleteDynamicSetup( data: {
        guildId: string;
        masterChannelId: string;
    } ) {
        const { guildId, masterChannelId } = data;

        // masterChannelId from IPC is the database record ID, we need to get the Discord channel ID
        const masterChannelDB = await ChannelModel.$.getById( masterChannelId );

        if ( !masterChannelDB ) {
            this.logger.error( this.handleDeleteDynamicSetup, `Master channel DB not found: ${ masterChannelId }` );
            return;
        }

        this.logger.log(
            this.handleDeleteDynamicSetup,
            `Deleting dynamic setup for master ${ masterChannelDB.channelId } in guild ${ guildId }`
        );

        // Use channel cleanup service which handles:
        // - Deleting all dynamic channels
        // - Deleting the master channel
        // - Cleaning up empty category
        await this.services.channelCleanupService.deleteDynamicMasterChannelWithCleanup( {
            guildId,
            masterChannelId: masterChannelDB.channelId // Pass Discord channel ID
        } );
    }

    /**
     * Handle create dynamic setup IPC action (called by ManagementIPCService)
     */
    public async handleCreateDynamicSetup( data: {
        guildId: string;
        userOwnerId: string;
        version?: "v2" | "v3";
        nameTemplate?: string;
        autoSave?: boolean;
        mentionable?: boolean;
    } ) {
        const { guildId, userOwnerId, version, nameTemplate, autoSave, mentionable } = data;

        // Map version string to version constant
        const versionConstant = version === "v2" ? VERSION_UI_V2 : VERSION_UI_V3;

        this.logger.log(
            this.handleCreateDynamicSetup,
            `Creating dynamic master channel setup for guild ${ guildId } with version ${ version || "v3" }`
        );

        try {
            // Use ServiceLocator to get MasterChannelService to avoid circular dependency
            const { MasterChannelService } = await import( "@vertix.gg/bot/src/services/master-channel-service" );
            const masterChannelService = ServiceLocator.$.get<InstanceType<typeof MasterChannelService>>( MasterChannelService.getName() );

            if ( !masterChannelService ) {
                this.logger.error( this.handleCreateDynamicSetup, "MasterChannelService not available" );
                return;
            }

            const result = await masterChannelService.createMasterChannel( {
                guildId,
                userOwnerId,
                version: versionConstant,
                dynamicChannelNameTemplate: nameTemplate,
                dynamicChannelAutoSave: autoSave,
                dynamicChannelMentionable: mentionable,
                dynamicChannelControlChannelAutoCreate: true
            } );

            if ( result.code === "success" ) {
                this.logger.log(
                    this.handleCreateDynamicSetup,
                    `Successfully created dynamic master channel setup for guild ${ guildId }`
                );
            } else {
                this.logger.error(
                    this.handleCreateDynamicSetup,
                    `Failed to create dynamic master channel setup: ${ result.code }`
                );
            }
        } catch( error ) {
            this.logger.error( this.handleCreateDynamicSetup, `Failed to create dynamic master channel setup for guild ${ guildId }`, error );
        }
    }

    public getDependencies() {
        return {
            appService: "VertixBot/Services/App",
            channelService: "VertixBot/Services/Channel",
            uiService: "VertixGUI/UIService",
            uiVersioningAdapterService: "VertixGUI/UIVersioningAdapterService",
            channelCleanupService: "VertixBot/Services/ChannelCleanup"
        };
    }

    /**
     * Get dynamic channel info for IPC request (called by ManagementIPCService)
     */
    public async getDynamicChannelInfo(
        guildId: string,
        masterChannelId: string,
        dynamicChannelIds: string[]
    ): Promise<GetDynamicChannelInfoResponse> {
        const result: GetDynamicChannelInfoResponse = {
            masterChannel: null,
            category: null,
            dynamicChannels: []
        };

        const guild = this.services.appService.getClient().guilds.cache.get( guildId );

        if ( !guild ) {
            this.logger.warn( this.getDynamicChannelInfo, `Guild not found: ${ guildId }` );
            return result;
        }

        const masterChannel = guild.channels.cache.get( masterChannelId );

        if ( masterChannel && masterChannel.isVoiceBased() ) {
            result.masterChannel = this.getChannelInfo( masterChannel as VoiceChannel );

            if ( masterChannel.parent ) {
                result.category = {
                    id: masterChannel.parent.id,
                    name: masterChannel.parent.name,
                    memberCount: 0,
                    position: masterChannel.parent.position
                };
            }
        }

        for ( const channelId of dynamicChannelIds ) {
            const channel = guild.channels.cache.get( channelId );

            if ( channel && channel.isVoiceBased() ) {
                result.dynamicChannels.push( this.getChannelInfo( channel as VoiceChannel ) );
            }
        }

        return result;
    }

    private getChannelInfo( channel: VoiceChannel ): IPCDiscordChannelInfo {
        return {
            id: channel.id,
            name: channel.name,
            memberCount: channel.members.size,
            position: channel.position,
            userLimit: channel.userLimit
        };
    }

    public async onJoinDynamicChannel( args: IChannelEnterGenericArgs ) {
        const { oldState, newState, displayName, channelName } = args,
            { guild } = oldState;

        await VoiceRoleManager.$.syncMember( oldState, newState );

        this.logger.info(
            this.onJoinDynamicChannel,
            `Guild id: '${ guild.id }' - User '${ displayName }' join dynamic channel '${ channelName }'`
        );

        if ( newState.channel ) {
            if ( await this.isChannelOwner( newState.member?.id, newState.channel.id ) ) {
                await this.onOwnerJoinDynamicChannel( oldState.member as GuildMember, newState.channel );
            }
        }
    }

    public async onLeaveDynamicChannel( args: IChannelLeaveGenericArgs ) {
        const { oldState, newState, displayName, channelName } = args,
            { guild } = oldState;

        await VoiceRoleManager.$.syncMember( oldState, newState );

        this.logger.info(
            this.onLeaveDynamicChannel,
            `Guild id: '${ guild.id }' - User '${ displayName }' left dynamic channel '${ channelName }'`
        );

        if ( args.oldState.channel ) {
            const channel = args.oldState.channel,
                channelDB = await ChannelModel.$.getByChannelId( channel.id );

            if ( channel.members.size === 0 ) {
                try {
                    await this.onLeaveDynamicChannelEmpty( channel, channelDB, guild, args );
                } catch( error ) {
                    this.logger.error(
                        this.onLeaveDynamicChannelEmpty,
                        `Guild id: '${ guild.id }', channel id: '${ channel.id }' - Failed to handle empty channel`,
                        error
                    );
                }
            } else if ( channelDB?.userOwnerId === oldState.member?.id ) {
                await this.onOwnerLeaveDynamicChannel( oldState.member as GuildMember, channel );
            }
        }
    }

    public async onOwnerJoinDynamicChannel( owner: GuildMember, channel: VoiceBasedChannel ) {
        const state = DynamicChannelVoteManager.$.getState( channel.id );

        this.logger.info(
            this.onOwnerJoinDynamicChannel,
            `Guild id: '${ channel.guild.id }', channel id: ${ channel.id }, state: '${ state }' - ` +
                                `Owner: '${ owner.displayName }' join dynamic channel: '${ channel.name }'`
        );
    }

    /**
     * Function getMemberRoleIds() :: The member's roles, highest first.
     *
     * The order is the contract - a role's button set replaces the default rather than adding to
     * it, so the first role that carries one decides what the channel shows, and an admin can
     * predict that from the role list they already know.
     */
    private async getMemberRoleIds( channel: VoiceChannel, userId: string ): Promise<string[]> {
        const cached = channel.guild.members.cache.get( userId );

        if ( cached ) {
            return DynamicChannelService.sortRoleIdsByPosition( cached );
        }

        const fetched = await channel.guild.members.fetch( userId ).catch( () => null );

        if ( fetched ) {
            return DynamicChannelService.sortRoleIdsByPosition( fetched );
        }

        return [];
    }

    private static sortRoleIdsByPosition( member: GuildMember ) {
        return Array.from( member.roles.cache.sort( ( a, b ) => b.position - a.position ).keys() );
    }

    public async onOwnerLeaveDynamicChannel( owner: GuildMember, channel: VoiceBasedChannel ) {
        this.logger.info(
            this.onOwnerLeaveDynamicChannel,
            `Guild id: '${ channel.guild.id }' - Owner: '${ owner.displayName }' left dynamic channel: '${ channel.name }'`
        );
    }

    public async onLeaveDynamicChannelEmpty(
        channel: VoiceBasedChannel,
        channelDB: null | ChannelExtended,
        guild: Guild,
        args: IChannelLeaveGenericArgs
    ) {
        if ( !channelDB ) {
            this.logger.error(
                this.onLeaveDynamicChannelEmpty,
                `Guild id: '${ guild.id }', channel id: '${ channel.id }' - ` + "Channel DB not found."
            );

            return;
        }

        const ownerMember = args.newState.guild.members.cache.get( channelDB.userOwnerId );

        await this.log( undefined, channel as VoiceChannel, this.onLeaveDynamicChannelEmpty, "", {
            ownerDisplayName: ownerMember?.displayName
        } );

        DynamicChannelKnockManager.$.clearChannel( channel.id );

        await this.services.channelService.delete( { guild, channel } );
    }

    public async getAssembledChannelNameTemplate(
        channel: VoiceChannel,
        userId: string,
        newName?: string,
    ): Promise<string> {
        const masterChannelDB = await ChannelModel.$.getMasterByDynamicChannelId( channel.id ),
            userDisplayName = await guildGetMemberDisplayName( channel.guild, userId );

        // Get the user's current game name
        const member = channel.guild.members.cache.get( userId );
        const gameName = member ? this.getUserCurrentGame( member ) : null;

        const ownerVars = {
            userName: member?.user.username ?? null,
            guildId: channel.guild.id,
            member: member ?? null
        };

        const settings = this.config.data;

        if ( newName?.length ) {
            const index = await this.getDynamicChannelTemplateIndex(
                channel.guild.id,
                masterChannelDB?.channelId ?? null,
                channel.id,
                newName
            );

            return this.assembleChannelNameTemplate( newName, {
                userDisplayName,
                state: await this.getChannelState( channel ),
                gameName,
                index,
                ...ownerVars
            } );
        }

        if ( !masterChannelDB ) {
            const template = settings.dynamicChannelNameTemplate;
            const index = varsHasIndexPlaceholder( template ) ? 1 : null;

            return this.assembleChannelNameTemplate( template, {
                userDisplayName,
                state: await this.getChannelState( channel ),
                gameName,
                index,
                ...ownerVars
            } );
        }

        const channelNameTemplate = await MasterChannelDataManager.$.getChannelNameTemplate( masterChannelDB, true );
        const index = await this.getDynamicChannelTemplateIndex(
            channel.guild.id,
            masterChannelDB.channelId,
            channel.id,
            channelNameTemplate!
        );

        return this.assembleChannelNameTemplate( channelNameTemplate!, {
            userDisplayName,
            state: await this.getChannelState( channel ),
            gameName,
            index,
            ...ownerVars
        } );
    }

    private sanitizeChannelNamePart( value: string ) {
        return value
            .replace( DynamicChannelService.CHANNEL_NAME_UNSAFE_CHARS, "" )
            .replace( /\s+/g, " " )
            .trim();
    }

    private async assembleChannelNameTemplate(
        channelNameTemplate: string,
        args: {
            userDisplayName: string | null;
            state: ChannelState | null;
            gameName?: string | null;
            index?: number | null;
            userName?: string | null;
            guildId?: string | null;
            member?: GuildMember | null;
        } = {
            state: null,
            userDisplayName: null,
            gameName: null,
            index: null
        }
    ) {
        let state = "",
            userDisplayName = "",
            indexValue = "";

        const naming = getNaming();

        if ( args.state ) {
            state =
                args.state === "private" ? naming.dynamicChannelPrivatePrefix : naming.dynamicChannelPublicPrefix;
        }

        if ( args.userDisplayName ) {
            userDisplayName = this.sanitizeChannelNamePart( args.userDisplayName );
        }

        if ( args.index != null ) {
            indexValue = String( args.index );
        }

        const gameName = args.gameName ? this.sanitizeChannelNamePart( args.gameName ) : "";

        const indexRoman = args.index != null ? varsIndexAsRoman( args.index ) : "",
            indexAlpha = args.index != null ? varsIndexAsAlpha( args.index ) : "";

        const userName = args.userName ? this.sanitizeChannelNamePart( args.userName ) : userDisplayName;

        // `roles.highest` falls back to the everyone role, whose name would land in the channel name
        // as "everyone" once the sanitizer drops the at sign.
        const highestRole = args.member?.roles.highest,
            roleHighest = highestRole && highestRole.id !== args.member?.guild.id ? highestRole.name : undefined,
            roleHoist = args.member?.roles.hoist?.name;

        const replacements: Record<string, string> = {
            [ VAR_DYNAMIC_CHANNEL_STATE ]: state,
            [ VAR_DYNAMIC_CHANNEL_USER ]: userDisplayName,
            [ VAR_DYNAMIC_CHANNEL_GAME ]: gameName,
            [ VAR_DYNAMIC_CHANNEL_INDEX ]: indexValue,
            [ VAR_DYNAMIC_CHANNEL_INDEX_ROMAN ]: indexRoman,
            [ VAR_DYNAMIC_CHANNEL_INDEX_ALPHA ]: indexAlpha,
            [ VAR_DYNAMIC_CHANNEL_USER_USERNAME ]: userName,
            [ VAR_DYNAMIC_CHANNEL_GUILD_ID ]: args.guildId ?? "",
            [ VAR_DYNAMIC_CHANNEL_ROLE_HIGHEST ]: roleHighest ? this.sanitizeChannelNamePart( roleHighest ) : "",
            [ VAR_DYNAMIC_CHANNEL_ROLE_HOIST ]: roleHoist ? this.sanitizeChannelNamePart( roleHoist ) : "",
        };

        return varsReplaceTokens( channelNameTemplate, replacements );
    }

    private async getDynamicChannelTemplateIndex(
        guildId: string,
        masterChannelId: string | null,
        channelId: string | null,
        template: string
    ): Promise<number | null> {
        if ( !varsHasIndexPlaceholder( template ) ) {
            return null;
        }

        if ( !masterChannelId ) {
            return 1;
        }

        const dynamicChannels = await ChannelModel.$.getDynamicsByMasterId( guildId, masterChannelId );

        if ( !dynamicChannels.length ) {
            return 1;
        }

        const sorted = [ ...dynamicChannels ].sort(
            ( a, b ) => new Date( a.createdAt ).getTime() - new Date( b.createdAt ).getTime()
        );

        if ( channelId ) {
            const index = sorted.findIndex( ( ch ) => ch.channelId === channelId );

            if ( index >= 0 ) {
                return index + 1;
            }

            return 1;
        }

        return sorted.length + 1;
    }

    public async getChannelUsersWithPermissionState(
        channel: VoiceChannel,
        permissions: PermissionsBitField,
        state: boolean,
        skipOwner = true
    ) {
        const result: {
                id: string;
                tag: string;
            }[] = [],
            ids = await this.getChannelUserIdsWithPermissionState( channel, permissions, state, skipOwner );

        for ( const userId of ids ) {
            const user = channel.guild.members.cache.get( userId ) || ( await channel.guild.members.fetch( userId ) );

            result.push( {
                id: userId,
                tag: user.user.tag
            } );
        }

        return result;
    }

    public async getChannelUserIdsWithPermissionState(
        channel: VoiceChannel,
        permissions: PermissionsBitField,
        state: boolean,
        skipOwner = false
    ) {
        const masterChannelDB = await ChannelModel.$.getMasterByDynamicChannelId( channel.id ),
            dynamicChannelDB = await ChannelModel.$.getByChannelId( channel.id );

        if ( !masterChannelDB ) {
            this.logger.error(
                this.getChannelUserIdsWithPermissionState,
                `Guild id: '${ channel.guildId }', channel id: '${ channel.id }' - ` +
                                    `Master channel not found for dynamic channel id: '${ channel.id }'`
            );

            return [];
        }

        const masterChannelCache = channel.client.channels.cache.get( masterChannelDB.channelId ),
            result = [];

        for ( const role of channel.permissionOverwrites?.cache?.values() || [] ) {
            if ( role.type !== OverwriteType.Member ) {
                continue;
            }

            if ( skipOwner && role.id === dynamicChannelDB?.userOwnerId ) {
                continue;
            }

            // Show only users that are not in the master channel permission overwrites.
            if (
                masterChannelCache?.type === ChannelType.GuildVoice &&
                                masterChannelCache.permissionOverwrites.cache.has( role.id )
            ) {
                continue;
            }

            if ( state && role.allow.has( permissions ) ) {
                result.push( role.id );
            } else if ( !state && role.deny.has( permissions ) ) {
                result.push( role.id );
            }
        }

        return result;
    }

    public async getPrimaryMessage( channel: VoiceChannel ) {
        let source = "cache";

        const [ primaryMessageId, primaryMessageChannelId ] = await Promise.all( [
            ChannelModel.$.findUnique<string>( {
                where: { channelId: channel.id },
                include: { data: true, key: "primaryMessageId" }
            } ).then( ( result ) => result?.data ?? null ),
            ChannelModel.$.findUnique<string>( {
                where: { channelId: channel.id },
                include: { data: true, key: "primaryMessageChannelId" }
            } ).then( ( result ) => result?.data ?? null )
        ] );

        const masterChannelDB = await ChannelModel.$.getMasterByDynamicChannelId( channel.id );

        const messageChannel = await this.resolvePrimaryMessageChannel( channel, masterChannelDB, primaryMessageChannelId );

        let message = messageChannel.messages.cache.at( 0 );

        if ( !this.isPrimaryMessage( message ) && primaryMessageId ) {
            message = messageChannel.messages.cache.get( primaryMessageId );

            if ( !message || !this.isPrimaryMessage( message ) ) {
                source = "fetch";
                message = await messageChannel.messages.fetch( primaryMessageId ).catch( () => undefined );
            }
        }

        this.logger.debug(
            this.getPrimaryMessage,
            `Guild id: '${ channel.guildId }' - Fetching primary message for channel id: '${ channel.id }' source: '${ source }'`
        );

        return message;
    }

    public async resolveTargetChannel(
        interaction: UIAdapterReplyContext | Message<true>,
        args?: UIArgs
    ): Promise<VoiceChannel | null> {
        if ( interaction.channel?.type === ChannelType.GuildVoice ) {
            return interaction.channel;
        }

        const channelFromArgs = args?.channel as { id?: string } | null | undefined;
        const channelIdFromArgs = typeof channelFromArgs?.id === "string" ? channelFromArgs.id : null;
        const channelId = typeof args?.channelId === "string" ? args.channelId : channelIdFromArgs;

        if ( channelId ) {
            const cached = interaction.guild?.channels.cache.get( channelId );

            if ( cached?.type === ChannelType.GuildVoice ) {
                return cached;
            }

            const fetched = await interaction.guild?.channels.fetch( channelId ).catch( () => null );

            if ( fetched?.type === ChannelType.GuildVoice ) {
                return fetched;
            }

            // Named, and not there. Falling through to whatever the member is sitting in now would
            // answer about a different channel than the one asked about, and say nothing about the
            // swap - which is what happened to somebody whose channel was deleted while its screen
            // was still open: the next press acted on the channel they had just made instead.
            //
            // The fallback below is for an interaction that named nothing, which is a different
            // question with a reasonable guess. This one named something.
            return null;
        }

        if ( "user" in interaction && interaction.guild ) {
            const member = interaction.guild.members.cache.get( interaction.user.id ) ??
                await interaction.guild.members.fetch( interaction.user.id ).catch( () => null );

            const userVoiceChannel = member?.voice.channel;

            if ( userVoiceChannel?.type === ChannelType.GuildVoice ) {
                return userVoiceChannel;
            }
        }

        return null;
    }

    private async resolvePrimaryMessageChannel(
        channel: VoiceChannel,
        masterChannelDB: ChannelExtended | null,
        storedChannelId: string | null
    ) {
        const storedChannel = await this.getPrimaryMessageChannelById( channel.guild, storedChannelId );

        if ( storedChannel ) {
            return storedChannel;
        }

        if ( masterChannelDB ) {
            const settings = await MasterChannelDataManager.$.getAllSettings( masterChannelDB );
            const controlChannelId = settings.dynamicChannelControlChannelId;
            const controlChannel = await this.getPrimaryMessageChannelById( channel.guild, controlChannelId );

            if ( controlChannel?.type === ChannelType.GuildText ) {
                return controlChannel;
            }
        }

        return channel;
    }

    private async getPrimaryMessageChannelById(
        guild: Guild,
        channelId: string | null
    ): Promise<TextChannel | VoiceChannel | null> {
        if ( !channelId ) {
            return null;
        }

        const cached = guild.channels.cache.get( channelId );

        if ( cached?.type === ChannelType.GuildText ) {
            return cached;
        }

        if ( cached?.type === ChannelType.GuildVoice ) {
            return cached;
        }

        const fetched = await guild.channels.fetch( channelId ).catch( () => null );

        if ( fetched?.type === ChannelType.GuildText ) {
            return fetched;
        }

        if ( fetched?.type === ChannelType.GuildVoice ) {
            return fetched;
        }

        return null;
    }

    /**
     * Function updateVerifiedRolesPermissions() :: Brings the dynamic channels of a master channel
     * in line with an edited verified roles list.
     *
     * A role that left the list keeps whatever the channel state had denied it, so its `Connect`
     * and `ViewChannel` are cleared. A role that joined has to be denied whatever the channel is
     * already set to, otherwise a private or hidden channel would silently stay open to it.
     *
     * The state is read from `previousRoles`, since the stored list is the new one by the time
     * this runs and a brand new role carries no overwrite to read a state from.
     */
    public async updateVerifiedRolesPermissions(
        guildId: string,
        masterChannelId: string,
        previousRoles: string[],
        currentRoles: string[]
    ) {
        const removedRoles = previousRoles.filter( ( roleId ) => ! currentRoles.includes( roleId ) ),
            addedRoles = currentRoles.filter( ( roleId ) => ! previousRoles.includes( roleId ) );

        if ( ! removedRoles.length && ! addedRoles.length ) {
            return;
        }

        const dynamicChannelsDB = await ChannelModel.$.getDynamicsByMasterId( guildId, masterChannelId );

        this.logger.info(
            this.updateVerifiedRolesPermissions,
            `Guild id: '${ guildId }', master channel id: '${ masterChannelId }' - ` +
                `Applying verified roles to ${ dynamicChannelsDB.length } dynamic channel(s), ` +
                `added: '${ addedRoles }', removed: '${ removedRoles }'`
        );

        // The master channel carries the same grant, and new dynamic channels inherit it from
        // there, so it has to move with the list or the next channel is built from a stale one.
        const masterChannel = this.services.appService
            .getClient()
            .channels.cache.get( masterChannelId ) as VoiceChannel | undefined;

        if ( masterChannel ) {
            if ( addedRoles.length ) {
                await PermissionsManager.$.editChannelRolesPermissions( masterChannel, addedRoles, {
                    Connect: true,
                    ViewChannel: true
                } );
            }

            if ( removedRoles.length ) {
                await PermissionsManager.$.editChannelRolesPermissions( masterChannel, removedRoles, {
                    Connect: null,
                    ViewChannel: null
                } );
            }

            // The generator itself is a channel of the audience's: left visible, anyone outside it
            // could still walk in and have a channel built for them.
            if ( ! currentRoles.includes( masterChannel.guild.roles.everyone.id ) ) {
                await PermissionsManager.$.editChannelEveryoneOutsideAudience( masterChannel );
            }

            // The category is a template as much as a container - discord copies its overwrites
            // onto channels created inside it without their own - so it follows the audience too.
            const masterCategory = masterChannel.parent;

            if ( masterCategory ) {
                if ( removedRoles.length ) {
                    await PermissionsManager.$.editChannelRolesPermissions( masterCategory, removedRoles, {
                        ViewChannel: null
                    } );
                }

                if ( addedRoles.length ) {
                    await PermissionsManager.$.editChannelRolesPermissions( masterCategory, addedRoles, {
                        ViewChannel: true
                    } );
                }

                if ( currentRoles.includes( masterChannel.guild.roles.everyone.id ) ) {
                    await PermissionsManager.$.editChannelRolesPermissions(
                        masterCategory,
                        [ masterChannel.guild.roles.everyone.id ],
                        { ViewChannel: true }
                    );
                } else {
                    await PermissionsManager.$.editChannelEveryoneOutsideAudience( masterCategory );
                }
            }
        }

        await this.updateControlChannelVerifiedRoles( guildId, masterChannelId, removedRoles, currentRoles );

        for ( const dynamicChannelDB of dynamicChannelsDB ) {
            const channel = this.services.appService
                .getClient()
                .channels.cache.get( dynamicChannelDB.channelId ) as VoiceChannel | undefined;

            if ( ! channel ) {
                this.logger.warn(
                    this.updateVerifiedRolesPermissions,
                    `Guild id: '${ guildId }' - Dynamic channel id: '${ dynamicChannelDB.channelId }' not found`
                );
                continue;
            }

            const wasPrivate = this.isRolesDeniedFlag( channel, previousRoles, PermissionsBitField.Flags.Connect ),
                wasHidden = this.isRolesDeniedFlag( channel, previousRoles, PermissionsBitField.Flags.ViewChannel );

            if ( addedRoles.length ) {
                await PermissionsManager.$.editChannelRolesPermissions( channel, addedRoles, {
                    Connect: wasPrivate ? false : null,
                    ViewChannel: wasHidden ? false : null
                } );
            }

            if ( removedRoles.length ) {
                await PermissionsManager.$.editChannelRolesPermissions( channel, removedRoles, {
                    Connect: null,
                    ViewChannel: null
                } );
            }

            // An audience narrower than `@everyone` keeps `@everyone` out of the channel entirely,
            // whatever the state is, so narrowing the list must not hand the channel to everyone.
            if ( ! currentRoles.includes( channel.guild.roles.everyone.id ) ) {
                await PermissionsManager.$.editChannelEveryoneOutsideAudience( channel );
            }
        }
    }

    /**
     * Function updateStaffRolesPermissions() :: Applies an edited staff roles list to everything the
     * master channel owns - itself, its category, its control panel and every dynamic channel under
     * it.
     *
     * Staff roles are granted rather than denied, so adding one never has to read the channel
     * state: the grant outranks whatever deny the state wrote. Removing one does, because a role
     * can be staff and audience at once - clearing the overwrite of a role that is still a verified
     * role would take away the access its verified role entitles it to, so such a role is handed
     * back to the verified roles treatment instead of being cleared.
     */
    public async updateStaffRolesPermissions(
        guildId: string,
        masterChannelId: string,
        previousRoles: string[],
        currentRoles: string[]
    ) {
        const removedRoles = previousRoles.filter( ( roleId ) => ! currentRoles.includes( roleId ) ),
            addedRoles = currentRoles.filter( ( roleId ) => ! previousRoles.includes( roleId ) );

        if ( ! removedRoles.length && ! addedRoles.length ) {
            return;
        }

        const masterChannelDB = await ChannelModel.$.getByChannelId( masterChannelId );

        const verifiedRoles = masterChannelDB
            ? await MasterChannelDataManager.$.getChannelVerifiedRoles( masterChannelDB, guildId )
            : [];

        const clearedRoles = removedRoles.filter( ( roleId ) => ! verifiedRoles.includes( roleId ) ),
            demotedRoles = removedRoles.filter( ( roleId ) => verifiedRoles.includes( roleId ) );

        const dynamicChannelsDB = await ChannelModel.$.getDynamicsByMasterId( guildId, masterChannelId );

        this.logger.info(
            this.updateStaffRolesPermissions,
            `Guild id: '${ guildId }', master channel id: '${ masterChannelId }' - ` +
                `Applying staff roles to ${ dynamicChannelsDB.length } dynamic channel(s), ` +
                `added: '${ addedRoles }', cleared: '${ clearedRoles }', demoted: '${ demotedRoles }'`
        );

        const client = this.services.appService.getClient(),
            masterChannel = client.channels.cache.get( masterChannelId ) as VoiceChannel | undefined;

        // The master channel, its category and the control panel grant a verified role the same
        // access a staff role gets, so a demoted role keeps what it already has there and only
        // loses the flags the verified roles never gave it.
        const staticTargets: GuildChannel[] = [];

        if ( masterChannel ) {
            staticTargets.push( masterChannel );

            if ( masterChannel.parent ) {
                staticTargets.push( masterChannel.parent );
            }
        }

        const controlChannel = await this.getControlChannel( masterChannelId );

        if ( controlChannel ) {
            staticTargets.push( controlChannel );
        }

        for ( const target of staticTargets ) {
            if ( addedRoles.length ) {
                await PermissionsManager.$.editChannelRolesPermissions( target, addedRoles, {
                    Connect: true,
                    ViewChannel: true
                } );
            }

            if ( clearedRoles.length ) {
                await PermissionsManager.$.editChannelRolesPermissions( target, clearedRoles, {
                    Connect: null,
                    ViewChannel: null
                } );
            }

            if ( demotedRoles.length ) {
                await PermissionsManager.$.editChannelRolesPermissions( target, demotedRoles, {
                    ViewChannel: true
                } );
            }
        }

        // A dynamic channel is the one place where the verified roles are denied rather than
        // granted, so a demoted role has to be put back to whatever the channel state says.
        const stateProbeRoles = verifiedRoles.filter( ( roleId ) => ! demotedRoles.includes( roleId ) );

        for ( const dynamicChannelDB of dynamicChannelsDB ) {
            const channel = client.channels.cache.get( dynamicChannelDB.channelId ) as VoiceChannel | undefined;

            if ( ! channel ) {
                continue;
            }

            if ( addedRoles.length ) {
                await PermissionsManager.$.editChannelRolesPermissions( channel, addedRoles, {
                    Connect: true,
                    ViewChannel: true
                } );
            }

            if ( clearedRoles.length ) {
                await PermissionsManager.$.editChannelRolesPermissions( channel, clearedRoles, {
                    Connect: null,
                    ViewChannel: null
                } );
            }

            if ( demotedRoles.length ) {
                const isPrivate = this.isRolesDeniedFlag( channel, stateProbeRoles, PermissionsBitField.Flags.Connect ),
                    isHidden = this.isRolesDeniedFlag( channel, stateProbeRoles, PermissionsBitField.Flags.ViewChannel );

                await PermissionsManager.$.editChannelRolesPermissions( channel, demotedRoles, {
                    Connect: isPrivate ? false : null,
                    ViewChannel: isHidden ? false : null
                } );
            }
        }
    }

    /**
     * Function handleUpdateGuildSettings() :: Applies the guild wide defaults the dashboard edited.
     *
     * Only the keys that were sent are touched, so a screen that edits one list cannot blank the
     * others by omitting them.
     */
    public async handleUpdateGuildSettings( data: UpdateGuildSettingsPayload ) {
        const { guildId, settings } = data;

        this.logger.log( this.handleUpdateGuildSettings, `Updating guild settings for guild ${ guildId }` );

        try {
            if ( settings.voiceRoleId !== undefined ) {
                const { previousRoleId } = await GuildDataManager.$.setVoiceRoleId( guildId, settings.voiceRoleId );

                await this.resyncVoiceRole( guildId, previousRoleId );
            }

            if ( settings.verifiedRoleIds !== undefined ) {
                await this.applyGuildVerifiedRoles( guildId, settings.verifiedRoleIds );
            }

            if ( settings.staffRoleIds !== undefined ) {
                await this.applyGuildStaffRoles( guildId, settings.staffRoleIds );
            }

            if ( settings.badwords !== undefined ) {
                await GuildDataManager.$.setBadwords( guildId, settings.badwords );
            }

            if ( settings.timings !== undefined ) {
                await GuildDataManager.$.setTimings( guildId, settings.timings );

                // The sweep a guild's tracked channels run on was built with the interval it held
                // a moment ago, so it is rebuilt here exactly as the setup screen rebuilds it.
                await DynamicChannelClaimManager.refreshGuildTimers( guildId );
            }
        } catch( error ) {
            this.logger.error( this.handleUpdateGuildSettings, `Failed to update guild settings for ${ guildId }`, error );
        }
    }

    /**
     * Function resyncVoiceRole() :: Moves the people sitting in a guild's dynamic channels off the
     * voice role a dashboard save just replaced, and onto the one that applies now.
     */
    private async resyncVoiceRole( guildId: string, previousRoleId: string | null ) {
        const guild = this.services.appService.getClient().guilds.cache.get( guildId );

        if ( ! guild ) {
            return;
        }

        await VoiceRoleManager.$.resyncGuild( guild, [ previousRoleId ] );
    }

    /**
     * Function applyGuildVerifiedRoles() :: Stores the guild wide verified roles and moves every
     * master channel that was following them.
     *
     * The audience is resolved per master channel before and after the write rather than asking
     * which ones hold a list of their own: one that does resolves to the same thing twice, and
     * `updateVerifiedRolesPermissions()` returns early when nothing moved.
     */
    public async applyGuildVerifiedRoles( guildId: string, roleIds: string[] ) {
        const mastersDB = await this.getDynamicMasters( guildId ),
            previousRoles = new Map<string, string[]>();

        for ( const masterChannelDB of mastersDB ) {
            previousRoles.set(
                masterChannelDB.channelId,
                await MasterChannelDataManager.$.getChannelVerifiedRoles( masterChannelDB, guildId )
            );
        }

        await GuildDataManager.$.setVerifiedRoleIds( guildId, roleIds );

        for ( const masterChannelDB of mastersDB ) {
            await this.updateVerifiedRolesPermissions(
                guildId,
                masterChannelDB.channelId,
                previousRoles.get( masterChannelDB.channelId ) ?? [],
                await MasterChannelDataManager.$.getChannelVerifiedRoles( masterChannelDB, guildId, false )
            );
        }
    }

    /**
     * Function applyGuildStaffRoles() :: The staff roles mirror of `applyGuildVerifiedRoles()`.
     */
    public async applyGuildStaffRoles( guildId: string, roleIds: string[] ) {
        const mastersDB = await this.getDynamicMasters( guildId ),
            previousRoles = new Map<string, string[]>();

        for ( const masterChannelDB of mastersDB ) {
            previousRoles.set(
                masterChannelDB.channelId,
                await MasterChannelDataManager.$.getChannelStaffRoles( masterChannelDB, guildId )
            );
        }

        await GuildDataManager.$.setStaffRoleIds( guildId, roleIds );

        for ( const masterChannelDB of mastersDB ) {
            await this.updateStaffRolesPermissions(
                guildId,
                masterChannelDB.channelId,
                previousRoles.get( masterChannelDB.channelId ) ?? [],
                await MasterChannelDataManager.$.getChannelStaffRoles( masterChannelDB, guildId, false )
            );
        }
    }

    /**
     * Function getDynamicMasters() :: The generator channels of a guild.
     *
     * Scaling master channels are left out - they own no dynamic channels and none of the role
     * lists apply to them, so writing the audience onto one would only touch a channel that never
     * asked for it.
     */
    private async getDynamicMasters( guildId: string ) {
        const mastersDB = await ChannelModel.$.getMasters( guildId, "settings" );

        return mastersDB.filter(
            ( masterChannelDB ) =>
                PrismaBot.E_INTERNAL_CHANNEL_TYPES.MASTER_CREATE_CHANNEL === masterChannelDB.internalType
        );
    }

    /**
     * Function getControlChannel() :: Resolves the control panel of a master channel, if it has one.
     */
    private async getControlChannel( masterChannelId: string ) {
        const masterChannelDB = await ChannelModel.$.getByChannelId( masterChannelId );

        if ( ! masterChannelDB ) {
            return null;
        }

        const settings = await MasterChannelDataManager.$.getAllSettings( masterChannelDB ),
            controlChannelId = settings.dynamicChannelControlChannelId;

        if ( ! controlChannelId ) {
            return null;
        }

        const controlChannel = this.services.appService.getClient().channels.cache.get( controlChannelId );

        return controlChannel?.type === ChannelType.GuildText ? controlChannel : null;
    }

    /**
     * Function updateControlChannelVerifiedRoles() :: Moves the control panel with the verified
     * roles list.
     *
     * The panel is shown to the same audience as the channels it drives, so it has to follow the
     * list too - otherwise editing the roles leaves a panel visible to people who can no longer see
     * a single channel it controls, or hidden from the audience that just gained them.
     *
     * Only the audience's `ViewChannel` is touched. `@everyone` goes through the same shape as
     * every other channel of a narrower audience, which re-asserts the `SendMessages` deny the
     * panel is created with rather than changing it - the rest of its read only deny list is
     * left alone.
     */
    private async updateControlChannelVerifiedRoles(
        guildId: string,
        masterChannelId: string,
        removedRoles: string[],
        currentRoles: string[]
    ) {
        const masterChannelDB = await ChannelModel.$.getByChannelId( masterChannelId );

        if ( ! masterChannelDB ) {
            return;
        }

        const settings = await MasterChannelDataManager.$.getAllSettings( masterChannelDB ),
            controlChannelId = settings.dynamicChannelControlChannelId;

        if ( ! controlChannelId ) {
            return;
        }

        const controlChannel = this.services.appService.getClient().channels.cache.get( controlChannelId );

        if ( controlChannel?.type !== ChannelType.GuildText ) {
            this.logger.warn(
                this.updateControlChannelVerifiedRoles,
                `Guild id: '${ guildId }' - Control channel id: '${ controlChannelId }' not found`
            );
            return;
        }

        const everyoneRoleId = controlChannel.guild.roles.everyone.id,
            audienceRoles = currentRoles.filter( ( roleId ) => roleId !== everyoneRoleId );

        for ( const roleId of removedRoles.filter( ( roleId ) => roleId !== everyoneRoleId ) ) {
            await controlChannel.permissionOverwrites.edit( roleId, { ViewChannel: null } ).catch( ( error ) => {
                this.logger.error( this.updateControlChannelVerifiedRoles, "", error );
            } );
        }

        for ( const roleId of audienceRoles ) {
            await controlChannel.permissionOverwrites.edit( roleId, { ViewChannel: true } ).catch( ( error ) => {
                this.logger.error( this.updateControlChannelVerifiedRoles, "", error );
            } );
        }

        // `@everyone` sees the panel only while it is itself the audience.
        if ( currentRoles.includes( everyoneRoleId ) ) {
            await controlChannel.permissionOverwrites
                .edit( everyoneRoleId, { ViewChannel: true } )
                .catch( ( error ) => {
                    this.logger.error( this.updateControlChannelVerifiedRoles, "", error );
                } );
        } else {
            await PermissionsManager.$.editChannelEveryoneOutsideAudience( controlChannel );
        }
    }

    public async getChannelState( channel: VoiceChannel ): Promise<ChannelState> {
        let result: ChannelState;

        if ( await this.isVerifiedRolesDeniedFlag( channel, PermissionsBitField.Flags.Connect ) ) {
            result = "private";
        } else {
            result = "public";
        }

        return result;
    }

    public async getChannelVisibilityState( channel: VoiceChannel ): Promise<ChannelVisibilityState> {
        let result: ChannelVisibilityState;

        if ( await this.isVerifiedRolesDeniedFlag( channel, PermissionsBitField.Flags.ViewChannel ) ) {
            result = "hidden";
        } else {
            result = "shown";
        }

        return result;
    }

    public async getChannelPrivacyState( channel: VoiceChannel ) {
        let result: ChannelPrivacyState;

        const state = await this.getChannelState( channel ),
            visibilityState = await this.getChannelVisibilityState( channel );

        if ( "hidden" === visibilityState ) {
            result = "hidden";
        } else if ( "private" === state ) {
            result = "private";
        } else {
            result = "public";
        }

        return result;
    }

    public getChannelDefaultInheritedProperties( channel: VoiceBasedChannel ) {
        const { rtcRegion, bitrate, userLimit } = channel,
            result: any = { bitrate, userLimit };

        if ( rtcRegion !== null ) {
            result.rtcRegion = rtcRegion;
        }

        this.debugger.log( this.getChannelDefaultInheritedProperties, JSON.stringify( result ) );

        return result;
    }

    /**
     * TODO: This method should be dedicated and used in other places.
     */
    public async getChannelConfiguration(
        channel: VoiceChannel,
        userId: Snowflake,
        masterChannelDBId: string,
        options = {
            includeRegion: false,
            includeBitrate: false,
            includePrimaryMessage: false
        }
    ): Promise<TDynamicChannelConfiguration> {
        const optional: Partial<TDynamicChannelConfiguration> = {};

        if ( options.includeRegion ) {
            optional.region = channel.rtcRegion ?? "auto";
        }

        if ( options.includeBitrate ) {
            optional.bitrate = channel.bitrate;
        }

        if ( options.includePrimaryMessage ) {
            const primaryMessage = await UserMasterChannelDataModel.$.getPrimaryMessage( userId, masterChannelDBId );

            if ( primaryMessage?.title ) {
                optional.primaryMessageTitle = primaryMessage.title;
            }

            if ( primaryMessage?.description ) {
                optional.primaryMessageDescription = primaryMessage.description;
            }
        }

        return {
            name: channel.name,
            userLimit: channel.userLimit,

            state: await this.getChannelState( channel ),
            visibilityState: await this.getChannelVisibilityState( channel ),

            allowedUserIds: await this.getChannelUserIdsWithPermissionState(
                channel,
                DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS,
                true,
                true
            ),
            blockedUserIds: await this.getChannelUserIdsWithPermissionState(
                channel,
                DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS,
                false,
                true
            ),

            ...optional
        };
    }

    public async createDynamicChannel( args: IDynamicChannelCreateArgs ) {
        const { displayName, guild, newState } = args,
            masterChannel = newState.channel as VoiceBasedChannel,
            userOwnerId = newState.member?.id as string;

        const masterChannelDB = await ChannelModel.$.getByChannelId( masterChannel.id );
        if ( !masterChannelDB ) {
            this.logger.error(
                this.createDynamicChannel,
                `Guild id: ${ guild.id } - Could not find master channel in database master channel id: '${ masterChannel.id }'`
            );
            return;
        }

        // Ensure user exist.
        const user = await UserModel.$.ensure( {
            data: {
                userId: userOwnerId,
                username: args.username
            }
        } );

        // Check if autosave is enabled.
        const autoSave = await MasterChannelDataManager.$.getChannelAutosave( masterChannelDB, false );

        let savedData: MasterChannelUserDataInterface | null = null,
            dynamicChannelName = "",
            permissionOverwrites: OverwriteResolvable[] = [];

        // Default channel properties.
        const defaultProperties = {
            ...this.getChannelDefaultInheritedProperties( masterChannel ),
            // TODO: Move `getChannelDefaultPermissions` to `getChannelDefaultInheritedProperties`.
            ...PermissionsManager.$.getChannelDefaultPermissions(
                newState.id,
                masterChannel,
                DEFAULT_MASTER_OWNER_DYNAMIC_CHANNEL_PERMISSIONS
            )
        };

        // Unset means copy the master channel, which is what happened before the setting existed.
        // That number does double duty on the master channel - it also caps how many people can
        // wait in it - so an admin who wants small channels needs a way to say so without also
        // narrowing the door.
        const defaultUserLimit = await MasterChannelDataManager.$.getChannelDefaultUserLimit( masterChannelDB );

        let dynamicChannelUserLimit = defaultUserLimit ?? masterChannel.userLimit;

        // Staff roles outrank every deny the state writes, so they are granted up front and the
        // saved state below never has to account for them.
        const staffRoles = await MasterChannelDataManager.$.getChannelStaffRoles( masterChannelDB, masterChannel.guildId );

        staffRoles.forEach( ( roleId ) => {
            permissionOverwrites.push( {
                id: roleId,
                ...DEFAULT_MASTER_CHANNEL_STAFF_ROLES_PERMISSIONS
            } );
        } );

        if ( autoSave ) {
            savedData = await UserMasterChannelDataModel.$.getData( user.userId, masterChannelDB.id );
        }

        // The saved state of a returning owner wins, otherwise the master channel's default
        // decides what the channel starts as. The privacy button models hidden as public and
        // not visible, so the two axes are derived rather than stored separately.
        const defaultPrivacyState = await MasterChannelDataManager.$.getChannelDefaultPrivacyState( masterChannelDB );

        let dynamicChannelState: ChannelState = "private" === defaultPrivacyState ? "private" : "public",
            dynamicChannelVisibilityState: ChannelVisibilityState =
                "hidden" === defaultPrivacyState ? "hidden" : "shown";

        // Whether the state is a choice being restored rather than the master channel's default.
        // Only a choice is asserted over the generator - see the flags below.
        let isStateRestored = false,
            isVisibilityRestored = false;

        if ( savedData ) {
            dynamicChannelName = savedData.dynamicChannelName;

            if ( savedData.dynamicChannelUserLimit >= 0 ) {
                dynamicChannelUserLimit = savedData.dynamicChannelUserLimit;
            }

            if ( "unknown" !== savedData.dynamicChannelState ) {
                dynamicChannelState = savedData.dynamicChannelState;
                isStateRestored = true;
            }

            if ( "unknown" !== savedData.dynamicChannelVisibilityState ) {
                dynamicChannelVisibilityState = savedData.dynamicChannelVisibilityState;
                isVisibilityRestored = true;
            }

            if ( savedData.dynamicChannelRegion ) {
                defaultProperties.rtcRegion = savedData.dynamicChannelRegion ?? null;
            }

            // Clamped for the same reason the edit is: a saved 256 outlives the boost that allowed
            // it, and an unclamped restore fails the channel's creation rather than its bitrate.
            if ( savedData.dynamicChannelBitrate > 0 ) {
                defaultProperties.bitrate = clampBitrate( savedData.dynamicChannelBitrate, guild.maximumBitrate );
            }
        }

        const verifiedRoles =
                await MasterChannelDataManager.$.getChannelVerifiedRoles(
                    masterChannelDB,
                    masterChannel.guildId
                ),
            verifiedFlagsAllow: bigint[] = [],
            verifiedFlagsDeny: bigint[] = [];

        // V3 states the permission outright - `editChannelPrivacyState()` grants `Connect` for
        // public and `ViewChannel` for shown - while V2 restores the flag to its default.
        // Restoring a channel has to speak whichever model its master channel does, otherwise a
        // saved V3 channel comes back holding V2 permissions until its privacy button is
        // pressed once.
        //
        // The grant is only written for a state being restored, never for the master channel's
        // default. It replaces the overwrite the channel inherited from the generator rather than
        // merging with it, so writing it by default would hand `Connect` back to a role an admin
        // had denied on the generator, and the lockdown would not survive a single channel being
        // created. A default therefore leaves the inherited overwrite alone and lets the generator
        // decide, which is what an admin editing it expects.
        const isPrivacyGranted = VERSION_UI_V3 === masterChannelDB.version;

        if ( "private" === dynamicChannelState ) {
            verifiedFlagsDeny.push( PermissionsBitField.Flags.Connect );
        } else if ( isPrivacyGranted && isStateRestored && "public" === dynamicChannelState ) {
            verifiedFlagsAllow.push( PermissionsBitField.Flags.Connect );
        }

        if ( "hidden" === dynamicChannelVisibilityState ) {
            verifiedFlagsDeny.push( PermissionsBitField.Flags.ViewChannel );
        } else if ( isPrivacyGranted && isVisibilityRestored && "shown" === dynamicChannelVisibilityState ) {
            verifiedFlagsAllow.push( PermissionsBitField.Flags.ViewChannel );
        }

        // This overwrite replaces the one the channel inherited rather than adding to it, so the
        // chat grant that came with the inherited presence has to be restated here or a restored
        // channel comes back silent - open to its audience, and unreadable to them.
        //
        // Only when both halves of presence are being granted, which is the same rule the inherited
        // overwrite follows: a state that denies either one is a channel this audience is not fully
        // in, and nothing is added to it.
        if ( DYNAMIC_CHANNEL_PRESENCE_PERMISSIONS.every( ( flag ) => verifiedFlagsAllow.includes( flag ) ) ) {
            verifiedFlagsAllow.push( ... DYNAMIC_CHANNEL_CHAT_PERMISSIONS );
        }

        if ( verifiedFlagsDeny.length || verifiedFlagsAllow.length ) {
            // Ensure bot connectivity, only a deny can lock the bot out of the channel.
            //
            // This has to re-state the full master channel set rather than just `ViewChannel`
            // and `Connect`: it lands in the same overwrite array as the entry inherited from
            // the master channel and addresses the same id, so a narrower entry here would
            // strip the bot of everything else it was granted.
            if ( verifiedFlagsDeny.length && !PermissionsManager.$.isSelfAdministratorRole( masterChannel.guild ) ) {
                permissionOverwrites.push( {
                    id: masterChannel.client.user?.id as string,
                    ...DEFAULT_MASTER_CHANNEL_CREATE_BOT_PERMISSIONS
                } );
            }

            verifiedRoles.forEach( ( role: string ) => {
                permissionOverwrites.push( {
                    id: role,
                    allow: verifiedFlagsAllow,
                    deny: verifiedFlagsDeny,
                    type: OverwriteType.Role
                } );
            } );

            // An audience narrower than `@everyone` keeps `@everyone` out entirely, whatever
            // the restored state is. Without this a channel restored as public would be open to
            // everyone outside its own audience.
            //
            // This replaces the entry inherited from the master channel, which carries nothing
            // but the chat lock that inheritance already strips.
            const everyoneRoleId = masterChannel.guild.roles.everyone.id;

            if ( !verifiedRoles.includes( everyoneRoleId ) ) {
                permissionOverwrites.push( {
                    id: everyoneRoleId,
                    deny: [ PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.Connect ],
                    type: OverwriteType.Role
                } );
            }
        }

        if ( savedData ) {
            const { dynamicChannelAllowedUserIds, dynamicChannelBlockedUserIds } = savedData;

            dynamicChannelAllowedUserIds.forEach( ( userId: string ) => {
                permissionOverwrites.push( {
                    id: userId,
                    allow: DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS,
                    type: OverwriteType.Member
                } );
            } );

            dynamicChannelBlockedUserIds.forEach( ( userId: string ) => {
                permissionOverwrites.push( {
                    id: userId,
                    deny: DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS,
                    type: OverwriteType.Member
                } );
            } );
        }

        if ( !dynamicChannelName ) {
            const dynamicChannelTemplateName = await MasterChannelDataManager.$.getChannelNameTemplate( masterChannelDB );

            if ( !dynamicChannelTemplateName ) {
                this.logger.error(
                    this.createDynamicChannel,
                    `Guild id: ${ guild.id } - Could not find master template name in database, master channel db id: '${ masterChannelDB.id }'`
                );
                return;
            }

            // Get the user's current game name
            const member = guild.members.cache.get( userOwnerId );
            const gameName = member ? this.getUserCurrentGame( member ) : null;

            const index = await this.getDynamicChannelTemplateIndex(
                guild.id,
                masterChannelDB.channelId,
                null,
                dynamicChannelTemplateName
            );

            dynamicChannelName = await this.assembleChannelNameTemplate( dynamicChannelTemplateName, {
                userDisplayName: displayName,
                state: "public",
                gameName,
                index,
                userName: args.username,
                guildId: guild.id,
                member: member ?? null
            } );
        }

        dynamicChannelName = await GuildDataManager.$.maskBadwords( guild.id, dynamicChannelName );

        this.logger.info(
            this.createDynamicChannel,
            `Guild id: '${ guild.id }' - Creating dynamic channel '${ dynamicChannelName }' for user '${ displayName }' ownerId: '${ userOwnerId }' version: '${ masterChannelDB.version }'`
        );

        // Extend from auto saved data, replacing the inherited entry for any role or member the
        // saved state also addresses.
        defaultProperties.permissionOverwrites = PermissionsManager.$.mergeChannelPermissionOverwrites(
            defaultProperties.permissionOverwrites,
            permissionOverwrites
        );

        // Create a channel for the user.
        const dynamic = await this.services.channelService.create( {
            ...defaultProperties,
            // ---
            guild,
            // ---
            name: dynamicChannelName,
            userLimit: dynamicChannelUserLimit,
            // ---
            userOwnerId: newState.id,
            ownerChannelId: masterChannel.id,
            // ---
            type: ChannelType.GuildVoice,
            parent: masterChannel.parent,
            internalType: PrismaBot.E_INTERNAL_CHANNEL_TYPES.DYNAMIC_CHANNEL,
            // ---
            version: masterChannelDB.version,
        } );

        if ( !dynamic ) {
            this.logger.error(
                this.createDynamicChannel,
                `Guild id: '${ guild.id }' - Could not create dynamic channel '${ dynamicChannelName }' for user '${ displayName }'`
            );
            return;
        }

        // The generator as it was on entry, never `newState.channel` read now: discord.js patches the
        // cached voice state in place, so a member who moved on while the room was being made would
        // have this line looked up under wherever they went - which is no generator.
        await this.log( undefined, masterChannel as VoiceChannel, this.createDynamicChannel, "", {
            ownerDisplayName: displayName
        } );

        // Move the user into a new channel.
        await newState
            .setChannel( dynamic.channel.id )
            .then( () => {
                this.logger.log(
                    this.createDynamicChannel,
                    `Guild id: '${ guild.id }' - User '${ displayName }' moved to dynamic channel '${ dynamicChannelName }'`
                );
            } )
            .catch( () => {} );

        setTimeout( async() => {
            if ( dynamic.channel.isVoiceBased() ) {
                // newState.channel?.setRTCRegion( masterChannel.rtcRegion );

                const dynamicChannelDB = await dynamic.db;

                // Create a primary message.
                const primaryMessage = await this.createPrimaryMessage( dynamic.channel, dynamicChannelDB );

                if ( primaryMessage ) {
                    await this.savePrimaryMessage( dynamicChannelDB, primaryMessage );
                }

                // Ensure user exist.
                const user = await UserModel.$.ensure( {
                    data: {
                        userId: userOwnerId,
                        username: args.username
                    }
                } );

                await UserMasterChannelDataModel.$.setData( user.userId, masterChannelDB.id, {
                    dynamicChannelName,
                    dynamicChannelUserLimit,
                    dynamicChannelState: await this.getChannelState( dynamic.channel ),
                    dynamicChannelVisibilityState: await this.getChannelVisibilityState( dynamic.channel ),
                    dynamicChannelAllowedUserIds: [],
                    dynamicChannelBlockedUserIds: []
                } );
            }
        }, 1000 );

        return dynamic;
    }

    public async createPrimaryMessage( channel: VoiceChannel, dynamicChannelDB: ChannelExtended ) {
        this.logger.log(
            this.createPrimaryMessage,
            `Guild id: '${ channel.guild.id }', channel id: '${ channel.id }' - ` +
                                `Creating primary message for owner id: '${ dynamicChannelDB.userOwnerId }'`
        );

        const masterChannelDB = await ChannelModel.$.getByChannelId( dynamicChannelDB.ownerChannelId as string );

        const sendArgs: {
            ownerId: string;
            channelId: string;
            dynamicChannelMentionable?: boolean;
            ownerRoleIds?: string[];
        } = {
            ownerId: dynamicChannelDB.userOwnerId,
            channelId: channel.id
        };

        const ownerRoleIds = await this.getMemberRoleIds( channel, dynamicChannelDB.userOwnerId );

        if ( ownerRoleIds.length ) {
            sendArgs.ownerRoleIds = ownerRoleIds;
        }

        if ( masterChannelDB ) {
            sendArgs.dynamicChannelMentionable = await MasterChannelDataManager.$.getChannelMentionable(
                masterChannelDB,
                true
            );
        }

        // Everything above this point is awaited, and the room can be gone by the time it finishes:
        // a member who joins a generator and leaves again straight away has their channel created
        // and deleted inside that window, and the bot is left posting into a channel discord no
        // longer has. That answers `Unknown Channel`, which is logged as a fault and reads like one,
        // for a member who did nothing wrong. Checked as late as possible, which is here.
        if ( !channel.guild.channels.cache.has( channel.id ) ) {
            this.logger.log(
                this.createPrimaryMessage,
                `Guild id: '${ channel.guild.id }', channel id: '${ channel.id }' - ` +
                    "Channel is gone, not sending its primary message"
            );

            return;
        }

        return ( await this.services.uiVersioningAdapterService.get( "VertixBot/DynamicChannelAdapter", channel ) )?.send(
            channel,
            sendArgs
        );
    }

    /**
     * Function savePrimaryMessage() :: Files the primary message under the room it was posted in.
     *
     * The room can be gone by the time the message is posted, even though the post went through:
     * `ChannelService.delete()` removes the room's row first and its discord channel after, so a
     * send already on its way lands in a channel that still exists for a room that no longer does.
     * A member who is moved into their new room and straight on to another one does exactly that.
     *
     * Writing then is refused anyway - data is never filed under an owner that is not there - but it
     * is refused as `Owner not found`, a fault, once per key, for a member who did nothing wrong.
     * So the row is read again here, uncached because the cache can still hold it, and a room that
     * is gone has nothing saved for it. Its message goes with its channel.
     */
    public async savePrimaryMessage( dynamicChannelDB: ChannelExtended, primaryMessage: Message ) {
        if ( !await ChannelModel.$.getById( dynamicChannelDB.id, false ) ) {
            this.logger.log(
                this.savePrimaryMessage,
                `Guild id: '${ dynamicChannelDB.guildId }', channel id: '${ dynamicChannelDB.channelId }' - ` +
                    "Channel is gone, not saving its primary message"
            );

            return;
        }

        // TODO: Find better solution for data versioning.
        const dataModel = ChannelModel.$.getModelByVersion( dynamicChannelDB.version );

        await dataModel?.create( { where: { id: dynamicChannelDB.id } }, { key: "primaryMessageId" }, primaryMessage.id );

        await dataModel?.create(
            { where: { id: dynamicChannelDB.id } },
            { key: "primaryMessageChannelId" },
            primaryMessage.channelId
        );
    }

    public async editChannelName(
        initiator: ModalSubmitInteraction<"cached">,
        channel: VoiceChannel,
        newChannelName: string
    ): Promise<IDynamicEditChannelNameResult> {
        const result: IDynamicEditChannelNameResult = { code: DynamicEditChannelNameResultCode.Error },
            oldChannelName = channel.name,
            usedBadword = await GuildDataManager.$.hasSomeBadword( channel.guildId, newChannelName );

        if ( usedBadword ) {
            result.code = DynamicEditChannelNameResultCode.Badword;
            result.badword = usedBadword;

            await this.log( initiator, channel, this.editChannelName, "badword", {
                result,
                newChannelName,
                oldChannelName
            } );

            return result;
        }

        const editResult = await this.editChannelNameInternal( channel, newChannelName );

        switch ( editResult.code ) {
            case DynamicEditChannelNameInternalResultCode.Success:
                result.code = DynamicEditChannelNameResultCode.Success;

                await UserMasterChannelDataModel.$.setDataByDynamicChannel( initiator.user.id, channel, {
                    dynamicChannelName: newChannelName
                } );

                result.code = DynamicEditChannelNameResultCode.Success;

                await this.log( initiator, channel, this.editChannelName, "success", {
                    newChannelName,
                    oldChannelName
                } );

                this.editPrimaryMessageDebounce( channel );
                break;

            case DynamicEditChannelNameInternalResultCode.RateLimit:
                result.code = DynamicEditChannelNameResultCode.RateLimit;
                result.retryAfter = editResult.retryAfter;

                await this.log( initiator, channel, this.editChannelName, "limited", {
                    result,
                    newChannelName,
                    oldChannelName
                } );

                break;
        }

        return result;
    }

    public async editUserLimit( initiator: ModalSubmitInteraction<"cached">, channel: VoiceChannel, newLimit: number ) {
        let result = false;

        const oldLimit = channel.userLimit;

        await channel
            .setUserLimit( newLimit )
            .then( async() => {
                result = true;
            } )
            .catch( ( error ) => {
                this.logger.error( this.editUserLimit, "", error );
            } );

        await this.log( initiator, channel, this.editUserLimit, "", { result, oldLimit, newLimit } );

        if ( result ) {
            await UserMasterChannelDataModel.$.setDataByDynamicChannel( initiator.user.id, channel, {
                dynamicChannelUserLimit: newLimit
            } );

            this.editPrimaryMessageDebounce( channel );
        }

        return result;
    }

    public async editChannelState(
        initiator: MessageComponentInteraction<"cached">,
        channel: VoiceChannel,
        newState: ChannelState
    ) {
        const result: IDynamicEditChannelStateResult = {
                code: DynamicEditChannelStateResultCode.Error
            },
            roles = await this.getStateRoles( channel );

        let editStatePromise;

        switch ( newState ) {
            case "public":
                editStatePromise = PermissionsManager.$.editChannelAudiencePermissions( channel, roles, {
                    Connect: null
                } );
                break;

            case "private":
                await PermissionsManager.$.ensureChannelBotConnectivityPermissions( channel );

                editStatePromise = PermissionsManager.$.editChannelAudiencePermissions( channel, roles, {
                    Connect: false
                } );
                break;

            default:
                this.logger.error(
                    this.editChannelState,
                    `Guild id: '${ channel.guild.id }', channel id: ${ channel.id } - ` +
                                        `Could not change state of dynamic channel: '${ channel.name }' to state: '${ newState }'`
                );
        }

        await editStatePromise
            ?.catch( ( error ) => this.logger.error( this.editChannelState, "", error ) )
            .then( () => ( result.code = DynamicEditChannelStateResultCode.Success ) );

        await this.log( initiator, channel, this.editChannelState, newState, { result } );

        if ( result ) {
            // TODO: This is disabled, since of `Discord` rate limits, probably better use `status` message.
            // Rename channel if state is in the name template
            // const masterChannelDB = await ChannelModel.$.getMasterByDynamicChannelId( channel.id );
            //
            // if ( masterChannelDB ) {
            //     const channelNameTemplate = await MasterChannelDataManager.$.getChannelNameTemplate( masterChannelDB.id, false );
            //
            //     if ( channelNameTemplate?.includes( this.config.defaults.globals.dynamicChannelStateVar ) ) {
            //         const channelName = await this.assembleChannelNameTemplate( channelNameTemplate, {
            //             userDisplayName: await guildGetMemberDisplayName( channel.guild, initiator.user.id ),
            //             state: newState,
            //         } );
            //
            //         const renameResult = await this.editChannelNameInternal( channel, channelName );
            //
            //         // If failed due rate limit, send message to the initiator.
            //         if ( renameResult.code === DynamicEditChannelNameInternalResultCode.RateLimit ) {
            //             result.code = DynamicEditChannelStateResultCode.RenameChannelStateRateLimit;
            //             result.retryAfter = renameResult.retryAfter;
            //
            //             setTimeout( () => {
            //                 this.editChannelNameInternal( channel, channelName );
            //             }, ( ( result.retryAfter as number ) + 1 ) * 1000 );
            //         }
            //     }
            // }

            await UserMasterChannelDataModel.$.setDataByDynamicChannel( initiator.user.id, channel, {
                dynamicChannelState: newState
            } );

            this.editPrimaryMessageDebounce( channel );
        }

        return result;
    }

    public async editChannelVisibilityState(
        initiator: MessageComponentInteraction<"cached">,
        channel: VoiceChannel,
        newState: ChannelVisibilityState
    ) {
        let result = false;

        const roles = await this.getStateRoles( channel );

        switch ( newState ) {
            case "shown":
                await PermissionsManager.$.editChannelAudiencePermissions( channel, roles, {
                    ViewChannel: null
                } )
                    .catch( ( error ) => {
                        this.logger.error( this.editChannelVisibilityState, "", error );
                    } )
                    .then( () => {
                        result = true;
                    } );
                break;

            case "hidden":
                await PermissionsManager.$.ensureChannelBotConnectivityPermissions( channel );
                await PermissionsManager.$.editChannelAudiencePermissions( channel, roles, {
                    ViewChannel: false
                } )
                    .catch( ( error ) => {
                        this.logger.error( this.editChannelVisibilityState, "", error );
                    } )
                    .then( () => {
                        result = true;
                    } );
                break;

            default:
                this.logger.error(
                    this.editChannelVisibilityState,
                    `Guild id: '${ channel.guild.id }', channel id: ${ channel.id } - ` +
                                        `Could not change state of dynamic channel: '${ channel.name }' to state: '${ newState }'`
                );
        }

        await this.log( initiator, channel, this.editChannelVisibilityState, newState, { result } );

        if ( result ) {
            await UserMasterChannelDataModel.$.setDataByDynamicChannel( initiator.user.id, channel, {
                dynamicChannelVisibilityState: newState
            } );

            this.editPrimaryMessageDebounce( channel );
        }

        return result;
    }

    /**
    * @since 0.0.8
    */
    public async editChannelPrivacyState(
        initiator: MessageComponentInteraction<"cached">,
        channel: VoiceChannel,
        newState: ChannelPrivacyState
    ) {
        let result = false;
        let state: ChannelState = "unknown",
            visibilityState: ChannelVisibilityState = "unknown";

        const roles = await this.getStateRoles( channel );

        switch ( newState ) {
            case "public":
            case "private":
                state = newState;
                visibilityState = "shown";

                break;
            case "shown":
            case "hidden":
                state = "public";
                visibilityState = newState;

                break;
            default:
                this.logger.error(
                    this.editChannelPrivacyState,
                    `Guild id: '${ channel.guild.id }', channel id: ${ channel.id } - ` +
                                        `Could not change state of dynamic channel: '${ channel.name }' to state: '${ newState }'`
                );
        }

        // Check if the state is already the same
        const currentState = await this.getChannelState( channel ),
            currentVisibilityState = await this.getChannelVisibilityState( channel );

        this.logger.info(
            this.editChannelPrivacyState,
            `Guild id: '${ channel.guild.id }', channel id: ${ channel.id } - ` +
                                `Current state: '${ currentState }', current visibility state: '${ currentVisibilityState }', ` +
                                `New state: '${ state }', new visibility state: '${ visibilityState }'`
        );

        // Picking the state the room is already in - from the menu, or by applying a template that
        // matches it - is not a failure. It used to leave `result` false and was logged as "failed due
        // unknown error", in the server's logs channel too.
        const isUnchanged = currentState === state && currentVisibilityState === visibilityState;

        if ( !isUnchanged ) {
            await PermissionsManager.$.ensureChannelBotConnectivityPermissions( channel );

            // `then` before `catch`: the other way round, the `then` ran after a caught rejection as
            // well, and a failed edit was reported as done.
            await PermissionsManager.$.editChannelAudiencePermissions( channel, roles, {
                Connect: state === "public",
                ViewChannel: visibilityState === "shown"
            } )
                .then( () => ( result = true ) )
                .catch( ( error ) => this.logger.error( this.editChannelPrivacyState, "", error ) );
        }

        await this.log( initiator, channel, this.editChannelPrivacyState, newState, { result, isUnchanged } );

        if ( isUnchanged ) {
            return true;
        }

        if ( result ) {
            await UserMasterChannelDataModel.$.setDataByDynamicChannel( initiator.user.id, channel, {
                dynamicChannelState: state,
                dynamicChannelVisibilityState: visibilityState
            } );

            this.editPrimaryMessageDebounce( channel );
        }

        return result;
    }

    /**
                     * @since 0.0.8
                     */
    public async editChannelRegion(
        initiator: MessageComponentInteraction<"cached">,
        channel: VoiceChannel,
        newRegion: string
    ) {
        let result = false;

        if ( channel.rtcRegion !== newRegion ) {
            await channel
                .setRTCRegion( newRegion === "auto" ? null : newRegion )
                .catch( ( error ) => this.logger.error( this.editChannelRegion, "", error ) )
                .then( () => ( result = true ) );
        }

        await this.log( initiator, channel, this.editChannelRegion, newRegion, { result } );

        if ( result ) {
            await UserMasterChannelDataModel.$.setDataByDynamicChannel( initiator.user.id, channel, {
                dynamicChannelRegion: newRegion
            } );

            this.editPrimaryMessageDebounce( channel );
        }

        return result;
    }

    /**
     * Function editChannelBitrate() :: Sets how much of everyone's connection the channel asks for.
     *
     * Takes the menu's own value rather than a number, the way `editChannelRegion()` takes `auto` -
     * what `inherit` resolves to, and whether the guild still allows what was picked, are questions
     * about the channel rather than about the press, so they are answered here.
     */
    public async editChannelBitrate(
        initiator: MessageComponentInteraction<"cached">,
        channel: VoiceChannel,
        newBitrate: string
    ) {
        let result = false;

        const targetBitrate = await this.resolveBitrate( channel, newBitrate );

        if ( channel.bitrate !== targetBitrate ) {
            result = await channel
                .setBitrate( targetBitrate )
                .then( () => true )
                .catch( ( error ) => {
                    this.logger.error( this.editChannelBitrate, "", error );

                    return false;
                } );
        }

        await this.log( initiator, channel, this.editChannelBitrate, String( bitrateToKilobits( targetBitrate ) ), {
            result
        } );

        if ( result ) {
            await UserMasterChannelDataModel.$.setDataByDynamicChannel( initiator.user.id, channel, {
                dynamicChannelBitrate: targetBitrate
            } );

            this.editPrimaryMessageDebounce( channel );
        }

        return result;
    }

    /**
     * Function resolveBitrate() :: What a menu's value means for this channel, right now.
     *
     * Clamped rather than passed on, because the menu says what was allowed when the screen was
     * drawn and the guild says what is allowed now - a server can lose a boost between the two, and
     * discord answers a bitrate over the maximum by refusing the whole edit rather than trimming it.
     */
    private async resolveBitrate( channel: VoiceChannel, newBitrate: string ): Promise<number> {
        const maximumBitrate = channel.guild.maximumBitrate;

        if ( BITRATE_INHERIT_VALUE === newBitrate ) {
            const masterChannel = await this.services.channelService.getMasterChannelByDynamicChannelId( channel.id );

            return clampBitrate( masterChannel?.bitrate ?? channel.bitrate, maximumBitrate );
        }

        const parsed = parseInt( newBitrate );

        return clampBitrate( Number.isNaN( parsed ) ? channel.bitrate : parsed, maximumBitrate );
    }

    public async editChannelOwner(
        newOwnerId: string,
        previousOwnerId: string,
        channel: VoiceChannel,
        from: "claim" | "transfer"
    ) {
        const logError = () => {
            this.logger.error(
                this.editChannelOwner,
                `Guild id: '${ channel.guild.id }' channel id: ${ channel.id } - ` +
                                    `Could not change owner of dynamic channel: '${ channel.name }' from owner id: '${ previousOwnerId }' to owner id: '${ newOwnerId }'`
            );
        };

        if ( !newOwnerId || !previousOwnerId ) {
            return logError();
        }

        const masterChannel = await this.services.channelService.getMasterChannelByDynamicChannelId( channel.id );

        if ( !masterChannel ) {
            return logError();
        }

        const masterChannelDB = await ChannelModel.$.getByChannelId( masterChannel.id );
        if ( !masterChannelDB ) {
            return logError();
        }

        if ( !( await UserModel.$.transferData( previousOwnerId, newOwnerId, masterChannelDB.id ) ) ) {
            return logError();
        }

        // Delete cache.
        await this.services.channelService.update( {
            channel,
            userOwnerId: newOwnerId
        } );

        await this.updateChannelOwnership( channel, previousOwnerId, newOwnerId, from );
    }

    public async updateChannelOwnership(
        channel: VoiceChannel,
        previousOwnerId: string,
        newOwnerId: string,
        from: "claim" | "transfer"
    ) {
        this.logger.info(
            this.updateChannelOwnership,
            `Guild id: '${ channel.guild.id }' channel id: ${ channel.id } - ` +
                                `Changing owner of dynamic channel: '${ channel.name }' from owner id: '${ previousOwnerId }' to owner id: '${ newOwnerId }'`
        );

        const previousOwner = channel.guild.members.cache.get( previousOwnerId ),
            newOwner = channel.guild.members.cache.get( newOwnerId );

        await this.log( undefined, channel, this.editChannelOwner, from, { previousOwner, newOwner } );

        // Hand the channel over in place: keep what it already is - its privacy state, its trusted
        // and blocked users - drop the previous owner's grant and give the new owner theirs.
        //
        // This used to rebuild the overwrites from the master channel, which reset a private or
        // hidden channel back to public and discarded every trusted and blocked user, and it passed
        // no owner permissions at all, so the new owner was left holding an empty overwrite.
        const permissionOverwrites = PermissionsManager.$.mergeChannelPermissionOverwrites(
            [ ...channel.permissionOverwrites.cache.values() ].filter(
                ( overwrite ) => overwrite.id !== previousOwnerId
            ),
            [ {
                id: newOwnerId,
                ...DEFAULT_MASTER_OWNER_DYNAMIC_CHANNEL_PERMISSIONS
            } ]
        );

        // # NOTE: This is will trigger editPrimaryMessage() function, TODO: Such logic should be handled using command pattern.
        await channel.edit( { permissionOverwrites } );

        this.editPrimaryMessageDebounce( channel );
    }

    public async editPrimaryMessage( channel: VoiceChannel ) {
        this.logger.log(
            this.editPrimaryMessage,
            `Guild id: '${ channel.guildId }', channel id: ${ channel.id } - Editing primary message request, channel: '${ channel.name }'`
        );

        const message = await this.getPrimaryMessage( channel );

        if ( !message ) {
            this.logger.warn(
                this.editPrimaryMessage,
                `Guild id: '${ channel.guildId }' - Cannot find primary message in channel id: '${ channel.id }'`
            );
            return;
        }

        // If the owner not matching the owner from db, then we need to update the message.
        const dynamicChannelDB = await ChannelModel.$.getByChannelId( channel.id );

        if ( !dynamicChannelDB ) {
            this.logger.error(
                this.editPrimaryMessage,
                `Guild id: '${ channel.guildId }' - Failed to find channel id: '${ channel.id }' in database`
            );
            return;
        }

        const masterChannelDB = await ChannelModel.$.getByChannelId( dynamicChannelDB.ownerChannelId as string );

        const editMessageArgs: {
            ownerId: string;
            channel: VoiceChannel;
            dynamicChannelMentionable?: boolean;
            ownerRoleIds?: string[];
        } = {
            ownerId: dynamicChannelDB.userOwnerId,
            channel
        };

        const ownerRoleIds = await this.getMemberRoleIds( channel, dynamicChannelDB.userOwnerId );

        if ( ownerRoleIds.length ) {
            editMessageArgs.ownerRoleIds = ownerRoleIds;
        }

        if ( masterChannelDB ) {
            editMessageArgs.dynamicChannelMentionable = await MasterChannelDataManager.$.getChannelMentionable(
                masterChannelDB,
                true
            );
        }

        const dynamicChannelAdapter = await this.services.uiVersioningAdapterService.get(
            "VertixBot/DynamicChannelAdapter",
            channel
        );

        await dynamicChannelAdapter
            ?.editMessage( message, editMessageArgs )
            .catch( ( e: any ) => this.logger.error( this.editPrimaryMessage, "", e ) )
            .then( () =>
                this.logger.info(
                    this.editPrimaryMessage,
                    `Guild id: '${ channel.guildId }' channel id: '${ channel.id }' - Editing primary message with id: '${ message.id }' succeeded`
                )
            );
    }

    public editPrimaryMessageDebounce( channel: VoiceChannel, delay = 800 ) {
        // TODO: Constant.
        this.logger.log(
            this.editPrimaryMessageDebounce,
            `Guild id: '${ channel.guildId }' - Editing primary message in channel id: '${ channel.id }'`
        );

        const callback = async() => {
            await this.editPrimaryMessage( channel );

            this.editMessageDebounceMap.delete( channel.id );
        };

        const key = channel.id;

        let timeoutId = this.editMessageDebounceMap.get( key );

        if ( timeoutId ) {
            this.editMessageDebounceMap.delete( channel.id );
            clearTimeout( timeoutId );
        }

        timeoutId = setTimeout( callback, delay );

        this.editMessageDebounceMap.set( key, timeoutId );
    }

    public async clearChat(
        initiator: MessageComponentInteraction<"cached"> | CommandInteraction<"cached">,
        channel: VoiceChannel
    ) {
        let result: IDynamicClearChatResult = {
            code: DynamicClearChatResultCode.Error
        };

        const error = ( e: any ) => {
            this.logger.error( this.clearChat, "", e );
        };

        await channel.messages
            .fetch()
            .then( async( messages ) => {
                // Remove non-embedded messages.
                const messagesToDelete = messages.filter( ( message ) => !message.embeds.length );

                if ( !messagesToDelete.size ) {
                    result.code = DynamicClearChatResultCode.NothingToDelete;
                    return;
                }

                // `.catch()` before `.then()` swallowed the rejection and then ran the success
                // branch anyway, so a delete the bot had no permission for was reported as done.
                //
                // `filterOld` drops anything past the two week bulk delete window instead of
                // rejecting the whole call over it, and the count comes from what discord actually
                // removed rather than from what was asked for.
                await channel
                    .bulkDelete( messagesToDelete, true )
                    .then( ( deletedMessages ) => {
                        result.code = DynamicClearChatResultCode.Success;
                        result.deletedCount = deletedMessages.size;
                    } )
                    .catch( error );
            } )
            .catch( error );

        await this.log( initiator, channel, this.clearChat, "", { result } );

        return result;
    }

    // Now need to see how it will know which model version to use.
    public async resetChannel(
        initiator: MessageComponentInteraction<"cached"> | CommandInteraction<"cached">,
        channel: VoiceChannel,
        options = {
            includeRegion: false,
            includeBitrate: false,
            includePrimaryMessage: false
        }
    ): Promise<IDynamicResetChannelResult> {
        let result: IDynamicResetChannelResult = {
            code: DynamicResetChannelResultCode.Error
        };

        this.logger.log(
            this.resetChannel,
            `Guild id: '${ channel.guildId }', channel id: ${ channel.id } - Reset Channel button has been clicked, channel: '${ channel.name }'`
        );

        // Find the "master" channel.
        const master = await this.services.channelService.getMasterChannelAndDBbyDynamicChannelId( channel.id );

        if ( !master ) {
            this.logger.error(
                this.resetChannel,
                `Guild id: '${ channel.guildId }', channel id: '${ channel.id }' - Failed to find master channel in database`
            );
            return result;
        }

        const dynamicChannelDB = await ChannelModel.$.getByChannelId( channel.id );

        if ( !dynamicChannelDB ) {
            this.logger.error(
                this.resetChannel,
                `Guild id: '${ channel.guildId }', channel id: '${ channel.id }' - Failed to find channel in database`
            );
            return result;
        }

        // The owner of the channel being reset. `master.db.userOwnerId` is the admin who ran setup,
        // and reading it from there renamed the channel after them and handed them the owner grant.
        const userOwnerId = dynamicChannelDB.userOwnerId;

        const previousChannelState = await this.getChannelConfiguration( channel, userOwnerId, master.db.id, options ),
            defaultDynamicChannelTemplateName = await MasterChannelDataManager.$.getChannelNameTemplate(
                master.db,
                true
            );

        const ownerMember = channel.guild.members.cache.get( userOwnerId );
        const ownerGameName = ownerMember ? this.getUserCurrentGame( ownerMember ) : null;
        const defaultDynamicChannelName = await this.assembleChannelNameTemplate( defaultDynamicChannelTemplateName!, {
            userDisplayName: await guildGetMemberDisplayName( channel.guild, userOwnerId ),
            state: await this.getChannelState( channel ),
            gameName: ownerGameName,
            userName: ownerMember?.user.username ?? null,
            guildId: channel.guild.id,
            member: ownerMember ?? null,
            index: await this.getDynamicChannelTemplateIndex(
                channel.guild.id,
                master.db.channelId,
                channel.id,
                defaultDynamicChannelTemplateName!
            )
        } );

        const renameResult = await this.editChannelNameInternal(
            channel,
            await GuildDataManager.$.maskBadwords( channel.guildId, defaultDynamicChannelName )
        );

        if ( renameResult.code === DynamicEditChannelNameInternalResultCode.RateLimit ) {
            result.code = DynamicResetChannelResultCode.SuccessRenameRateLimit;
            result.rateLimitRetryAfter = renameResult.retryAfter;
        }

        // TODO: Ensure it works.
        result.code = DynamicResetChannelResultCode.Success;

        // Edit channel, Take defaults from master channel
        const success = await channel
            .edit( {
                ...PermissionsManager.$.getChannelDefaultPermissions(
                    userOwnerId,
                    master.channel,
                    DEFAULT_MASTER_OWNER_DYNAMIC_CHANNEL_PERMISSIONS
                ),
                ...this.getChannelDefaultInheritedProperties( master.channel )
            } )
            .catch( ( e: any ) => this.logger.error( this.resetChannel, "", e ) )
            .then( () => true );

        if ( success ) {
            await this.log( initiator, channel, this.resetChannel, "done", {} );

            if ( options.includePrimaryMessage ) {
                const { dynamicChannelPrimaryMessageTitle, dynamicChannelPrimaryMessageDescription } =
                    getNaming();

                // TODO: `UserMasterChannelDataModel.$.setPrimaryMessageDefaults`
                // await UserChannelDataModelV3.$.setPrimaryMessage( userOwnerId, master.db.id, {
                //     title: dynamicChannelPrimaryMessageTitle,
                //     description: dynamicChannelPrimaryMessageDescription,
                // } );

                await UserMasterChannelDataModel.$.setPrimaryMessage( userOwnerId, master.db.id, {
                    title: dynamicChannelPrimaryMessageTitle,
                    description: dynamicChannelPrimaryMessageDescription
                } );
            }

            const currentChannelState = await this.getChannelConfiguration( channel, userOwnerId, master.db.id, options );

            result.oldState = previousChannelState;
            result.newState = currentChannelState;

            const userData: Partial<MasterChannelUserDataInterface> = {
                dynamicChannelName: currentChannelState.name,
                dynamicChannelUserLimit: currentChannelState.userLimit,
                dynamicChannelState: currentChannelState.state,
                dynamicChannelVisibilityState: currentChannelState.visibilityState,
                dynamicChannelAllowedUserIds: currentChannelState.allowedUserIds,
                dynamicChannelBlockedUserIds: currentChannelState.blockedUserIds
            };

            if ( options.includeRegion ) {
                userData.dynamicChannelRegion = currentChannelState.region;
            }

            // The generator's own bitrate is already back on the channel - reset writes the
            // inherited properties - so this is the preference catching up with it. Left out, the
            // next channel this owner opens comes back at the bitrate they reset away from.
            if ( options.includeBitrate ) {
                userData.dynamicChannelBitrate = currentChannelState.bitrate;
            }

            await UserMasterChannelDataModel.$.setDataByDynamicChannel( initiator.user.id, channel, userData );

            this.editPrimaryMessageDebounce( channel );
        } else {
            await this.log( initiator, channel, this.resetChannel, "error", {} );
        }

        return result;
    }

    public async addUserAccess(
        initiator: MessageComponentInteraction<"cached">,
        channel: VoiceChannel,
        member: GuildMember,
        permissions: PermissionsBitField
    ): Promise<AddStatus> {
        let result: AddStatus = "error";

        if ( member.id === channel.client.user.id ) {
            result = "action-on-bot-user";

            await this.log( initiator, channel, this.addUserAccess, result, { member, permissions } );

            return result;
        }

        // Grant his self.
        if ( member.id === initiator.user.id ) {
            result = "self-grant";

            await this.log( initiator, channel, this.addUserAccess, result, { member, permissions } );

            return result;
        }

        // Already granted.
        if ( channel.permissionOverwrites.cache.get( member.id )?.allow.has( permissions ) ) {
            result = "already-granted";

            await this.log( initiator, channel, this.addUserAccess, result, { member, permissions } );

            return result;
        }

        // Transfer permissions to options.
        const permissionsOptions: PermissionOverwriteOptions = {};
        for ( const permission of permissions.toArray() ) {
            permissionsOptions[ permission ] = true;
        }

        await channel.permissionOverwrites
            .create( member, permissionsOptions )
            .then( () => ( result = "success" ) )
            .catch( ( e: any ) => this.logger.error( this.addUserAccess, "", e ) );

        if ( "error" !== result ) {
            await this.updateUserDataPermissionLists( initiator as Interaction, channel );
        }

        await this.log( initiator, channel, this.addUserAccess, result, { member, permissions } );

        return result;
    }

    public async editUserAccess(
        initiator: MessageComponentInteraction<"cached">,
        channel: VoiceChannel,
        member: GuildMember,
        permissions: PermissionsBitField,
        state: boolean
    ): Promise<EditStatus> {
        let result: EditStatus = "error";

        if ( member.id === channel.client.user.id ) {
            result = "action-on-bot-user";

            await this.log( initiator, channel, this.editUserAccess, result, { member, permissions, state } );

            return result;
        }

        // Edit his self.
        if ( member.id === initiator.user.id ) {
            result = "self-edit";

            await this.log( initiator, channel, this.editUserAccess, result, { member, permissions, state } );

            return result;
        }

        if ( ! state && await this.isChannelStaffMember( channel, member ) ) {
            result = "action-on-staff-user";

            await this.log( initiator, channel, this.editUserAccess, result, { member, permissions, state } );

            return result;
        }

        // Check if permissions are already set.
        const alreadyHave =
            ( state && channel.permissionOverwrites.cache.get( member.id )?.allow.has( permissions ) ) ||
                            ( !state && channel.permissionOverwrites.cache.get( member.id )?.deny.has( permissions ) );

        if ( alreadyHave ) {
            result = "already-have";

            await this.log( initiator, channel, this.editUserAccess, result, { member, permissions, state } );

            return result;
        }

        // Transform permissions to options.
        const permissionsOptions: PermissionOverwriteOptions = {};
        for ( const permission of permissions.toArray() ) {
            permissionsOptions[ permission ] = state;
        }

        await channel.permissionOverwrites
            .edit( member, permissionsOptions )
            .then( () => ( result = "success" ) )
            .catch( ( e: any ) => this.logger.error( this.editUserAccess, "", e ) );

        if ( "error" !== result ) {
            await this.updateUserDataPermissionLists( initiator as Interaction, channel );
        }

        await this.log( initiator, channel, this.editUserAccess, result, { member, permissions, state } );

        return result;
    }

    public async removeUserAccess(
        initiator: MessageComponentInteraction<"cached">,
        channel: VoiceChannel,
        member: GuildMember,
        force = false
    ): Promise<RemoveStatus> {
        let result: RemoveStatus = "error";

        if ( member.id === channel.client.user.id ) {
            result = "action-on-bot-user";

            await this.log( initiator, channel, this.removeUserAccess, result, { member, force } );

            return result;
        }

        // Grant his self.
        if ( member.id === initiator.user.id ) {
            result = "self-deny";

            await this.log( initiator, channel, this.removeUserAccess, result, { member, force } );

            return result;
        }

        // Not even granted.
        if ( !channel.permissionOverwrites.cache.has( member.id ) ) {
            result = "not-in-the-list";

            await this.log( initiator, channel, this.removeUserAccess, result, { member, force } );

            return result;
        }

        // Check if user permissions are set to deny.
        if (
            !force &&
                            channel.permissionOverwrites.cache.get( member.id )?.deny.has( DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS )
        ) {
            result = "user-blocked";

            await this.log( initiator, channel, this.removeUserAccess, result, { member, force } );

            return result;
        }

        await channel.permissionOverwrites
            .delete( member )
            .then( () => ( result = "success" ) )
            .catch( ( e: any ) => this.logger.error( this.removeUserAccess, "", e ) );

        if ( "error" !== result ) {
            await this.updateUserDataPermissionLists( initiator as Interaction, channel );
        }

        await this.log( initiator, channel, this.removeUserAccess, result, { member, force } );

        return result;
    }

    public async kickUser(
        initiator: MessageComponentInteraction<"cached">,
        channel: VoiceChannel,
        member: GuildMember
    ): Promise<ActStatus> {
        let result: ActStatus = "error";

        if ( member.id === channel.client.user.id ) {
            result = "action-on-bot-user";

            await this.log( initiator, channel, this.kickUser, result, { member } );

            return result;
        }

        // Kick his self.
        if ( member.id === initiator.user.id ) {
            result = "self-action";

            await this.log( initiator, channel, this.kickUser, result, { member } );

            return result;
        }

        if ( await this.isChannelStaffMember( channel, member ) ) {
            result = "action-on-staff-user";

            await this.log( initiator, channel, this.kickUser, result, { member } );

            return result;
        }

        // Check if a member is in the channel.
        if ( !channel.members.has( member.id ) ) {
            result = "not-in-the-list";

            await this.log( initiator, channel, this.kickUser, result, { member } );

            return result;
        }

        await member.voice
            .setChannel( null )
            .then( () => ( result = "success" ) )
            .catch( ( e: any ) => this.logger.error( this.kickUser, "", e ) );

        await this.log( initiator, channel, this.kickUser, result, { member } );

        return result;
    }

    public isPrimaryMessage( message: Message<true> | undefined ) {
        // TODO: Find better way to check if message is primary.
        return (
            message?.author?.id === this.services.appService.getClient().user.id &&
                            message?.embeds?.[ 0 ]?.title?.at( 0 ) === "༄"
        );
    }

    public async isChannelOwner( ownerId: string | undefined, channelId: string ) {
        this.logger.debug( this.isChannelOwner, `Channel id: '${ channelId }' - Checking if owner id: '${ ownerId }'` );

        if ( !ownerId ) {
            this.logger.error(
                this.isChannelOwner,
                `Channel id: '${ channelId }' - Could not find owner id: '${ ownerId }'`
            );
            return false;
        }

        // Check if an owner left the channel.
        const dynamicChannelDB = await ChannelModel.$.getByChannelId( channelId );
        if ( !dynamicChannelDB ) {
            this.logger.error(
                this.isChannelOwner,
                `Channel id: '${ channelId }' - Could not find dynamic channel in database`
            );
            return false;
        }

        return dynamicChannelDB.userOwnerId === ownerId;
    }

    private async getVerifiedRoles( dynamicChannel: VoiceBasedChannel ) {
        const roles = [],
            masterChannelDB = await ChannelModel.$.getMasterByDynamicChannelId( dynamicChannel.id );

        if ( masterChannelDB ) {
            const verifiedRoles =
                ( await MasterChannelDataManager.$.getChannelVerifiedRoles( masterChannelDB, dynamicChannel.guildId ) ) ||
                                [];

            // If we found verified roles, use them
            if ( verifiedRoles.length > 0 ) {
                roles.push( ...verifiedRoles );
            } else {
                // Otherwise, fallback to the guild's everyone role
                roles.push( dynamicChannel.guild.roles.everyone.id );
            }
        } else {
            roles.push( dynamicChannel.guild.roles.everyone.id );
        }

        return roles;
    }

    /**
     * Function getStateRoles() :: The roles a privacy state change is written onto.
     *
     * The audience minus the staff roles. A role can be both, and being staff is the promise that
     * no state ever shuts it out, so writing the state deny onto it would take away the very thing
     * the staff list grants. Its overwrite is left as the staff grant put it.
     */
    private async getStateRoles( dynamicChannel: VoiceBasedChannel ) {
        const roles = await this.getVerifiedRoles( dynamicChannel ),
            masterChannelDB = await ChannelModel.$.getMasterByDynamicChannelId( dynamicChannel.id );

        if ( ! masterChannelDB ) {
            return roles;
        }

        const staffRoles = await MasterChannelDataManager.$.getChannelStaffRoles( masterChannelDB, dynamicChannel.guildId );

        if ( ! staffRoles.length ) {
            return roles;
        }

        return roles.filter( ( roleId ) => ! staffRoles.includes( roleId ) );
    }

    /**
     * Function isChannelStaffMember() :: Tells whether the member holds one of the master channel's
     * staff roles.
     *
     * A member level deny outranks a role level allow in discord's resolution, so the staff grant
     * written at creation does not survive an owner blocking that member by hand. The owner facing
     * actions have to refuse instead.
     */
    private async isChannelStaffMember( dynamicChannel: VoiceBasedChannel, member: GuildMember ) {
        const masterChannelDB = await ChannelModel.$.getMasterByDynamicChannelId( dynamicChannel.id );

        if ( ! masterChannelDB ) {
            return false;
        }

        const staffRoles = await MasterChannelDataManager.$.getChannelStaffRoles( masterChannelDB, dynamicChannel.guildId );

        return staffRoles.some( ( roleId ) => member.roles.cache.has( roleId ) );
    }

    private getDeniedFlagCount( channel: VoiceBasedChannel, roles: string[], flag: bigint ) {
        let count = 0;

        for ( const roleId of roles ) {
            const permissions = channel.permissionOverwrites.cache.get( roleId );

            if ( permissions?.deny.has( flag ) ) {
                count++;
            }
        }

        return count;
    }

    private async isVerifiedRolesDeniedFlag( channel: VoiceBasedChannel, flag: bigint ) {
        return this.isRolesDeniedFlag( channel, await this.getVerifiedRoles( channel ), flag );
    }

    /**
     * Function isRolesDeniedFlag() :: Tells whether the flag is denied for every one of the given
     * roles that carries an overwrite at all.
     *
     * Roles without an explicit overwrite are ignored, and a channel where none of them has one is
     * not denied - it is public by default.
     */
    private isRolesDeniedFlag( channel: VoiceBasedChannel, roles: string[], flag: bigint ) {
        const rolesWithOverrides = roles.filter( ( roleId ) => channel.permissionOverwrites.cache.has( roleId ) );

        if ( ! rolesWithOverrides.length ) {
            return false;
        }

        return this.getDeniedFlagCount( channel, rolesWithOverrides, flag ) === rolesWithOverrides.length;
    }

    private async updateUserDataPermissionLists( initiator: Interaction, channel: VoiceChannel ) {
        const allowedUsers = await this.getChannelUserIdsWithPermissionState(
            channel,
            DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS,
            true,
            true
        );

        const blockedUsers = await this.getChannelUserIdsWithPermissionState(
            channel,
            DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS,
            false,
            true
        );

        await UserMasterChannelDataModel.$.setDataByDynamicChannel( initiator.user.id, channel, {
            dynamicChannelAllowedUserIds: allowedUsers,
            dynamicChannelBlockedUserIds: blockedUsers
        } );
    }

    private async log(
        initiator:
            | ModalSubmitInteraction<"cached">
            | MessageComponentInteraction<"cached">
            | CommandInteraction<"cached">
            | undefined,
        channel: VoiceChannel,
        caller: Function,
        action: string,
        meta: any
    ) {
        const initiatorDisplayName = initiator?.member.displayName || "not provided";

        let masterChannelId = "";

        let message = "";

        const adminLogSuffix = `'${ channel.name }'`,
            ownerLogSuffix = `${ adminLogSuffix } '${ channel.guild.name }' (${ channel.guild?.memberCount }) '${ channel.id }' '${ channel.guildId }'`;

        switch ( caller ) {
            case this.onLeaveDynamicChannel:
                message = `➖ Dynamic channel has been **deleted**, owner: \`${ meta.ownerDisplayName }\``;
                break;

            case this.onLeaveDynamicChannelEmpty:
                message = `➖ Dynamic channel has been **deleted**, owner: \`${ meta.ownerDisplayName }\``;
                break;

            case this.createDynamicChannel:
                masterChannelId = channel.id;

                message = `➕  Dynamic channel has been **created**, owner: \`${ meta.ownerDisplayName }\``;
                break;

            case this.editChannelName:
                switch ( action as "badword" | "limited" | "success" ) {
                    case "badword":
                        message = `✏️ \`${ initiatorDisplayName }\` tried to edit channel name from \`${ meta.oldChannelName }\` to \`${ meta.newChannelName }\` but failed 🙅 due bad-word: \`${ meta.result.badword }\``;
                        break;

                    case "limited":
                        message = `✏️ \`${ initiatorDisplayName }\` tried to edit channel name from \`${ meta.oldChannelName }\` to \`${ meta.newChannelName }\` but failed due rate limit, changed names too fast`;
                        break;

                    case "success":
                        message = `✏️ \`${ initiatorDisplayName }\` edited channel name from \`${ meta.oldChannelName }\` to \`${ meta.newChannelName }\``;
                        break;
                }
                break;

            case this.editUserLimit:
                if ( !meta.result ) {
                    message = `✋ \`${ initiatorDisplayName }\` tried to edit user limit but failed due unknown error`;
                    break;
                }

                message = `✋ \`${ initiatorDisplayName }\` edited user limit from \`${ meta.oldLimit }\` to \`${ meta.newLimit }\``;
                break;

            case this.editChannelState:
                if ( !meta.result ) {
                    message = `🌐/🚫 \`${ initiatorDisplayName }\` tried to set channel state but failed due unknown error`;
                    break;
                }

                switch ( action as ChannelState ) {
                    case "public":
                        message = `🌐 \`${ initiatorDisplayName }\` set channel to **public**`;
                        break;

                    case "private":
                        message = `🚫 \`${ initiatorDisplayName }\` set channel to **private**`;
                        break;
                }
                break;

            case this.editChannelVisibilityState:
                if ( !meta.result ) {
                    message = `🐵️/🙈 \`${ initiatorDisplayName }\` tried to set channel visibility but failed due unknown error`;
                    break;
                }

                switch ( action as ChannelVisibilityState ) {
                    case "shown":
                        message = `🐵️ \`${ initiatorDisplayName }\` set channel to visibility **shown**`;
                        break;

                    case "hidden":
                        message = `🙈 \`${ initiatorDisplayName }\` set channel to visibility **hidden**`;
                        break;
                }
                break;

            case this.editChannelPrivacyState:
                if ( meta.isUnchanged ) {
                    message = `🐵️/🙈/🌐/🚫 \`${ initiatorDisplayName }\` picked **${ action }**, which the channel already was - nothing changed`;
                    break;
                }

                if ( !meta.result ) {
                    message = `🐵️/🙈/🌐/🚫 \`${ initiatorDisplayName }\` tried to set channel privacy state but failed due unknown error`;
                    break;
                }

                switch ( action as ChannelPrivacyState ) {
                    case "shown":
                    case "hidden":
                        await this.log( initiator, channel, this.editChannelVisibilityState, action, meta );
                        break;

                    case "public":
                    case "private":
                        await this.log( initiator, channel, this.editChannelState, action, meta );
                        break;
                }

                // The line was written by the call above. Falling through went on to log an empty
                // message: a blank admin line, and a bare "❯❯" embed in the server's logs channel.
                return;

            case this.editChannelRegion:
                if ( !meta.result ) {
                    message = `🌍 \`${ initiatorDisplayName }\` tried to set channel region but failed due unknown error`;
                    break;
                }

                message = `🌍 \`${ initiatorDisplayName }\` set channel region to **${ action }**`;
                break;

            case this.editChannelBitrate:
                if ( !meta.result ) {
                    message = `🎚 \`${ initiatorDisplayName }\` tried to set channel bitrate but failed due unknown error`;
                    break;
                }

                message = `🎚 \`${ initiatorDisplayName }\` set channel bitrate to **${ action } kbps**`;
                break;

            case this.editChannelOwner:
                const previousOwner = meta.previousOwner?.displayName || "unknown",
                    newOwner = meta.newOwner?.displayName || "unknown";

                switch ( action as "claim" | "transfer" ) {
                    case "claim":
                        message = `😈 \`${ newOwner }\` has been claimed **ownership** of channel`;

                        if ( previousOwner === newOwner ) {
                            message += " the same owner, just reclaimed his channel";
                        } else {
                            message += ` \`${ previousOwner }\` is not channel owner anymore`;
                        }
                        break;

                    case "transfer":
                        message = `🔀 \`${ previousOwner }\` has been transfer **ownership** of channel to \`${ newOwner }\``;
                        break;
                }
                break;

            case this.clearChat:
                switch ( meta.result.code ) {
                    case "nothing-to-delete":
                        message = `🧹 \`${ initiatorDisplayName }\` trying to clear chat but there are no message to delete`;
                        break;

                    case "success":
                        message = `🧹 \`${ initiatorDisplayName }\` clear chat has been successfully cleared **${ meta.result.deletedCount }** messages`;
                        break;

                    default:
                        message = `🧹 \`${ initiatorDisplayName }\` trying to clear chat but it failed due unknown error`;
                }
                break;

            case this.resetChannel:
                switch ( action as "vote" | "done" | "error" ) {
                    case "error":
                        message = `🔄 \`${ initiatorDisplayName }\` tried to reset channel but failed due unknown error`;
                        break;

                    case "vote":
                        message = `🔄 \`${ initiatorDisplayName }\` requested to vote for using premium feature`;
                        break;

                    case "done":
                        message = `🔄 \`${ initiatorDisplayName }\` reset channel has been successfully **restored** the channel`;
                        break;
                }
                break;

            case this.addUserAccess:
                if ( DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS === meta.permissions ) {
                    // Blocking user access.
                    const tryingPrefix = `☝️ \`${ initiatorDisplayName }\` trying grant user access on: \`${ meta.member.displayName }\``;

                    switch ( action as AddStatus ) {
                        case "error":
                            message = `${ tryingPrefix } - Failed due unknown error`;
                            break;

                        case "action-on-bot-user":
                            message = `${ tryingPrefix } - Nothing done, doing that on **VoiceChannels** are not allowed`;
                            break;

                        case "self-grant":
                            message = `${ tryingPrefix } - Nothing done, cannot do that on his **self**`;
                            break;

                        case "already-granted":
                            message = `${ tryingPrefix } - Nothing done, **already** granted`;
                            break;

                        case "success":
                            message = `☝️ \`${ initiatorDisplayName }\` has **granted** access for: \`${ meta.member.displayName }\``;
                            break;
                    }
                } else {
                    message = "Unknown error when trying to edit user access.";
                }
                break;

            case this.editUserAccess:
                // `state` is what the caller asked for: true grants, false blocks. Only the blocking
                // half was ever described here, so every grant fell past it into the `else` and was
                // logged as "Unknown error when trying to edit user access" - including the ones that
                // worked. The v3 permissions menu grants through this path, so that was every grant
                // the admin log has ever reported.
                if ( meta.state && DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS === meta.permissions ) {
                    // Granting user access.
                    const tryingPrefix = `☝️ \`${ initiatorDisplayName }\` trying grant user access on: \`${ meta.member.displayName }\``;

                    switch ( action as EditStatus ) {
                        case "error":
                            message = `${ tryingPrefix } - Failed due unknown error`;
                            break;

                        case "action-on-bot-user":
                            message = `${ tryingPrefix } - Nothing done, doing that on **VoiceChannels** are not allowed`;
                            break;

                        case "action-on-staff-user":
                            message = `${ tryingPrefix } - Nothing done, the user holds a **staff role**`;
                            break;

                        case "self-edit":
                            message = `${ tryingPrefix } - Nothing done, cannot do that on his **self**`;
                            break;

                        case "already-have":
                            message = `${ tryingPrefix } - Nothing done, **already** granted`;
                            break;

                        case "success":
                            message = `☝️ \`${ initiatorDisplayName }\` has **granted** access for: \`${ meta.member.displayName }\``;
                            break;
                    }
                } else if ( !meta.state && DEFAULT_DYNAMIC_CHANNEL_GRANTED_PERMISSIONS === meta.permissions ) {
                    // Blocking user access.
                    const tryingPrefix = `🫵 \`${ initiatorDisplayName }\` trying block user access on: \`${ meta.member.displayName }\``;

                    switch ( action as EditStatus ) {
                        case "error":
                            message = `${ tryingPrefix } - Failed due unknown error`;
                            break;

                        case "action-on-bot-user":
                            message = `${ tryingPrefix } - Nothing done, doing that on **VoiceChannels** are not allowed`;
                            break;

                        case "action-on-staff-user":
                            message = `${ tryingPrefix } - Nothing done, the user holds a **staff role**`;
                            break;

                        case "self-edit":
                            message = `${ tryingPrefix } - Nothing done, cannot do that on his **self**`;
                            break;

                        case "already-have":
                            message = `${ tryingPrefix } - Nothing done, **already** blocked`;
                            break;

                        case "success":
                            message = `🫵 \`${ initiatorDisplayName }\` has **blocked** access for: \`${ meta.member.displayName }\``;
                            break;
                    }
                } else {
                    message = "Unknown error when trying to edit user access.";
                }
                break;

            case this.removeUserAccess:
                const emoji = meta.force ? "🤙" : "👇",
                    context = meta.force ? "un-blocking" : "removing",
                    tryingPrefix = `${ emoji } \`${ initiatorDisplayName }\` trying ${ context } user access on: \`${ meta.member.displayName }\``;

                switch ( action as RemoveStatus ) {
                    case "error":
                        message = `${ tryingPrefix } - Failed due unknown error`;
                        break;

                    case "action-on-bot-user":
                        message = `${ tryingPrefix } - Nothing done, doing that on **VoiceChannels** are not allowed`;
                        break;

                    case "self-deny":
                        message = `${ tryingPrefix } - Nothing done, cannot do that on his **self**`;
                        break;

                    case "not-in-the-list":
                        message = `${ tryingPrefix } - Nothing done, the user permissions **already** clear`;
                        break;

                    case "user-blocked":
                        message = `${ tryingPrefix } - Nothing done, the user is **blocked**`;
                        break;

                    case "success":
                        message = `${ emoji } \`${ initiatorDisplayName }\` **${ context }** access for: \`${ meta.member.displayName }\` succeeded`;
                        break;
                }
                break;

            case this.kickUser:
                const tryingKickPrefix = `👢 \`${ initiatorDisplayName }\` trying kick user: \`${ meta.member.displayName }\``;

                switch ( action as ActStatus ) {
                    case "error":
                        message = `${ tryingKickPrefix } - Failed due unknown error`;
                        break;

                    case "action-on-bot-user":
                        message = `${ tryingKickPrefix } - Nothing done, doing that on **VoiceChannels** are not allowed`;
                        break;

                    case "action-on-staff-user":
                        message = `${ tryingKickPrefix } - Nothing done, the user holds a **staff role**`;
                        break;

                    case "self-action":
                        message = `${ tryingKickPrefix } - Nothing done, cannot do that on his **self**`;
                        break;

                    case "not-in-the-list":
                        message = `${ tryingKickPrefix } - Nothing done, the user not in the **channel**`;
                        break;

                    case "success":
                        message = `👢 \`${ initiatorDisplayName }\` has **kicked** user: \`${ meta.member.displayName }\``;
                }
                break;

            default:
                this.logger.error(
                    caller,
                    `Guild id:${ channel.guildId }, channel id: \`${ channel.id }\` - Unknown caller: \`${ caller.name }\``
                );
        }

        // Replace words that wrapped with **%word%** and wrap it with `pc.bold` for console.
        const messageForConsole = message
            .replace( /\*\*(.*?)\*\*/g, ( _match, p1 ) => pc.bold( p1 ) )
        // Replace words that wrapped with `` and wrap it with `pc.red` for console.
            .replace( /`(.*?)`/g, ( _match, p1 ) => pc.red( `"${ p1 }"` ) );

        this.logger.admin( caller, `${ messageForConsole } - ${ ownerLogSuffix }` );

        const masterChannelDB = masterChannelId
            ? await ChannelModel.$.getByChannelId( masterChannelId )
            : await ChannelModel.$.getMasterByDynamicChannelId( channel.id );

        if ( !masterChannelDB ) {
            this.logger.error(
                this.log,
                `Guild id:${ channel.guildId }, channel id: \`${ channel.id }\` - Cannot find master channel DB`
            );
            return;
        }

        await this.logInChannelDebounce( masterChannelDB, channel, message );
    }

    private async logInChannelDebounce(
        masterChannelDB: ChannelExtended,
        channel: VoiceChannel,
        message: string,
        defaultDebounceDelay = 3000
    ) {
        const logsChannelId = await MasterChannelDataManager.$.getChannelLogsChannelId( masterChannelDB );

        if ( !logsChannelId ) {
            return;
        }

        const logsChannel = channel.guild.channels.cache.get( logsChannelId ) as TextChannel;

        if ( !logsChannel ) {
            await MasterChannelDataManager.$.setChannelLogsChannel( masterChannelDB, null, false );

            this.logger.error(
                this.log,
                `Guild id:${ channel.guildId }, channel id: \`${ channel.id }\` - Cannot find logs channel`
            );
            return;
        }

        const embedBuilder = new EmbedBuilder();

        embedBuilder.setTimestamp( new Date() );
        embedBuilder.setDescription( "❯❯ " + message );
        embedBuilder.setColor( VERTIX_DEFAULT_COLOR_BRAND );
        embedBuilder.setFooter( {
            text: `Channel: \`${ channel.name }\` masterChannelId: \`${ masterChannelDB.channelId }\``
        } );

        const mapItem = this.logInChannelDebounceMap.get( logsChannelId );

        if ( !mapItem ) {
            this.logInChannelDebounceMap.set( logsChannel.id, {
                masterChannelDB,
                logsChannel,
                embeds: [ embedBuilder ],
                timer: setTimeout( this.logEmbeds.bind( this, logsChannelId ), defaultDebounceDelay )
            } );

            return;
        }

        clearTimeout( mapItem.timer );

        /**
         * If embeds reach 10, send them and reset the timer.
         *
         * Asked for by the logs channel, which is what the buffer is filed under - it used to be
         * asked for by the room the line was about, which is a key nothing was ever stored at. So
         * this found nothing, logged that it had found nothing, and returned without sending: the
         * buffer never emptied here, and the only thing that ever emptied it was the timer, which
         * every new line pushed further away.
         *
         * Discord takes ten embeds in a message and no more, so a busy generator eventually handed
         * it more than it takes. That send throws, and the catch below reads a failed send as a
         * logs channel that is no good any more - so it unsets the one the guild configured.
         */
        if ( mapItem.embeds.length >= 10 ) {
            await this.logEmbeds( logsChannelId );
        }

        // Push embed and reset timer.
        mapItem.embeds.push( embedBuilder );

        mapItem.timer = setTimeout( this.logEmbeds.bind( this, logsChannelId ), defaultDebounceDelay );
    }

    private async logEmbeds( logsChannelId: string ) {
        const mapItem = this.logInChannelDebounceMap.get( logsChannelId );

        if ( !mapItem ) {
            this.logger.error( this.log, `Cannot find map item for logs channel id: \`${ logsChannelId }\`` );
            return;
        }

        if ( !mapItem.embeds.length ) {
            return;
        }

        const { masterChannelDB, logsChannel, embeds } = mapItem;

        await logsChannel.send( { embeds } ).catch( async( error: DiscordAPIError ) => {
            this.logger.error( this.log, "", error );

            if ( !LOGS_CHANNEL_UNUSABLE_ERRORS.includes( error?.code as number ) ) {
                return;
            }

            this.logger.admin(
                this.logEmbeds,
                `❯❯ Unset log channel - masterChannelId: "${ masterChannelDB.channelId }" ` +
                    `reason: "${ error.code }"`
            );

            await MasterChannelDataManager.$.setChannelLogsChannel( masterChannelDB, null, false );
        } );

        // Cleared whether or not it went. Held onto, a channel that keeps refusing would gather
        // lines until the send carried more embeds than discord takes - which is the failure this
        // whole path had until recently, and it would arrive back through the door it left by.
        mapItem.embeds = [];
    }

    private async editChannelNameInternal(
        channel: VoiceChannel,
        newChannelName: string
    ): Promise<IDynamicEditChannelNameInternalResult> {
        const result: IDynamicEditChannelNameInternalResult = {
            code: DynamicEditChannelNameInternalResultCode.Error
        };

        const promise = fetch( "https://discord.com/api/v10/" + Routes.channel( channel.id ), {
            method: "PATCH",
            headers: {
                Authorization: `Bot ${ gToken }`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify( {
                name: newChannelName
            } )
        } );

        const editResult: APIPartialChannel | RESTRateLimit = await promise
            .then( ( response ) => response.json() )
            .catch( ( error ) => this.logger.error( this.editChannelName, "", error ) );

        if ( "retry_after" in editResult ) {
            result.code = DynamicEditChannelNameInternalResultCode.RateLimit;
            result.retryAfter = editResult.retry_after;
        } else if ( "type" in editResult ) {
            result.code = DynamicEditChannelNameInternalResultCode.Success;
        }

        return result;
    }

    public async refreshControlPanels( client: Client<true>, chunkSize = 5, messageFetchLimit = 100 ) {
        this.logger.info( this.refreshControlPanels, "Starting control panels refresh..." );

        // One query for every generator there is, rather than one per guild. Guilds with no
        // generator - which is most of them - are then never visited at all, instead of each
        // costing a round trip to be told it has nothing.
        const mastersByGuild = await ChannelModel.$.getAllMastersByGuild();

        // A guild with a generator row the bot is no longer in drops out here: the row outlives the
        // kick, and there is nothing to draw a panel on.
        const guilds = [ ... mastersByGuild.keys() ]
            .map( ( guildId ) => client.guilds.cache.get( guildId ) )
            .filter( ( guild ): guild is Guild => undefined !== guild );

        // `guild.shardId` is what discord.js computes from the guild's own id, so a cache holding
        // guilds belonging to a shard this process did not ask for says the split did not happen -
        // and says it in a way the total on its own cannot.
        const byShard = new Map<number, number>();

        for ( const guild of client.guilds.cache.values() ) {
            byShard.set( guild.shardId, ( byShard.get( guild.shardId ) ?? 0 ) + 1 );
        }

        const shardBreakdown = [ ... byShard ]
            .sort( ( [ a ], [ b ] ) => a - b )
            .map( ( [ shardId, count ] ) => `${ shardId }:${ count }` )
            .join( " " );

        this.logger.info(
            this.refreshControlPanels,
            `Refreshing ${ guilds.length } guild(s) that have a generator, of ${ client.guilds.cache.size } ` +
            `the bot is in (by shard - ${ shardBreakdown || "none" })`
        );

        // The ids themselves, because a count cannot show two processes holding the *same* guild -
        // and that overlap, not the total, is what makes two bots answer one server. Capped: this
        // is a diagnostic for a handful of guilds, and a bot with thousands should not put them all
        // on one line.
        const cachedIds = [ ... client.guilds.cache.keys() ];

        this.logger.info(
            this.refreshControlPanels,
            `Guilds held: ${ cachedIds.slice( 0, GUILD_ID_LOG_LIMIT ).join( "," ) }` +
            ( cachedIds.length > GUILD_ID_LOG_LIMIT ? ` (+${ cachedIds.length - GUILD_ID_LOG_LIMIT } more)` : "" )
        );

        for ( let i = 0; i < guilds.length; i += chunkSize ) {
            const chunk = guilds.slice( i, i + chunkSize );

            await Promise.all( chunk.map( ( guild ) =>
                this.refreshControlPanelsForGuild( guild, messageFetchLimit, mastersByGuild.get( guild.id ) )
            ) );
        }

        this.logger.info( this.refreshControlPanels, "Control panels refresh completed." );
    }

    public async refreshControlPanelsForGuild(
        guild: Guild,
        messageFetchLimit = 100,
        knownMasterChannels?: ChannelExtended[]
    ) {
        // The startup pass has already read every generator in one query and hands this guild's in.
        // A caller that has not - the language screen redrawing one guild, say - still gets the
        // per-guild read.
        const masterChannels = knownMasterChannels ?? await ChannelModel.$.getMasters( guild.id );
        let refreshedCount = 0;

        for ( const masterChannelDB of masterChannels ) {
            if ( await this.refreshControlPanel( guild, masterChannelDB, messageFetchLimit ) ) {
                refreshedCount++;
            }
        }

        if ( refreshedCount > 0 ) {
            this.logger.info(
                this.refreshControlPanelsForGuild,
                `Guild '${ guild.name }' (${ guild.id }) - Refreshed ${ refreshedCount } control panel(s).`
            );
        }
    }

    /**
     * Function refreshGeneratorButtons() :: Put a generator's new button set on screen.
     *
     * Buttons live in two places at once: the control panel beside the generator, which carries the
     * default set, and the message inside every channel already open, which carries the set that
     * channel was created with. Neither re-reads the set on its own, so redrawing one and not the
     * other leaves a surface offering buttons the generator no longer has.
     *
     * Both places an edit can come from - the dashboard and the buttons screen inside discord - go
     * through here, so the two cannot drift on what gets redrawn. A role's set never reaches the
     * panel, which is what `includePanel` is for.
     */
    public async refreshGeneratorButtons(
        guild: Guild,
        masterChannelDB: ChannelExtended,
        includePanel = true
    ): Promise<void> {
        if ( includePanel ) {
            await this.refreshControlPanel( guild, masterChannelDB )
                .catch( ( error ) => this.logger.error( this.refreshGeneratorButtons, "", error ) );
        }

        // The buttons screen builds a record carrying only the id it was given, and refreshing on
        // a missing channel id would widen this to every channel in the guild.
        const channelId = masterChannelDB.channelId
            ?? ( await ChannelModel.$.getById( masterChannelDB.id ) )?.channelId;

        if ( ! channelId ) {
            this.logger.warn(
                this.refreshGeneratorButtons,
                `Master channel '${ masterChannelDB.id }' has no channel id, skipping channel refresh`
            );
            return;
        }

        await this.refreshDynamicChannelMessages( guild, channelId );
    }

    /**
     * Function refreshControlPanel() :: Redraws one master channel's control panel.
     *
     * The panel belongs to the master channel rather than to any owner, so it always carries the
     * default set - which is why editing that set has to redraw it, and editing a role's set has
     * no effect on it at all.
     *
     * A panel that would be drawn exactly as it was last drawn is left alone. Every restart used to
     * fetch and edit every panel, a pair of discord requests per generator whether or not anything
     * on it had changed; the drawing is now worked out in memory first, and only a panel with
     * something new to show pays for them. The price is that a panel somebody deleted by hand is
     * not put back until something about it changes.
     *
     * Returns whether the panel was drawn - false when there was nowhere to draw it, and when what
     * it would show is what it already shows.
     */
    public async refreshControlPanel(
        guild: Guild,
        masterChannelDB: ChannelExtended,
        messageFetchLimit = 100
    ): Promise<boolean> {
        const settings = await MasterChannelDataManager.$.getAllSettings( masterChannelDB );
        const controlChannelId = settings.dynamicChannelControlChannelId;

        if ( !controlChannelId ) {
            return false;
        }

        const controlChannel = guild.channels.cache.get( controlChannelId ) ??
            await guild.channels.fetch( controlChannelId ).catch( () => null );

        if ( !controlChannel || controlChannel.type !== ChannelType.GuildText ) {
            return false;
        }

        const isV3 = masterChannelDB.version === VERSION_UI_V3;

        const panelAdapterName = isV3
            ? "VertixBot/UI-V3/DynamicChannelPanelAdapter"
            : "VertixBot/UI-V2/DynamicChannelPanelAdapter";

        const panelAdapter = this.services.uiService.get( panelAdapterName );

        if ( !panelAdapter ) {
            return false;
        }

        // The panel belongs to a generator rather than to any channel, so `channelId` is empty and
        // there is nothing for the data source to find a master channel by unless it is named
        // here. Without it the read falls through to every button that exists, and whatever the
        // generator arranged is lost on the way - which is why a panel redrawn at startup came
        // back in one row while a channel created afterwards did not.
        const masterChannelId = masterChannelDB.channelId
            ?? ( await ChannelModel.$.getById( masterChannelDB.id ) )?.channelId;

        // The stored list carries its row divisions inline, so they come out before the ids are
        // looked up - a separator is not a button, and left in it reaches the legend image as an
        // item of its own. Both versions arrange their rows, so both are taken apart here; only
        // the vocabulary of the ids inside differs.
        const stored = splitTemplate( settings.dynamicChannelButtonsTemplate ?? [] );

        const panelArgs: UIArgs = {
            ... ( masterChannelId ? { masterChannelId } : {} ),
            // A v2 set names its buttons by number against a different elements group, so it is
            // handed on as stored rather than filtered against ids it was never written in - the
            // v2 component matches either vocabulary itself.
            dynamicChannelButtonsTemplate: isV3
                ? stored.ids.filter( ( id ) => undefined !== DynamicChannelPrimaryMessageElementsGroup.getById( id ) )
                : stored.ids,
            dynamicChannelButtonsRowBreaks: stored.rowBreaks,
            channelId: ""
        };

        // Drawn in memory the way a fresh send would draw it, which asks discord nothing. Everything
        // that reaches the panel - its buttons, its text, its language, its customization - reaches
        // this drawing too, so any of them changing is a hash that no longer matches.
        const panelHash = this.getControlPanelHash(
            controlChannel.id,
            await panelAdapter.render( controlChannel, panelArgs )
        );

        const storedMessageId = settings.dynamicChannelControlMessageId;

        // Only with an id to go with it: a hash says what the panel shows, the id says which message
        // is showing it, and without that there is nothing to leave alone.
        if ( storedMessageId && panelHash === settings.dynamicChannelControlMessageHash ) {
            return false;
        }

        const client = this.services.appService.getClient();

        // One fetch by id, rather than a hundred messages to find something that never moves. That
        // search was a REST call per generator on every restart, against a global budget of about
        // fifty a second - the last part of startup still proportional to how many generators exist.
        //
        // Asked of discord rather than of the cache, which is what `force` is for. The bot holds no
        // intent that would tell it a message was deleted, so a panel somebody removed stays cached
        // for as long as it keeps being edited - and a fetch by id answers out of the cache first.
        // The edit that followed was then refused as an unknown message on every refresh, and the
        // search below, which is what puts a panel back, was never reached.
        let panelMessage = storedMessageId
            ? await controlChannel.messages.fetch( { message: storedMessageId, force: true } ).catch( () => null )
            : null;

        if ( ! panelMessage ) {
            // Nothing stored yet, or what was stored has since been deleted. The search is kept for
            // both: it is how a generator that predates this gets its id, and how one whose panel
            // somebody removed finds the replacement.
            const messages = await controlChannel.messages.fetch( { limit: messageFetchLimit } );

            panelMessage = messages
                .filter( m => m.author.id === client.user.id )
                .sort( ( a, b ) => a.createdTimestamp - b.createdTimestamp )
                .first() ?? null;
        }

        if ( panelMessage ) {
            await panelAdapter.editMessage( panelMessage, panelArgs );
        } else {
            panelMessage = await panelAdapter.send( controlChannel, panelArgs ) ?? null;
        }

        // Always written once something was drawn: getting this far means the id or the drawing
        // differs from what is stored, and an unchanged panel already returned above without a
        // write - so a restart still does not write a row for every generator.
        if ( panelMessage ) {
            await MasterChannelDataManager.$
                .setChannelControlMessage( masterChannelDB, panelMessage.id, panelHash )
                .catch( ( error ) => this.logger.error( this.refreshControlPanel, "", error ) );
        }

        return true;
    }

    /**
     * Function getControlPanelHash() :: A panel's drawing, reduced to something that can be stored
     * and compared.
     *
     * The channel is part of it, so a panel only counts as unchanged where it was drawn. A generator
     * given a new control channel draws the same thing there, and a drawing alone would match -
     * leaving the stored id pointing into the old channel, and the refresh never looking at the new
     * one.
     */
    private getControlPanelHash( controlChannelId: string, drawing: UIMessageOptions ) {
        return crypto
            .createHash( CONTROL_PANEL_HASH_ALGORITHM )
            .update( controlChannelId )
            .update( JSON.stringify( drawing ) )
            .digest( "hex" );
    }

    /**
     * Handle refresh customization IPC action (called by ManagementIPCService).
     * Invalidates the customization cache and refreshes control panel messages
     * so dashboard-saved embed changes appear immediately on Discord.
     *
     * When guildId is "__default__", invalidates all caches and refreshes all guilds
     * because default customizations serve as the base layer for every guild.
     */
    public async handleRefreshCustomization( data: { guildId: string } ) {
        const { guildId } = data;

        this.logger.log(
            this.handleRefreshCustomization,
            `Refreshing customization for guild ${ guildId }`
        );

        if ( guildId === DEFAULT_CUSTOMIZATION_GUILD_ID ) {
            // Default customizations affect all guilds — invalidate everything
            GuildCustomizationManager.$.invalidateAllCache();

            // Refresh all control panels across all guilds
            const client = this.services.appService.getClient();
            await this.refreshControlPanels( client );

            // Refresh primary messages in all active dynamic channels across all guilds
            for ( const guild of client.guilds.cache.values() ) {
                await this.refreshDynamicChannelMessages( guild );
            }
            return;
        }

        // Invalidate customization cache so next build() reads fresh data from DB
        GuildCustomizationManager.$.invalidateCache( guildId );
        // Also invalidate __default__ since it's merged as a base layer
        GuildCustomizationManager.$.invalidateCache( DEFAULT_CUSTOMIZATION_GUILD_ID );

        this.logger.log(
            this.handleRefreshCustomization,
            `Cache invalidated for guild ${ guildId } and __default__`
        );

        // Refresh control panel messages with updated customization
        const guild = this.services.appService.getClient().guilds.cache.get( guildId );

        if ( guild ) {
            await this.refreshControlPanelsForGuild( guild );

            // Refresh primary messages in all active dynamic channels for this guild
            await this.refreshDynamicChannelMessages( guild );

            this.logger.log(
                this.handleRefreshCustomization,
                `Refreshed control panels and dynamic channel messages for guild ${ guildId }`
            );
        } else {
            this.logger.warn(
                this.handleRefreshCustomization,
                `Guild ${ guildId } not found in cache, skipping panel refresh`
            );
        }
    }

    /**
     * Refresh primary messages in all active dynamic channels for a guild.
     * Called after customization changes so existing channels pick up the new settings.
     *
     * `masterChannelId` - the generator's discord channel id - narrows it to the channels that one
     * generator owns, for an edit that only concerns them. A guild's other generators keep their
     * own sets, so redrawing them would be work with nothing to show for it.
     */
    private async refreshDynamicChannelMessages( guild: Guild, masterChannelId?: string ) {
        try {
            const dynamicChannelsDB = masterChannelId
                ? await ChannelModel.$.getDynamicsByMasterId( guild.id, masterChannelId )
                : await ChannelModel.$.getDynamics( guild.id );

            if ( !dynamicChannelsDB?.length ) {
                return;
            }

            let refreshedCount = 0;

            for ( const channelDB of dynamicChannelsDB ) {
                const channel = guild.channels.cache.get( channelDB.channelId );

                if ( !channel || !channel.isVoiceBased() ) {
                    continue;
                }

                try {
                    await this.editPrimaryMessage( channel as VoiceChannel );
                    refreshedCount++;
                } catch( error ) {
                    this.logger.warn(
                        this.refreshDynamicChannelMessages,
                        `Failed to refresh primary message for channel '${ channelDB.channelId }' in guild '${ guild.id }': ${ error }`
                    );
                }
            }

            if ( refreshedCount > 0 ) {
                this.logger.info(
                    this.refreshDynamicChannelMessages,
                    `Guild '${ guild.name }' (${ guild.id }) - Refreshed ${ refreshedCount } dynamic channel primary message(s).`
                );
            }
        } catch( error ) {
            this.logger.error(
                this.refreshDynamicChannelMessages,
                `Failed to refresh dynamic channel messages for guild '${ guild.id }': ${ error }`
            );
        }
    }

    private async onJoin( args: IChannelEnterGenericArgs ) {
        const { newState } = args;

        if ( await ChannelModel.$.isDynamic( newState.channelId! ) ) {
            await this.onJoinDynamicChannel( args );
        }
    }

    private async onLeave( args: IChannelLeaveGenericArgs ) {
        const { oldState } = args;

        if ( await ChannelModel.$.isDynamic( oldState.channelId! ) ) {
            await this.onLeaveDynamicChannel( args );
        }
    }

    private getUserCurrentGame( member: GuildMember ): string | null {
        const activity = member.presence?.activities.find( a => a.type === 0 && !!a.name ); // type 0 = Playing
        return activity?.name ?? null;
    }
}

export default DynamicChannelService;
