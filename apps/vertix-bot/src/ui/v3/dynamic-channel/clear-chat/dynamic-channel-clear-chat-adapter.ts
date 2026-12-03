import { ServiceLocator } from "@vertix.gg/base/src/modules/service/service-locator";

import { DEFAULT_GUILD_SETTINGS_KEY_LANGUAGE } from "@vertix.gg/definitions/src/guild-data-keys";

import { GuildDataManager } from "@vertix.gg/data/src/managers/guild-data-manager";
import { ChannelModel } from "@vertix.gg/data/src/models/channel/channel-model";

import { UI_LANGUAGES_INITIAL_CODE } from "@vertix.gg/gui/src/bases/ui-language-definitions";

import { DynamicChannelClearChatComponent } from "@vertix.gg/bot/src/ui/v3/dynamic-channel/clear-chat/dynamic-channel-clear-chat-component";

import { guildGetMemberDisplayName } from "@vertix.gg/bot/src/utils/guild";
import { removePreviousClearNotices } from "@vertix.gg/bot/src/utils/clear-chat";

import { DynamicExecutionAdapterBuilder } from "@vertix.gg/bot/src/ui/v3/dynamic-channel/base/dynamic-execution-adapter-builder";

import type { APIEmbed, VoiceChannel } from "discord.js";
import type { UISerializationComponentSchemaResult } from "@vertix.gg/definitions/src/ui-serialization-definitions";
import type { UIDefaultButtonChannelVoiceInteraction } from "@vertix.gg/gui/src/bases/ui-interaction-interfaces";
import type { DynamicChannelService } from "@vertix.gg/bot/src/services/dynamic-channel-service";

/**
 * Function getNoticeCustomizationArgs() :: What the cleared-chat notice needs to come out in the
 * server's own language and wording: its guild, language, and the component, state and generator
 * the editor files an override under.
 */
async function getNoticeCustomizationArgs( channel: VoiceChannel ) {
    const [ language, masterChannelDB ] = await Promise.all( [
        GuildDataManager.$.getData(
            {
                ownerId: channel.guildId,
                key: DEFAULT_GUILD_SETTINGS_KEY_LANGUAGE,
                default: UI_LANGUAGES_INITIAL_CODE,
                cache: true
            },
            true
        ),
        ChannelModel.$.getMasterByDynamicChannelId( channel.id )
    ] );

    return {
        _guildId: channel.guildId,
        _language: language?.values?.[ 0 ] ?? UI_LANGUAGES_INITIAL_CODE,
        _customizationComponent: "VertixBot/UI-V3/DynamicChannelClearChatComponent",
        _customizationState: "VertixBot/UI-V3/DynamicChannelClearChatFlow/States/Success",
        masterChannelId: masterChannelDB?.channelId
    };
}

