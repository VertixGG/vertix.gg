/**
 * Per-route metadata. Plain data with no JSX or lazy imports, so the build's
 * sitemap generator can import it directly alongside the runtime.
 *
 * Every route needs its own title and description: the app is a single-page
 * client-rendered bundle, so without this all routes serve the one static pair
 * from `index.html` and compete with each other as the same document.
 */

export const SITE_ORIGIN = "https://voicechannels.online";

export const SITE_NAME = "VoiceChannels";

export const SITE_OG_IMAGE = {
    PATH: "/og-card.png",
    WIDTH: "1200",
    HEIGHT: "630",
    ALT: "VoiceChannels - temporary Discord voice channels, on demand",
} as const;

export interface RouteMeta {
    path: string;
    title: string;
    description: string;
    /** Left out of the sitemap — thin, duplicated, or not a landing page. */
    noSitemap?: boolean;
    /**
     * A real page that search should leave out: it keeps its own title, but goes out with
     * `noindex` and no canonical. Search Console then lists it under "Excluded by 'noindex' tag",
     * which is meant - do not run "Validate fix" on it.
     */
    noIndex?: boolean;
    /** Relative weight for the sitemap, 0.0–1.0. */
    priority?: number;
    /** Page component, relative to the app root; the sitemap reads its git date. */
    sourcePath?: string;
}

export const DEFAULT_META = {
    title: "Discord Temporary Voice Channels — Join to Create Bot | VoiceChannels",
    description:
        "VoiceChannels creates temporary voice channels on demand for your Discord server, "
        + "with per-channel owner controls, auto-scaling and a web dashboard.",
};

export const NOT_FOUND_META = {
    title: "Page Not Found | VoiceChannels",
    description: "That page does not exist on voicechannels.online.",
};

