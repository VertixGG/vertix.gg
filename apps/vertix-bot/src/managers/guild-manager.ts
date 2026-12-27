import { InitializeBase } from "@vertix.gg/base/src/bases/initialize-base";

import { GuildModel } from "@vertix.gg/data/src/models/guild-model";
import { EventBus } from "@vertix.gg/base/src/modules/event-bus/event-bus";

import { ServiceLocator } from "@vertix.gg/base/src/modules/service/service-locator";

import { AuditLogEvent, ChannelType, DiscordAPIError, RESTJSONErrorCodes } from "discord.js";

import { TopGGManager } from "@vertix.gg/bot/src/managers/top-gg-manager";

import type { DirectMessageService } from "@vertix.gg/bot/src/services/direct-message-service";

import type { MasterChannelService } from "@vertix.gg/bot/src/services/master-channel-service";
import type { UIService } from "@vertix.gg/gui/src/ui-service";
import type { Client, Guild, TextChannel, User } from "discord.js";

const DEFAULT_UPDATE_STATS_DEBOUNCE_DELAY = 1000 * 60 * 10; // 10 minutes.

export class GuildManager extends InitializeBase {
    private static instance: GuildManager;

    private uiService: UIService;

    private dmService: DirectMessageService;

    private masterChannelService: MasterChannelService;

    private guildModel: GuildModel;

    private readonly updateStatsBound: OmitThisParameter<() => void>;

    public static getName(): string {
        return "VertixBot/Managers/Guild";
    }

    public static get $() {
        if ( !GuildManager.instance ) {
            GuildManager.instance = new GuildManager();
        }

        return GuildManager.instance;
    }

    public constructor() {
        super();

        this.uiService = ServiceLocator.$.get( "VertixGUI/UIService" );

        this.dmService = ServiceLocator.$.get( "VertixBot/Services/DirectMessage" );

        this.masterChannelService = ServiceLocator.$.get( "VertixBot/Services/MasterChannel" );

        this.guildModel = GuildModel.getInstance();

        this.updateStatsBound = this.updateStats.bind( this );

        EventBus.$.register( this, [ this.onJoined ] );
    }

    public async onJoin( client: Client, guild: Guild ) {
        // Find who invited the bot.
        const logs = await guild.fetchAuditLogs().catch( ( e ) => {
                this.logger.warn( this.onJoin, `Guild id: '${ guild.id }' - Error fetching audit logs:`, e );
            } ),
            entry = logs?.entries.find(
                ( entry ) => entry.action === AuditLogEvent.BotAdd && entry.targetId === client.user?.id
            );

        this.logger.info(
            this.onJoin,
            `Guild id: '${ guild.id }' - Vertix joined guild: '${ guild.name }' was invited by: '${ entry?.executor?.username }'`
        );

        this.logger.admin(
            this.onJoin,
            `😍 Vertix has been invited to a new guild - "${ guild.name }" (${ guild.memberCount })`
        );
        this.logger.beep();

        // Determine if the guild is already in the database.
        if ( await this.guildModel.isExisting( guild ) ) {
            // Updating that the bot is now in the guild.
            await this.guildModel.update( guild, true );
        } else {
            await this.guildModel.create( guild );
        }

        const defaultChannel =
            guild?.systemChannel ||
            guild?.channels.cache.find( ( channel ) => {
                return channel.type === ChannelType.GuildText;
            } );

        if ( !defaultChannel || defaultChannel.type !== ChannelType.GuildText ) {
            this.logger.warn( this.onJoin, `Guild id: '${ guild.id }' - Default channel not found` );
            return;
        }

        let user: User | undefined;

        if ( entry?.executor?.id ) {
            user = await client.users.fetch( entry.executor.id );
        }

        await this.onJoined( guild, defaultChannel, user );

        this.debounce( this.updateStatsBound, DEFAULT_UPDATE_STATS_DEBOUNCE_DELAY );
    }

    public async onLeave( client: Client, guild: Guild ) {
        this.logger.info( this.onLeave, `Guild id: '${ guild.id }' - Vertix left guild: '${ guild.name }'` );
        this.logger.admin(
            this.onLeave,
            `😭 Vertix has been kicked from a guild - "${ guild.name }" (${ guild.memberCount })`
        );

        await this.dmService.sendLeaveMessageToOwner( guild );

        // Updating that the bot is no longer in the guild.
        await this.guildModel.update( guild, false );

        // Remove leftovers of the guild.
        await this.masterChannelService.removeLeftOvers( guild );

        this.debounce( this.updateStatsBound, DEFAULT_UPDATE_STATS_DEBOUNCE_DELAY );
    }

    /**
     * Function onMissingAfterReconnect() :: Handles guilds the bot was removed from while it was
     * disconnected, which discord raises no `guildDelete` for.
     *
     * Leaving deletes a guild's rows, so being absent from the list only nominates it: discord is asked
     * about each one, and only its saying that the guild does not exist counts as a removal. The request
     * is forced, because the cache still holds the guild and would answer for it.
     */
    public async onMissingAfterReconnect( client: Client, guilds: Guild[] ) {
        for ( const guild of guilds ) {
            try {
                if ( ! await this.isGuildGone( client, guild ) ) {
                    continue;
                }

                // discord.js drops a guild from its cache before raising `guildDelete`.
                client.guilds.cache.delete( guild.id );

                await this.onLeave( client, guild );
            } catch( error ) {
                this.logger.error(
                    this.onMissingAfterReconnect,
                    `Guild id: '${ guild.id }' - Failed to handle a removal that happened while disconnected`,
                    error
                );
            }
        }
    }

    public async onJoined( guild: Guild, defaultChannel: TextChannel, user?: User ) {
        const welcomeAdapter = this.uiService.get( "VertixBot/UI-General/WelcomeAdapter" );

        try {
            await welcomeAdapter?.send(
                defaultChannel,
                user
                    ? {
                        userId: user.id
                    }
                    : undefined
            );
        } catch( error ) {
            // A failure to greet should never take down the bot.
            this.logger.error( this.onJoined, `Guild id: '${ guild.id }' - Failed to send the welcome message`, error );
        }
    }

    private async isGuildGone( client: Client, guild: Guild ): Promise<boolean> {
        try {
            await client.guilds.fetch( { guild: guild.id, force: true } );

            return false;
        } catch( error ) {
            if ( error instanceof DiscordAPIError && RESTJSONErrorCodes.UnknownGuild === error.code ) {
                return true;
            }

            throw error;
        }
    }

    private updateStats() {
        TopGGManager.$.updateStats();

        this.logger.debug( this.updateStats, "Stats updated via debounce" );
    }
}
