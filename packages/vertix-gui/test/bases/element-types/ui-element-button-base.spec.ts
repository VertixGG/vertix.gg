import { jest } from "@jest/globals";

import { TestWithServiceLocatorMock } from "@vertix.gg/test-utils/src/test-with-service-locator-mock";

import { ServiceLocator } from "@vertix.gg/base/src/modules/service/service-locator";

import { UIElementButtonBase } from "@vertix.gg/gui/src/bases/element-types/ui-element-button-base";

import type { UIService } from "@vertix.gg/gui/src/ui-service";
import type { UIButtonStyleTypes } from "@vertix.gg/gui/src/bases/ui-definitions";
import type { ElementOverride } from "@vertix.gg/definitions/src/ui-customization-definitions";

class ClaimButton extends UIElementButtonBase {
    public static getName() {
        return "Test/ClaimButton";
    }

    protected async getLabel() {
        return "Claim";
    }

    protected async getStyle(): Promise<UIButtonStyleTypes> {
        return "secondary";
    }

    protected async getEmoji() {
        return "😈";
    }
}

/** A room's own buttons: an emoji and nothing beside it. */
class EmojiOnlyClaimButton extends ClaimButton {
    public static getName() {
        return "Test/EmojiOnlyClaimButton";
    }

    protected async isLabelOmitted() {
        return true;
    }
}

const asInstance = <T>( fake: object ): T => fake as T;

/** What a server saved about the buttons of one component, as the bot reads it back. */
function mockElementOverrides( elementOverrides: Record<string, ElementOverride> ) {
    const uiService = ServiceLocator.$.get<UIService>( "VertixGUI/UIService" );

    jest.spyOn( uiService, "getCustomizationProvider" ).mockReturnValue( asInstance( {
        getComponentCustomization: async() => ( { elementOverrides } )
    } ) );
}

const SERVER_ARGS = { _guildId: "guild-id", _customizationComponent: "Test/ClaimComponent" };

describe( "VertixGUI/UIElementButtonBase", () => {
    beforeEach( async() => {
        await TestWithServiceLocatorMock.withUIServiceMock();
    } );

    afterEach( () => jest.restoreAllMocks() );

    it( "should draw without its emoji when the server removed it and a label is left", async() => {
        // Arrange.
        mockElementOverrides( { "Test/ClaimButton": { emoji: "" } } );

        // Act.
        const { attributes } = await new ClaimButton().build( SERVER_ARGS );

        // Assert.
        expect( attributes.label ).toBe( "Claim" );
        expect( attributes.emoji ).toBeUndefined();
    } );

    /**
     * The dashboard lets a server clear a button's emoji whether or not the button has a label, and
     * discord.js refuses to send one with neither - so the message carrying the button was never
     * posted, and an abandoned room offered nobody a way to claim it.
     */
    it( "should keep its emoji when the server removed it and there is no label to show instead", async() => {
        // Arrange.
        mockElementOverrides( { "Test/EmojiOnlyClaimButton": { emoji: "" } } );

        // Act.
        const { attributes } = await new EmojiOnlyClaimButton().build( SERVER_ARGS );

        // Assert.
        expect( attributes.label ).toBeUndefined();
        expect( attributes.emoji ).toMatchObject( { name: "😈" } );
    } );

    it( "should draw without its emoji when the server gave an emoji-only button a label", async() => {
        // Arrange.
        mockElementOverrides( { "Test/EmojiOnlyClaimButton": { label: "Take over", emoji: "" } } );

        // Act.
        const { attributes } = await new EmojiOnlyClaimButton().build( SERVER_ARGS );

        // Assert.
        expect( attributes.label ).toBe( "Take over" );
        expect( attributes.emoji ).toBeUndefined();
    } );
} );