const DynamicChannelClearChatAdapter = new DynamicExecutionAdapterBuilder<UIDefaultButtonChannelVoiceInteraction>(
    "VertixBot/UI-V3/DynamicChannelClearChatAdapter"
)
    .setComponent( DynamicChannelClearChatComponent )
    .defineTransactions( ( tx ) => {
        tx
            .setInitialState( "Default" )
            .addState( "Default", {
                executionStep: "default",
                elementsGroup: "VertixBot/UI-V3/DynamicChannelClearChatButtonGroup"
            } )
            .addState( "Success", {
                executionStep: "VertixBot/UI-V3/DynamicChannelClearChatSuccess",
                navigationType: "silent", // Success uses custom channel.send(), not ephemeral
                previewDefaultVars: { ownerDisplayName: "Owner", totalMessages: "5" },
                embedsGroup: "VertixBot/UI-V3/DynamicChannelClearChatSuccessEmbedGroup"
            } )
            .addState( "NothingToClear", {
                executionStep: "VertixBot/UI-V3/DynamicChannelClearChatNothingToClear",
                navigationType: "ephemeral",
                embedsGroup: "VertixBot/UI-V3/DynamicChannelClearChatNothingToClearEmbedGroup"
            } )
            .addState( "Error", {
                executionStep: "VertixBot/UI-V3/DynamicChannelClearChatError",
                navigationType: "ephemeral",
                embedsGroup: "VertixBot/UI-General/SomethingWentWrongEmbedGroup"
            } )
            // The preview conditions restate, for anything demonstrating this outside Discord, the
            // branch the handler below takes on what the clear actually deleted. Read in declaration
            // order, first match wins, so the unconditional one comes last. The bot never reads them.
            .addTransition( "ClearNothing", {
                from: "Default",
                to: "NothingToClear",
                previewCondition: { field: "totalMessages", operator: "empty" }
            } )
            .addTransition( "ClearSuccess", {
                from: "Default",
                to: "Success",
                mutations: [
                    { type: "set", path: [ "ownerDisplayName" ] },
                    { type: "set", path: [ "totalMessages" ] }
                ]
            } )
            .addTransition( "ClearError", { from: "Default", to: "Error" } )
            .bindButton<UIDefaultButtonChannelVoiceInteraction>(
                "VertixBot/UI-V3/DynamicChannelClearChatButton",
                "ClearSuccess",
                async( context, interaction ) => {
                    const dynamicChannelService = ServiceLocator.$.get<DynamicChannelService>( "VertixBot/Services/DynamicChannel" );
                    const result = await dynamicChannelService.clearChat( interaction, interaction.channel );

                    switch ( result?.code ) {
                        case "success":
                            // Nothing further answers the click: the result is a message sent to
                            // the channel, and the transition after it is silent. Acknowledged here
                            // rather than at the end, since fetching and deleting the channel's
                            // messages can outlast the three seconds discord allows.
                            await context.updateInteractionDefer( interaction );

                            await removePreviousClearNotices( interaction.channel );

                            context.getComponent().switchEmbedsGroup(
                                "VertixBot/UI-V3/DynamicChannelClearChatSuccessEmbedGroup"
                            );
                            const noticeArgs = {
                                ownerDisplayName: await guildGetMemberDisplayName( interaction.channel.guild, interaction.user.id ),
                                totalMessages: result.deletedCount
                            };

                            // The notice is what this build hands back. `toSchema()` afterwards
                            // builds the component a second time with no args at all, and the
                            // embed reads who cleared the chat off them - so it threw, after the
                            // chat was already gone, and the notice never reached the channel.
                            //
                            // Built on the component directly, it also gets none of what the
                            // adapter's own `build()` adds - the server's language and what it
                            // wrote over this state in the editor - so it went out in default
                            // English everywhere. They are added here the way that `build()` adds
                            // them, with the state this notice is drawn in.
                            const schema = await context.getComponent().build( {
                                ...noticeArgs,
                                ...await getNoticeCustomizationArgs( interaction.channel )
                            } ) as UISerializationComponentSchemaResult;

                            // An embed's schema describes the entity - its name, its type - and
                            // carries what discord draws under `attributes`.
                            const embeds = ( schema.entities?.embeds ?? [] ).map( ( embed ) => embed.attributes as APIEmbed );

                            if ( embeds.length ) {
                                await interaction.channel.send( { embeds } );
                            }
                            // Silent transition - just for tracking
                            await context.triggerTransition( "ClearSuccess", interaction, noticeArgs );
                            return;

                        case "nothing-to-delete":
                            context.getComponent().switchEmbedsGroup(
                                "VertixBot/UI-V3/DynamicChannelClearChatNothingToClearEmbedGroup"
                            );
                            await context.triggerTransition( "ClearNothing", interaction );
                            break;

                        default:
                            context.getComponent().switchEmbedsGroup(
                                "VertixBot/UI-General/SomethingWentWrongEmbedGroup"
                            );
                            await context.triggerTransition( "ClearError", interaction );
                    }
                }
            );
    } )
    .getStartArgs( async( _context, _channel, argsFromManager ) => ( {
        ownerDisplayName: argsFromManager?.ownerDisplayName ?? "",
        totalMessages: argsFromManager?.totalMessages ?? 0
    } ) )
    .getReplyArgs( async() => ( {} ) )
    .build();

export { DynamicChannelClearChatAdapter };