export const ROUTE_META: readonly RouteMeta[] = [
    {
        /**
         * Where a plan is paid for. Listed so it is prerendered - this site is served as static
         * files with no fallback, so a path not built here is a 404 rather than the app.
         *
         * Out of the sitemap deliberately. It is not a landing page: without the signed token the
         * dashboard sends it to, there is nothing here to see, and an indexed checkout is a
         * search result that can only disappoint.
         */
        path: "/checkout",
        sourcePath: "src/vertix/pages/checkout.tsx",
        title: "Checkout | VoiceChannels",
        description: "Complete your VoiceChannels plan purchase. Payments are handled by Paddle.",
        noSitemap: true,
    },
    {
        path: "/",
        sourcePath: "src/vertix/pages/home.tsx",
        title: DEFAULT_META.title,
        description: DEFAULT_META.description,
        priority: 1.0,
    },
    {
        path: "/features",
        sourcePath: "src/vertix/pages/features/features-overview.tsx",
        title: "Temporary Voice Channel Features | VoiceChannels",
        description:
            "Every control a VoiceChannels channel gives its owner, in the v3 and v2 interfaces, "
            + "the auto-scaling pools that open and close channels as people arrive, check-ins "
            + "for your scheduled events, and the server's voice, verified and staff roles.",
        priority: 0.9,
    },
    {
        path: "/features/dynamic-channel-v2",
        sourcePath: "src/vertix/pages/features/dynamic-channel-v2.tsx",
        title: "Dynamic Channel V2 — Buttons Interface | VoiceChannels",
        description:
            "The classic VoiceChannels control panel: rename, user limit, clear chat, privacy, "
            + "access, reset, transfer and claim — all from buttons in your voice channel.",
        priority: 0.9,
    },
    {
        path: "/features/dynamic-channel-v3",
        sourcePath: "src/vertix/pages/features/dynamic-channel-v3.tsx",
        title: "Dynamic Channel V3 — Modern Interface | VoiceChannels",
        description:
            "The V3 interface for temporary voice channels: channel templates, region control, "
            + "granular permissions, editable primary message and one-click presets.",
        priority: 0.9,
    },
    {
        path: "/features/auto-scaling",
        sourcePath: "src/vertix/pages/features/auto-scaling.tsx",
        title: "Auto-Scaling Voice Channels | VoiceChannels",
        description:
            "Automatically create and remove Discord voice channels as demand changes, so your "
            + "server never runs out of capacity and never leaves empty channels behind.",
        priority: 0.9,
    },
    {
        path: "/features/team-lobby",
        sourcePath: "src/vertix/pages/features/team-lobby.tsx",
        title: "Team Lobby — Split a Voice Channel into Teams | VoiceChannels",
        description:
            "One Discord voice channel your members gather in: split it into random or picked team rooms "
            + "or breakout groups, and bring everyone back with one press. Free.",
        priority: 0.9,
    },
    {
        path: "/features/events",
        sourcePath: "src/vertix/pages/features/events.tsx",
        title: "Discord Event Attendance — Check-in, No-shows & Subs | VoiceChannels",
        description:
            "Check-in boards for Discord scheduled events: members check in by joining voice, "
            + "no-shows are marked, a post asks for subs, and the board ends as the attendance. Free.",
        priority: 0.9,
    },
    {
        path: "/features/voice-role",
        sourcePath: "src/vertix/pages/features/voice-role.tsx",
        title: "Voice Role for Temporary Voice Channels | VoiceChannels",
        description:
            "Give members a role while they are in one of your temporary voice channels and take it "
            + "back when they leave - open a text channel to whoever is talking. Server-wide or per "
            + "generator. Free.",
        priority: 0.8,
    },
    {
        path: "/features/verified-roles",
        sourcePath: "src/vertix/pages/features/verified-roles.tsx",
        title: "Verified Roles — Who Your Voice Channels Are For | VoiceChannels",
        description:
            "Keep temporary voice channels to the roles your members earn: everyone else sees neither "
            + "the generator nor its rooms, and room privacy works on those roles. Free.",
        priority: 0.8,
    },
    {
        path: "/features/staff-roles",
        sourcePath: "src/vertix/pages/features/staff-roles.tsx",
        title: "Staff Roles — Moderators No Voice Channel Locks Out | VoiceChannels",
        description:
            "Roles no private or hidden voice channel can shut out, whose holders a room's owner "
            + "cannot block or kick - so your moderators reach every room. Free.",
        priority: 0.8,
    },
    {
        path: "/docs",
        sourcePath: "src/vertix/pages/docs.tsx",
        title: "Documentation | VoiceChannels",
        description:
            "VoiceChannels guides: setting up Join to Create, turning channel features on and off, "
            + "logs, channel name placeholders and the automatic channel status.",
        priority: 0.8,
    },
    {
        path: "/posts/join-to-create",
        sourcePath: "src/vertix/posts/join-to-create.tsx",
        title: "Join to Create Voice Channels in Discord | VoiceChannels",
        description:
            "How Join to Create works: one generator channel makes a room for whoever joins it, "
            + "hands them the controls, and deletes it once everyone leaves.",
        priority: 0.9,
    },
    {
        path: "/posts/comparison",
        sourcePath: "src/vertix/posts/comparison.tsx",
        title: "Discord Temporary Voice Channel Bots Compared | VoiceChannels",
        description:
            "VoiceChannels against VoiceMaster, TempVoice and Astro, control by control - "
            + "server counts, ratings, what each one charges for, and what needs a vote.",
        priority: 0.8,
    },
    {
        path: "/posts/how-to-setup",
        sourcePath: "src/vertix/posts/how-to-setup.tsx",
        title: "How to Set Up Temporary Voice Channels | VoiceChannels",
        description:
            "Step-by-step setup for VoiceChannels: run /setup, pick a master channel and "
            + "configure the buttons interface for your Discord server.",
        priority: 0.8,
    },
    {
        path: "/posts/how-to-setup-logs-channel",
        sourcePath: "src/vertix/posts/how-to-setup-logs-channel.tsx",
        title: "How to Enable a Logs Channel | VoiceChannels",
        description:
            "Send temporary voice channel activity to a log channel, with a separate log per "
            + "voice channels generator.",
        priority: 0.7,
    },
    {
        path: "/posts/event-check-in",
        sourcePath: "src/vertix/posts/event-check-in.tsx",
        title: "How to Set Up Event Check-in | VoiceChannels",
        description:
            "Turn on check-ins, no-shows and attendance for your server's scheduled voice events "
            + "in two steps, and see what happens before, during and after one.",
        priority: 0.7,
    },
    {
        path: "/posts/channel-name-placeholders",
        sourcePath: "src/vertix/posts/channel-name-placeholders.tsx",
        title: "Channel Name Placeholders | VoiceChannels",
        description:
            "Every placeholder VoiceChannels understands in a channel name, a channel status, an "
            + "auto-scaling prefix and a primary message - what each one becomes and where it works.",
        priority: 0.7,
    },
    {
        path: "/posts/enable-features",
        sourcePath: "src/vertix/posts/enable-features.tsx",
        title: "How to Enable Channel Features | VoiceChannels",
        description:
            "Turn individual dynamic channel features — such as transfer ownership — on or off "
            + "for your Discord server.",
        priority: 0.7,
    },
    {
        path: "/posts/disable-auto-status",
        sourcePath: "src/vertix/posts/disable-auto-status.tsx",
        title: "How to Disable the Automatic Channel Status | VoiceChannels",
        description:
            "Stop VoiceChannels writing the status line under your temporary voice channels "
            + "(AutoStatus), per master channel, from /setup or the dashboard.",
        priority: 0.7,
    },
    {
        path: "/posts/private-voice-channels",
        sourcePath: "src/vertix/posts/private-voice-channels.tsx",
        title: "Private Temporary Voice Channels in Discord | VoiceChannels",
        description:
            "Let members lock, hide and cap their own temporary voice channel - trusted and blocked "
            + "lists, knock to join, transfer and claim. Every room control is free.",
        priority: 0.8,
    },
    {
        path: "/posts/numbered-voice-channels",
        sourcePath: "src/vertix/posts/numbered-voice-channels.tsx",
        title: "Numbered Auto Voice Channels for Discord | VoiceChannels",
        description:
            "An auto-scaling pool of numbered voice channels - Room-1, Room-2 - that opens a room before "
            + "the last one fills, closes the spares and renumbers itself.",
        priority: 0.8,
    },
    {
        path: "/posts/event-attendance",
        sourcePath: "src/vertix/posts/event-attendance.tsx",
        title: "How to Track Discord Event Attendance | VoiceChannels",
        description:
            "Track who joined your Discord event: a check-in board before the start, no-shows marked "
            + "after it, a call for subs, and an attendance log of who came. Free.",
        priority: 0.8,
    },
    {
        path: "/pricing",
        sourcePath: "src/vertix/pages/pricing.tsx",
        title: "Plans and Pricing | VoiceChannels",
        description:
            "Every voice-channel control is free, with two generators. Pro adds unlimited generators "
            + "and your own bot profile in your server, for $4 a month - try it free for 14 days, no card.",
        priority: 0.8,
    },
    {
        path: "/changelog",
        sourcePath: "src/vertix/pages/changelog.tsx",
        title: "Changelog | VoiceChannels",
        description: "Release notes for the VoiceChannels Discord bot.",
        priority: 0.5,
    },
    {
        path: "/invite-vertix",
        sourcePath: "src/vertix/pages/invite-vertix.tsx",
        title: "Invite VoiceChannels to Your Server",
        description:
            "Add the VoiceChannels bot to your Discord server with recommended or minimal "
            + "permissions.",
        priority: 0.8,
    },
    {
        path: "/credits",
        sourcePath: "src/vertix/pages/credits.tsx",
        title: "Credits | VoiceChannels",
        description: "People who contributed translations and improvements to VoiceChannels.",
        priority: 0.3,
    },
    {
        path: "/privacy-policy",
        sourcePath: "src/vertix/pages/legal-polices/privacy-policy.tsx",
        title: "Privacy Policy | VoiceChannels",
        description: "How the VoiceChannels Discord bot handles your data.",
        priority: 0.3,
    },
    {
        path: "/terms-of-service",
        sourcePath: "src/vertix/pages/legal-polices/terms-of-service.tsx",
        title: "Terms of Service | VoiceChannels",
        description: "Terms for using the VoiceChannels Discord bot.",
        priority: 0.3,
    },
    {
        path: "/refund-policy",
        sourcePath: "src/vertix/pages/legal-polices/refund-policy.tsx",
        title: "Refund Policy | VoiceChannels",
        description: "Refunds, cancelling, and what happens to your server when a VoiceChannels plan ends.",
        priority: 0.3,
    },
    {
        path: "/welcome",
        sourcePath: "src/vertix/pages/welcome.tsx",
        title: "Welcome to VoiceChannels",
        description:
            "A guided tour of VoiceChannels: master channels, dynamic channels, auto-scaling "
            + "and the dashboard.",
        // Onboarding surface shown after install, not a search landing page.
        noSitemap: true,
    },
    /**
     * One step of `/posts/how-to-setup` on a page of its own - the "explanation" the bot's
     * `/setup` wizard links to, and so does the guide itself. Each is a slice of the guide, so
     * search is told to leave it out - but it still needs a title of its own. Without an entry
     * here it was not prerendered: the raw html was the home page's, and once the app ran, the
     * tab read "Page Not Found".
     */
    {
        path: "/setup/1",
        sourcePath: "src/vertix/posts/steps/how-to-setup-step-1.tsx",
        title: "Setup Step 1: Default Channel Name | VoiceChannels",
        description: "The name a new temporary voice channel opens with, and how to change it.",
        noSitemap: true,
        noIndex: true,
    },
    {
        path: "/setup/2",
        sourcePath: "src/vertix/posts/steps/how-to-setup-step-2.tsx",
        title: "Setup Step 2: Channel Buttons | VoiceChannels",
        description: "The buttons a temporary voice channel's owner gets, and what each one does.",
        noSitemap: true,
        noIndex: true,
    },
    {
        path: "/setup/3",
        sourcePath: "src/vertix/posts/steps/how-to-setup-step-3.tsx",
        title: "Setup Step 3: Verified Roles | VoiceChannels",
        description: "The roles the privacy buttons act on, and when to pick one other than @everyone.",
        noSitemap: true,
        noIndex: true,
    },
];

const META_BY_PATH = new Map( ROUTE_META.map( ( meta ) => [ meta.path, meta ] ) );

/**
 * Function normalizeRoutePath() :: The path a route is filed under, whatever form it arrived in.
 *
 * The table is keyed without a trailing slash, and the router matches either form - so
 * `/posts/comparison/` drew the right page while this lookup missed, and the page went out titled
 * "Page Not Found" with a canonical pointing at nothing. The content was never wrong; only
 * everything a crawler reads about it was.
 */
export function normalizeRoutePath( pathname: string ): string {
    if ( "/" === pathname ) {
        return pathname;
    }

    return pathname.replace( /\/+$/, "" ) || "/";
}

export function getRouteMeta( pathname: string ): RouteMeta | undefined {
    return META_BY_PATH.get( normalizeRoutePath( pathname ) );
}
